import catalogue from './catalogue.json'

export const subjects = catalogue
export type Subject = typeof subjects[number]
export type Paper = Subject['papers'][number]
export interface Extract {
  id: number
  source: string
  url: string
  second?: string
  page: number | null
  part: string
  review: boolean
  lines: string[]
}
export interface Question {
  id: string
  number: string
  stem: string
  choices: string[]
  extract: number
  instruction?: string
  review?: { explanation: string; references: { label: string; url: string }[] }
  key?: { choice: number; url: string }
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
