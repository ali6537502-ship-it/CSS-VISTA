import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BookMarked, BookOpen, Calculator, ClipboardList,
  Compass, Files, GraduationCap, History, LayoutGrid, LibraryBig, ListChecks, Map, Newspaper, Timer,
} from 'lucide-react'
import { books } from '@/data/books'
import type { HomeCard } from '@/lib/admin'
import HomeBookLink from './HomeBookLink'

const sections = [
  { id: 'cssv-home-ad-free-top', label: 'Overview', icon: Compass },
  { id: 'quick-access', label: 'Starting points', icon: Map },
  { id: 'featured-services', label: 'Mentor resources', icon: GraduationCap },
  { id: 'all-css-vista-features', label: 'Feature catalogue', icon: LayoutGrid },
  { id: 'home-vistagram', label: 'Vistagram', icon: Newspaper },
  { id: 'continue-studying', label: 'Study history', icon: History },
  { id: 'desk-quiz-title', label: 'Sample questions', icon: ListChecks },
  { id: 'desk-shelf-title', label: 'Book library', icon: LibraryBig },
]

export function HomeSectionIndex({ cards }: { cards: HomeCard[] }) {
  const [active, setActive] = useState(sections[0].id)
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)')
    let frame = 0
    const update = () => {
      frame = 0
      const marker = Math.min(window.innerHeight * 0.25, 260)
      const entered = sections.filter(({ id }) => {
        const heading = document.getElementById(id)
        return heading && heading.getBoundingClientRect().top <= marker
      })
      setActive(entered.at(-1)?.id ?? sections[0].id)
    }
    const schedule = () => {
      if (wide.matches && !frame) frame = requestAnimationFrame(update)
    }
    schedule()
    const canvas = document.querySelector('.home-canvas')
    const observer = new ResizeObserver(schedule)
    if (canvas) observer.observe(canvas)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
  const tools = [
    { id: 'css-eligibility-calculator', label: 'Age & attempts', icon: Calculator },
    { id: 'subject-selector', label: 'Subject selector', icon: ClipboardList },
    { id: 'past-papers', label: 'Past paper archive', icon: Files },
  ].flatMap(tool => {
    const card = cards.find(item => item.id === tool.id)
    return card ? [{ ...tool, to: card.to }] : []
  })
  return <aside className="home-index"><div className="home-index-inner">
    <nav aria-label="Homepage sections">
      <h2><BookOpen aria-hidden="true" size={19}/> Study index</h2>
      {sections.map(({ id, label, icon: Icon }) => <Link key={id} to={'#' + id} onClick={() => {
        if (window.location.hash === '#' + id) document.getElementById(id)?.scrollIntoView()
      }} aria-current={active === id ? 'location' : undefined}>
        <Icon size={17} aria-hidden="true"/>{label}
      </Link>)}
    </nav>
    {tools.length > 0 && <nav aria-label="Exam reference tools">
      <h3>Exam tools</h3>
      {tools.map(({ to, label, icon: Icon }) => <Link key={to} to={to}><Icon size={16} aria-hidden="true"/>{label}</Link>)}
    </nav>}
  </div></aside>
}

export function HomeResourceRail({ challenge, shelf }: { challenge?: HomeCard; shelf?: HomeCard }) {
  const [bookIndex, setBookIndex] = useState(Math.max(0, books.findIndex(book => !book.accountRequired)))
  const book = books[bookIndex]
  if (!challenge && !shelf) return null
  function turnBook(direction: number) {
    setBookIndex(current => (current + direction + books.length) % books.length)
  }
  return <aside className="home-resource-rail" aria-label="Study resources"><div className="home-resource-inner">
    {challenge && <Link to={challenge.to} className="home-challenge">
      <span className="home-challenge-clock" aria-hidden="true"><Timer size={20}/>05<span>:</span>00</span>
      <h2>Five-minute challenge</h2>
      <span className="home-challenge-go">Open quiz <ArrowUpRight size={17} aria-hidden="true"/></span>
    </Link>}
    {shelf && book && <section className="home-spotlight" aria-labelledby="home-book-spotlight">
      <h2 id="home-book-spotlight"><BookMarked size={16} aria-hidden="true"/> Book spotlight</h2>
      <div className="home-spotlight-stage"><img key={book.id} src={book.previewCover ?? book.cover} width="100" height="142" loading="lazy" alt=""/></div>
      <div className="home-book-selector">
        <span>{bookIndex + 1} / {books.length}</span>
        <button type="button" aria-label="Previous spotlight book" onClick={() => turnBook(-1)}><ArrowLeft size={16}/></button>
        <button type="button" aria-label="Next spotlight book" onClick={() => turnBook(1)}><ArrowRight size={16}/></button>
      </div>
      <div aria-live="polite" aria-atomic="true"><h3>{book.title}</h3><p>{book.pages} pages · Ali Hassan Sargana</p></div>
      <HomeBookLink book={book} className="home-book-read"/>
      <Link className="home-book-library" to={shelf.to}>All books <ArrowDownRight size={14} aria-hidden="true"/></Link>
    </section>}
  </div></aside>
}
