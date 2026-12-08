import catalogue from './catalogue.json'

export interface Paper { id: string; year: number; name: string; count: number; printedCount?: number }
export interface Subject { id: string; name: string; kind: string; papers: Paper[] }
export const subjects: Subject[] = catalogue

export function coverageLabel(paper: Paper) {
  return paper.printedCount
    ? `${paper.count} of ${paper.printedCount} questions available`
    : `${paper.count} practice questions`
}
export interface Extract {
  id: number
  source: string
  url: string
  second?: string
  page: number | null
  part: string
}
export interface Question {
  id: string
  number: string
  stem: string
  choices: string[]
  extract: number
  instruction?: string
  review: { publisher?: true; explanation?: string; references: { label: string; url: string }[] }
  key: { choice: number }
}
export interface PaperContent { questions: Question[]; extracts: Extract[] }

const packs = import.meta.glob<Record<string, PaperContent>>('./packs/*.json', { import: 'default' })
export async function loadPaper(subject: Subject, paper: Paper) {
  const pack = await packs[`./packs/${subject.id}.json`]()
  if (!pack[paper.id]) throw new Error('Missing paper')
  return pack[paper.id]
}

export const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-pine hover:border-emerald-700 focus-visible:outline-emerald-700 disabled:opacity-40'
export const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-pine px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline-emerald-700'
