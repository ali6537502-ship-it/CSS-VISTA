import { ArrowRight, BookOpen, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { cardIcons } from '@/data/homeCardIcons'
import type { HomeCard } from '@/lib/admin'

const groups = [
  { id: 'exam', title: 'Syllabi and exam guidance', cards: ['start-css', 'css-vista', 'pms-vista', 'css-eligibility-calculator', 'fpsc-syllabus', 'subject-selector', 'checklists', 'dates', 'fpsc', 'psych-viva'] },
  { id: 'written', title: 'Written papers and MCQs', cards: ['css-past-paper-mcqs', 'css-subject-mcqs', 'past-papers', 'css-past-paper-analysis', 'test-series', 'answer-writing', 'answer-evaluation', 'essay', 'essay-themes', 'five-minute', 'games', 'answer-timer', 'gk', 'one-liner-gk', 'mpt', 'mpt-grand-mock'] },
  { id: 'reading', title: 'Courses and reading', cards: ['notes', 'handwritten-notes', 'grammar-course', 'language-grammar', 'vocab', 'gsa-tutor', 'lectures', 'books', 'current-affairs', 'islamic-references', 'research-resources', 'opinions'] },
  { id: 'tools', title: 'Planning, mentors and community', cards: ['exam-intelligence', 'study-planner', 'factbook', 'study-tools', 'dashboard', 'mistakes', 'photo-compressor', 'consultation', 'mentors', '100-million-trees'] },
]

export default function HomeDirectory({ cards }: { cards: HomeCard[] }) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState('')
  const selected = cards.find(card => card.id === selectedId)
  const sections = groups.map(group => ({ ...group, entries: cards.filter(card => group.cards.includes(card.id)) }))
  const additional = cards.filter(card => !groups.some(group => group.cards.includes(card.id)))
  if (additional.length) sections.push({ id: 'more', title: 'More from CSS Vista', cards: [], entries: additional })

  return <section className="catalogue-directory" aria-labelledby="all-css-vista-features">
    <div className="catalogue-directory-title"><div className="catalogue-directory-tools"><h2 id="all-css-vista-features" tabIndex={-1}>All CSS Vista features</h2>
      {cards.length > 0 && <form className="catalogue-feature-picker" aria-label="Open a specific feature" onSubmit={event => {
        event.preventDefault()
        if (selected) navigate(selected.to)
      }}>
        <select aria-label="Choose a feature" value={selected?.id ?? ''} onChange={event => setSelectedId(event.target.value)}>
          <option value="">Choose a feature…</option>
          {sections.filter(group => group.entries.length).map(group =>
            <optgroup label={group.title} key={group.id}>{group.entries.map(card =>
              <option key={card.id} value={card.id}>{card.title}</option>)}</optgroup>)}
        </select>
        <button type="submit" aria-label="Open selected feature" disabled={!selected}><ArrowRight size={18}/></button>
      </form>}</div>
      <nav aria-label="Jump to a feature group">{sections.filter(group => group.entries.length).map(group =>
        <Link key={group.id} to={'#features-' + group.id}>{group.title}</Link>)}</nav>
    </div>
    {sections.filter(group => group.entries.length).map(group =>
      <section className="catalogue-group" key={group.id} aria-labelledby={'features-' + group.id}>
        <h3 id={'features-' + group.id} tabIndex={-1}>{group.title}</h3>
        <ul>{group.entries.map(card => {
          const Icon = cardIcons[card.icon] ?? BookOpen
          return <li key={card.id}><Link to={card.to}><span className="catalogue-icon"><Icon size={19} aria-hidden="true"/></span>
            <span><strong>{card.title}</strong><small>{card.desc}</small></span><ChevronRight size={15} aria-hidden="true"/>
          </Link></li>
        })}</ul>
      </section>)}
  </section>
}
