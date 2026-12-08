import MainContent from '@/components/MainContent'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { preload } from 'react-dom'
import { ArrowLeft, ArrowRight, List, Maximize2, Minimize2 } from 'lucide-react'
import {
  findOptionalTopic, loadOptionalTopic, optionalTopicNow, topicOutline, type TopicPayload,
} from '@/data/optionalNotes'
import { NoteBlocks } from '@/features/optional-notes/Blocks'
import LessonNotesCapture from '@/features/notes/LessonNotesCapture'
import LearningActions from '@/features/learning-journey/LearningActions'
import '@/features/notes/readerPresentation.css'

export default function OptionalTopicNotes() {
  const { subject: subjectSlug = '', topic: topicSlug = '' } = useParams()
  // The lookup returns a new wrapper object. Keep it stable between route
  // changes so a failed download does not restart this effect on every render.
  const found = useMemo(() => findOptionalTopic(subjectSlug, topicSlug), [subjectSlug, topicSlug])
  const [payload, setPayload] = useState<TopicPayload | null>(() => optionalTopicNow(subjectSlug, topicSlug))
  const [failed, setFailed] = useState(false)
  const [readingMode, setReadingMode] = useState(false)

  useEffect(() => {
    if (!found) return
    const controller = new AbortController()
    setFailed(false)
    setPayload(optionalTopicNow(subjectSlug, topicSlug))
    loadOptionalTopic(subjectSlug, topicSlug, controller.signal)
      .then(setPayload)
      .catch((error: unknown) => {
        if ((error as Error)?.name !== 'AbortError') setFailed(true)
      })
    return () => controller.abort()
  }, [subjectSlug, topicSlug, found])

  useEffect(() => {
    if (!readingMode) return
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setReadingMode(false) }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = oldOverflow; window.removeEventListener('keydown', onKey) }
  }, [readingMode])

  const outline = useMemo(() => (payload ? topicOutline(payload.blocks) : []), [payload])

  if (!found) {
    return (
      <MainContent className="mx-auto max-w-3xl px-4 py-16 text-center" data-cssv-ad-state="error">
        <h1 className="font-display text-2xl font-bold text-pine">Topic not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">No notes are published for this topic yet.</p>
        <Link to="/" className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-pine px-4 py-2 text-sm font-semibold text-emerald-50">
          <ArrowLeft className="h-4 w-4" /> Back to CSS Vista
        </Link>
      </MainContent>
    )
  }

  const { subject, topic } = found
  preload(`/study-material/optional/${subject.slug}/${topic.slug}.json`, { as: 'fetch', crossOrigin: 'anonymous' })
  const position = subject.topics.findIndex((item) => item.slug === topicSlug)
  const previous = position > 0 ? subject.topics[position - 1] : null
  const next = position >= 0 && position < subject.topics.length - 1 ? subject.topics[position + 1] : null

  return (
    <div className={"vista-reader"+(readingMode?" cssv-topic-reading":"")} data-cssv-ad-state={!payload ? (failed ? 'error' : 'loading') : undefined}>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
        <Link to="/" className="font-medium text-emerald-800 hover:underline underline-offset-2">CSS Vista</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/study-material/optional/${subject.slug}`} className="font-medium text-emerald-800 hover:underline underline-offset-2">
          {subject.subject}
        </Link>
      </nav>

      <header className="cssv-topic-heading mt-3 flex items-start justify-between gap-4 rounded-xl border bg-white p-4">
        <div className="min-w-0"><p className="atlas-chapter">Topic {position + 1} of {subject.topics.length} · {subject.subject}</p><h1 className="font-display text-xl font-bold leading-tight text-pine sm:text-2xl">{topic.title}</h1>
        <p className="mt-1.5 text-[12px] font-medium tabular-nums text-muted-foreground">
          Group {subject.group} · {topic.words.toLocaleString()} words ·
          about {Math.max(1, Math.round(topic.words / 200))} min read
        </p></div>
        <button type="button" aria-pressed={readingMode} aria-label={readingMode ? 'Exit full-screen reading' : 'Read full screen'} onClick={() => setReadingMode(value => !value)} className="cssv-reading-toggle inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold text-pine hover:bg-emerald-50">
          {readingMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          {readingMode ? 'Exit full screen' : 'Read full screen'}
        </button>
      </header>

      {payload ? <LearningActions title={topic.title} subject={subject.subject}/> :
        !failed && <div className="vista-reader-action-placeholder" aria-hidden="true"/>}
      <div className="cssv-topic-capture mt-3"><LessonNotesCapture title={topic.title} /></div>

      {/* A long unit needs its own contents; a short one does not. */}
      {outline.length > 3 && (
        <nav aria-label="On this page" className="mt-3 rounded-xl border bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            <List className="h-3.5 w-3.5" /> On this page
          </p>
          <ul className="mt-2 grid gap-x-5 gap-y-1 sm:grid-cols-2">
            {outline.map((item) => (
              <li key={item.id} style={{ paddingLeft: `${Math.max(0, item.level - 2) * 12}px` }}>
                <a href={`#${item.id}`} className="text-[13px] text-emerald-800 hover:underline underline-offset-2">
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {failed && !payload && (
        <p role="alert" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
          These notes could not be downloaded. Check your connection and reload the page.
        </p>
      )}

      {!payload && !failed && (
        <div className="mt-4 min-h-screen space-y-2.5" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-lg bg-white/70" />
          ))}
        </div>
      )}

      {payload && (
        <article className="cssv-note-watermark cssv-topic-article mt-4 rounded-xl border bg-white p-4 sm:p-5">
          <div className="cssv-note-watermark-content"><NoteBlocks blocks={payload.blocks} /></div>
        </article>
      )}

      <nav aria-label="Adjacent topics" className="mt-6 flex items-stretch justify-between gap-3">
        {previous ? (
          <Link to={`/study-material/optional/${subject.slug}/${previous.slug}`} className="group flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-white px-3 py-2.5 hover:border-emerald-700/50">
            <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0">
              <span className="block text-[11px] text-muted-foreground">Previous topic</span>
              <span className="block truncate text-[13px] font-semibold text-pine">{previous.title}</span>
            </span>
          </Link>
        ) : <span className="flex-1" />}
        {next ? (
          <Link to={`/study-material/optional/${subject.slug}/${next.slug}`} className="group flex min-w-0 flex-1 items-center justify-end gap-2 rounded-lg border bg-white px-3 py-2.5 text-right hover:border-emerald-700/50">
            <span className="min-w-0">
              <span className="block text-[11px] text-muted-foreground">Next topic</span>
              <span className="block truncate text-[13px] font-semibold text-pine">{next.title}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        ) : <span className="flex-1" />}
      </nav>
    </div>
  )
}
