import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const origin = 'https://www.css-vista.com'
const pakistanDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' })
const dayFormat = /^\d{4}-\d{2}-\d{2}$/

export function recentCompletedDays(now, numberOfDays) {
  const today = Date.parse(`${pakistanDate.format(now)}T00:00:00Z`)
  return Array.from({ length: numberOfDays }, (_, index) => new Date(today - (index + 1) * 86_400_000).toISOString().slice(0, 10)).reverse()
}

export function inspectPublishing(currentAffairs, vistagram, expectedDays) {
  if (currentAffairs?.ok !== true || !Array.isArray(currentAffairs.days)) throw new Error('Invalid Current Affairs archive response')
  if (!Array.isArray(vistagram?.posts)) throw new Error('Invalid Vistagram archive response')
  const editions = new Map()
  for (const day of currentAffairs.days) {
    if (!dayFormat.test(day.publication_date) || !Number.isInteger(day.story_count) || editions.has(day.publication_date)) {
      throw new Error('Invalid or duplicate Current Affairs edition in the archive')
    }
    editions.set(day.publication_date, day.story_count)
  }
  const dailyPosts = new Map()
  const postIds = new Set()
  for (const post of vistagram.posts) {
    if (!post.id || postIds.has(post.id) || !['Pakistan', 'Global'].includes(post.scope)) {
      throw new Error('Invalid or duplicate post in the Vistagram archive')
    }
    postIds.add(post.id)
    const date = pakistanDate.format(new Date(post.publishedAt))
    const counts = dailyPosts.get(date) ?? { Pakistan: 0, Global: 0 }
    counts[post.scope]++
    dailyPosts.set(date, counts)
  }
  const currentAffairsMissing = expectedDays.filter(date => !(editions.get(date) > 0))
  const vistagramIncomplete = expectedDays.map(date => ({ date, ...(dailyPosts.get(date) ?? { Pakistan: 0, Global: 0 }) }))
    .filter(counts => counts.Pakistan !== 3 || counts.Global !== 3)
  return { currentAffairsMissing, vistagramIncomplete, passed: !currentAffairsMissing.length && !vistagramIncomplete.length }
}

async function fetchArchive(path) {
  const response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`)
  return response.json()
}

async function main() {
  const observedAt = new Date()
  const expectedDays = recentCompletedDays(observedAt, 14)
  const report = { observedAt: observedAt.toISOString(), expectedDays }
  try {
    const [currentAffairs, vistagram] = await Promise.all([
      fetchArchive('/api/daily-briefing.php?view=archive'),
      fetchArchive('/vistagram-content/index.json'),
    ])
    Object.assign(report, inspectPublishing(currentAffairs, vistagram, expectedDays))
  } catch (error) {
    Object.assign(report, { passed: false, error: error.message })
  }
  const file = 'test-artifacts/publishing-freshness.json'
  mkdirSync(dirname(file), { recursive: true })
  const result = JSON.stringify(report, null, 2)
  writeFileSync(file, result + '\n')
  console.log(result)
  if (!report.passed) process.exitCode = 1
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
