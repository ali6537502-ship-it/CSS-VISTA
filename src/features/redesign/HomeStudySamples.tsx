import { ArrowRight, ArrowUpRight, GraduationCap, NotebookPen, PenLine } from 'lucide-react'
import { Link } from 'react-router'
import { books } from '@/data/books'
import { firstLesson } from '@/features/learning-journey/model'
import HomeBookLink from './HomeBookLink'
import HomePaperFinder from './HomePaperFinder'
import HomeQuestion from './HomeQuestion'
import './studyDesk.css'

const courses = [
  { title: 'English grammar in 30 days', detail: 'Day 1 · Sentence foundations', to: firstLesson.path, icon: PenLine },
  { title: 'Essay writing with Miss Sadia Zahoor', detail: 'Essay themes, evidence and the marking rubric', to: '/essay', icon: NotebookPen },
  { title: 'General Science & Ability', detail: 'Interactive lessons, quizzes and a study schedule', to: '/gsa-tutor', icon: GraduationCap },
] as const

export default function HomeStudySamples() {
  return <div className="desk-home">
    <div className="catalogue-samples">
      <HomePaperFinder/>
      <HomeQuestion/>
      <section className="desk-courses" aria-labelledby="desk-courses-title">
        <h2 id="desk-courses-title">Courses you can start today</h2>
        {courses.map(({title,detail,to,icon:Icon}) => <Link key={title} to={to}><span className="desk-course-icon"><Icon size={21}/></span><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={16}/></Link>)}
        <Link className="desk-more" to="/gk">General Knowledge quizzes <ArrowRight size={15}/></Link>
      </section>
    </div>

    <section aria-labelledby="desk-shelf-title" className="desk-library">
      <div className="desk-section-title"><h2 id="desk-shelf-title">Books by Ali Hassan Sargana</h2><Link className="desk-more" to="/books">All books <ArrowRight size={15}/></Link></div>
      <div className="desk-shelf">{books.map(book => <article key={book.id}><div className="desk-book-cover"><img src={book.previewCover ?? book.cover} width="100" height="142" loading="lazy" alt=""/></div>
        <div><p className="desk-small-label">{book.pages} pages</p><h3>{book.title}</h3>
          <HomeBookLink book={book} className="desk-more"/></div>
      </article>)}</div>
    </section>

  </div>
}
