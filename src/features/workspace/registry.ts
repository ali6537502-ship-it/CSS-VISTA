import { allOptionalSubjects } from '../../lib/studyPlanner.ts'
import { defaultHomeCards } from '../../data/homeCards.ts'
import { MPT_HIBERNATED } from '../../lib/featureHibernation.ts'

export const sections = [
  { id: 'overview', title: 'Study home', to: '/account/dashboard' },
  { id: 'plan', title: 'My Study Plan', to: '/account/tasks' },
  { id: 'subjects', title: 'Subjects', to: '/account/subjects' },
  { id: 'practice', title: 'General Science course', to: '/account/practice' },
  { id: 'performance', title: 'Progress', to: '/account/progress' },
  { id: 'library', title: 'Saved for revision', to: '/account/revision' },
  { id: 'notes', title: 'My Notes', to: '/account/notes' },
  { id: 'settings', title: 'Account & Settings', to: '/account/settings' },
] as const
export function activeSection(path: string) {
  if (/^\/account\/(tasks|plan|preparation)/.test(path)) return 'plan'
  if (path.startsWith('/account/subjects')) return 'subjects'
  if (path.startsWith('/account/notes')) return 'notes'
  if (/^\/account\/(progress|answer-performance|mpt\/performance|mpt\/history)/.test(path)) return 'performance'
  if (/^\/account\/(revision|library|directory|resources|saved|factbook|search|vistagram|current-affairs)/.test(path)) return 'library'
  if (/^\/account\/(settings|membership|ai-usage|more)/.test(path)) return 'settings'
  if (path === '/account/practice' || path === '/account/gsa-tutor') return 'practice'
  return path === '/account/dashboard' ? 'overview' : undefined
}
export type Feature = { id: string; title: string; description: string; to: string; category: string; keywords: string }
export const examWorkspaces = [
  { id: 'css-vista', exam: 'css', title: 'CSS Vista', to: '/account/tasks?exam=css&view=syllabus', description: 'Choose FPSC subjects, build a chapter timetable and track your CSS attempt.', keywords: 'css vista mentor personalized study planner chapters notes' },
  { id: 'pms-punjab', exam: 'pms-punjab', title: 'PMS Vista', to: '/account/tasks?exam=pms-punjab&view=syllabus', description: 'Plan Punjab PMS papers, prepare essay themes and schedule chapter revision.', keywords: 'pms punjab provincial management services ppsc schedule syllabus' },
] as const

export function activeExamWorkspace(path: string, search: string) {
  if (path !== '/account/tasks' && path !== '/account/plan') return
  const params = new URLSearchParams(search)
  if (params.get('view') === 'pms') return 'pms-punjab'
  return examWorkspaces.find(track => track.exam === params.get('exam'))?.exam
}
const extra: Feature[] = [
  ...examWorkspaces.map(track => ({ ...track, category: 'Vista Mentor' })),
  { id: 'current-affairs', title: 'Daily Briefing', description: 'Read published news, explanations and original sources.', to: '/daily-briefing', category: 'Current Affairs', keywords: 'daily briefing news current affairs explanations sources' },
  { id: 'daily-english', title: 'Daily English', description: 'Your daily language activities.', to: '/account/english', category: 'Grammar', keywords: 'vocabulary english' },
  { id: 'fitness-coach', title: 'Personal Fitness Coach', description: 'Plan weight goals, home-food meals and guided equipment-free workouts.', to: '/account/fitness-coach', category: 'Wellbeing', keywords: 'fitness coach health home workouts nutrition diet male female calories weight gain loss muscle exercise target' },
  { id: 'vista-resources', title: 'My Vista Resources',  description: 'Your account resource shelves, free books and downloads.', to: '/account/resources', category: 'Resources', keywords: 'books downloads library' },
  { id: 'vistagram', title: 'Vistagram', description: 'Concepts, articles and explainers.', to: '/account/vistagram', category: 'Resources', keywords: 'reading' },
  ...allOptionalSubjects.map(name => ({ id:'subject-'+name, title:name, description:'Open the subject syllabus and linked planning resources.', to:'/fpsc-syllabus?subject='+({'History of Pakistan & India':'history-pakistan-india','History of USA':'history-usa'}[name] || name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')), category:'Subjects', keywords:name })),
  ...sections.map(s => ({ id: s.id, title: s.title, description: s.id === 'plan' ? 'Manage daily tasks, weekly scheduling, syllabus planning, revision, study goals and settings.' : `Open ${s.title.toLowerCase()}.`, to: s.to, category: 'Workspace', keywords: s.id === 'plan' ? 'study planner timetable calendar schedule revision personal goals notes optional subjects settings import archive' : s.title })),
  ...[
    ['precis', 'CSS Vista Preci Mentor', '/account/precis'],
    ['answers', 'My Answer Performance', '/account/answer-performance'], ['affairs-desk', 'My Current Affairs Desk', '/account/current-affairs'],
    ['expression', 'English Expression Guide', '/account/expression'], ['handwriting', 'Earlier handwritten work', '/account/handwriting'],
    ['tutor', 'Earlier tutoring responses', '/account/ask-vista'], ['essay-themes-2027', 'Essay Themes 2027', '/study-material/essay-themes'],
    ['argumentation', 'Argumentation Skills Builder', '/account/argumentation'], ['analysis-builder', 'Analytical Skills Builder', '/account/analytical-skills'],
    ['preparation', 'My Preparation', '/account/preparation'],
  ].map(([id,title,to]) => ({ id,title,to,description: `Open ${title.toLowerCase()}.`, category: 'Preparation', keywords: id === 'precis' ? 'precis précis english composition handbook mentor writing practice learning' : 'writing practice learning' })),
]
export const features: Feature[] = [...extra, ...defaultHomeCards.map(f => ({ id:f.id, title: f.title, description:f.desc, to:f.to, category: /quiz|mcq|gk|mock|writing|timer|challenge|mistake|essay|grammar|test/i.test(f.id) ? 'Practice' : 'Resources', keywords:f.id.replaceAll('-', ' ') }))]
  .filter((f,i,all) => all.findIndex(x => x.to === f.to) === i)
export function featureState(feature: Feature): 'paused' | 'free' {
  if (MPT_HIBERNATED && /^\/mpt(?:\/|$)/.test(feature.to)) return 'paused'
  return 'free'
}
export function searchFeatures(query: string) {
  const words = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/)
  return features.filter(f => words.every(w => `${f.title} ${f.description} ${f.category} ${f.keywords}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(w)))
}

/** Paused tools do not appear in discovery; route/API guards remain authoritative. */
export function discoverFeatures(query: string) {
  return searchFeatures(query).filter(feature => featureState(feature) !== 'paused')
}
