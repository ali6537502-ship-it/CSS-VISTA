/** Account progress payload; no network dependency and no paid service. */
export const JOURNEY_KEY = 'cssvista:tool:learning-journey:v1'
export type LearningItem = { path: string; title: string; subject: string; visitedAt: number }
export type RevisionItem = LearningItem & { saved: boolean; changedAt: number }
export type LearningJourney = { version: 1; ownerId: string; recent: LearningItem[]; revision: Record<string, RevisionItem> }
export const firstLesson = { path: '/grammar-course?day=1&section=orientation', title: 'Sentence foundations', subject: 'English Grammar · Day 1', visitedAt: 0 }

/** Only real learning destinations can become a resume link, never auth/admin
 * URLs or arbitrary URLs restored from an older/imported account snapshot. */
export function safeLearningPath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1600 || Array.from(value).some(char => char === '\\' || char.charCodeAt(0) <= 32) || !value.startsWith('/') || value.startsWith('//')) return false
  const pathname = value.split(/[?#]/)[0]
  return /^\/(?:grammar-course|gsa-tutor|language-grammar|grammar-vocabulary|answer-writing|css-mcqs|gk\/quiz|gk\/cat\/[^/]+|five-minute|vistagram\/[^/]+|journal\/[^/]+|study-material\/(?:optional|islamic-studies)\/[^/]+\/[^/]+|study-material\/essay-themes\/[^/]+|notes\/view\/[^/]+\/[^/]+|subjects\/compulsory\/[^/]+|account\/(?:expression|precis|argumentation|analytical-skills|essay-builder|gsa-tutor)|account\/current-affairs\/[^/]+)\/?$/.test(pathname)
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const timestamp = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
export function learningItem(value: unknown): LearningItem | null {
  if (!record(value) || !safeLearningPath(value.path) || typeof value.title !== 'string' || !value.title.trim() || !timestamp(value.visitedAt)) return null
  return { path: value.path, title: value.title.trim().slice(0,220), subject: typeof value.subject === 'string' ? value.subject.slice(0,120) : 'Your learning', visitedAt: value.visitedAt }
}
export function emptyJourney(ownerId: string): LearningJourney { return {version:1,ownerId,recent:[],revision:{}} }
export function normalizeJourney(value: unknown, ownerId: string): LearningJourney {
  const clean=emptyJourney(ownerId)
  if (!record(value) || value.version !== 1 || value.ownerId !== ownerId) return clean
  if (Array.isArray(value.recent)) clean.recent=value.recent.map(learningItem).filter((v):v is LearningItem=>!!v).sort((a,b)=>b.visitedAt-a.visitedAt).filter((v,i,a)=>a.findIndex(x=>x.path===v.path)===i).slice(0,40)
  if (record(value.revision)) for(const [key,v] of Object.entries(value.revision)) {
    const item=learningItem(v)
    if(item && record(v) && key===item.path && typeof v.saved==='boolean' && timestamp(v.changedAt)) clean.revision[key]={...item,saved:v.saved,changedAt:v.changedAt}
  }
  return clean
}
export function mergeJourneys(cloud: unknown, local: unknown, ownerId: string): LearningJourney {
  const a=normalizeJourney(cloud,ownerId), b=normalizeJourney(local,ownerId)
  const merged=normalizeJourney({...b,recent:[...a.recent,...b.recent]},ownerId)
  for(const key of new Set([...Object.keys(a.revision),...Object.keys(b.revision)])) {
    const left=a.revision[key], right=b.revision[key]
    // A removal wins an equal-clock conflict. Tombstones remain in the synced
    // object so a stale device cannot restore a removed revision item.
    merged.revision[key]=!left?right:!right?left:left.changedAt>right.changedAt?left:right.changedAt>left.changedAt?right:!left.saved?left:right
  }
  return merged
}
export function nextLearning(journey: LearningJourney, legacy: {path:string;label:string;ts:number}[]=[]): LearningItem | null {
  const candidates=[...journey.recent,...legacy.map(v=>learningItem({path:v.path,title:v.label,subject:'Previously studied',visitedAt:v.ts})).filter((v):v is LearningItem=>!!v)]
  return candidates.sort((a,b)=>b.visitedAt-a.visitedAt)[0] || null
}
export function savedLearning(journey: LearningJourney) { return Object.values(journey.revision).filter(v=>v.saved).sort((a,b)=>b.changedAt-a.changedAt) }
