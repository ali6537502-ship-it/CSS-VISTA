import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Bookmark, CalendarDays, BookOpen, ListChecks } from 'lucide-react'
import { useAccount } from '@/lib/accountContext'
import { recentActivities } from '@/lib/progress'
import { AccountPage, TaskItem, useAccountSnapshot } from '@/pages/account/shared'
import { firstLesson, nextLearning, savedLearning } from '@/features/learning-journey/model'
import { useJourney } from '@/features/learning-journey/useJourney'
import { QuickActions } from '@/features/workspace/FeatureFinder'
import { examWorkspaces } from '@/features/workspace/registry'
import { taskExam } from '@/features/planner/pmsModel'
import { readableDay } from '@/features/planner/model'
import GettingStartedHelp from './GettingStartedHelp'

export default function StudyHome() {
  const { user, syncError } = useAccount()
  const { snapshot, refresh } = useAccountSnapshot()
  const { journey } = useJourney()
  const next = nextLearning(journey, recentActivities(40))
  const lesson = next ?? firstLesson
  const saved = savedLearning(journey)
  const name = user?.display_name?.trim().split(/\s+/)[0]
  const date = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi',
  }).format(new Date())
  const total = snapshot.todayTasks.length

  return (
    <AccountPage title="My CSS Vista" intro={name ? `${next ? 'Welcome back' : 'Welcome'}, ${name}.` : 'Your study workspace.'}
      action={<span className="desk-date"><CalendarDays size={16} aria-hidden="true"/>{date}</span>}>
      {syncError && <p role="alert" className="vista-error mb-5">{syncError} <Link to="/account/settings" className="underline">Review account sync</Link></p>}
      <div className="learner-desk">
        <section className="desk-lesson" aria-labelledby="next-lesson-title">
          <div className="desk-lesson-copy">
            <p className="desk-label"><BookOpen size={16} aria-hidden="true"/>{next ? 'Continue where you left off' : 'Suggested first lesson'}</p>
            <h2 id="next-lesson-title">{lesson.title}</h2>
            <p>{lesson.subject}</p>
            {!next && <p>Study a sentence, work through an example, then try a short self-check.</p>}
            <div className="desk-lesson-actions">
              <Link to={lesson.path} className="desk-start">{next ? 'Resume this activity' : 'Start grammar day 1'}<ArrowRight size={18}/></Link>
              {!next && <Link to="/account/subjects">Choose a subject</Link>}
            </div>
          </div>
          <div className="desk-landmark" aria-hidden="true">
            <img src="/images/study-atlas/islamabad-paper-atlas-560.webp" alt="" width="560" height="420"/>
          </div>
        </section>

        <section className="desk-exams" aria-labelledby="exam-workspaces-title">
          <h2 id="exam-workspaces-title">My exam preparation</h2>
          <div className="desk-exam-links">
            {examWorkspaces.map(track => {
              const upcoming = snapshot.due.upcoming.find(task => taskExam(task) === track.exam)
              return <Link key={track.exam} to={track.to} data-exam={track.exam}>
                <div>
                  <h3>{track.title}</h3><p>{track.description}</p>
                  {upcoming && <p className="desk-next-session">Next session · {readableDay(upcoming.date, true)} · {upcoming.topic}</p>}
                </div>
                <ArrowRight size={19} aria-hidden="true"/>
              </Link>
            })}
          </div>
        </section>

        <div className="desk-columns">
          <section className="desk-panel" aria-labelledby="today-plan">
            <div className="desk-panel-title"><CalendarDays/><h2 id="today-plan">Today’s study plan</h2></div>
            {total > 0 ? <>
              <p>{snapshot.todayDone.length} of {total} scheduled tasks complete</p>
              <ul className="desk-tasks">{snapshot.todayTasks.slice(0, 3).map(task => <li key={task.id}><TaskItem task={task} refresh={refresh}/></li>)}</ul>
            </> : <p>Your schedule is clear today. Add a subject and a time for your next study session.</p>}
            {examWorkspaces.map(track => {
              const overdue = snapshot.due.overdue.filter(task => taskExam(task) === track.exam).length
              if (!overdue && !snapshot.todayTasks.some(task => taskExam(task) === track.exam)) return null
              return <Link key={track.exam} className="desk-panel-link" to={'/account/tasks?exam=' + track.exam + '&view=today'}>
                {track.title} daily tasks{overdue > 0 && ' · ' + overdue + ' overdue'}<ArrowRight size={16}/>
              </Link>
            })}
            {!total && !snapshot.due.overdue.length && <a className="desk-panel-link" href="#exam-workspaces-title">Choose my exam workspace<ArrowRight size={16}/></a>}
          </section>
          <section className="desk-panel desk-saved" aria-labelledby="saved-heading">
            <div className="desk-panel-title"><Bookmark/><h2 id="saved-heading">Saved for revision</h2></div>
            {saved.length ? <ul>{saved.slice(0, 3).map(item => <li key={item.path}><Link to={item.path}><span><strong>{item.title}</strong><small>{item.subject}</small></span><ArrowUpRight size={16}/></Link></li>)}</ul> :
              <p>Choose “Save for revision” on a lesson. You can reopen your saved topics here.</p>}
            <Link className="desk-panel-link" to="/account/revision">View saved material<ArrowRight size={16}/></Link>
          </section>
        </div>

        <div className="vista-progress-strip">
          <span><strong>{snapshot.syllabusCompleted}</strong>syllabus items completed</span>
          <span><strong>{snapshot.stats.attempted ? snapshot.stats.accuracy + '%' : '—'}</strong>recorded MCQ accuracy</span>
          <span><strong>{saved.length}</strong>saved learning items</span>
          <Link to="/account/progress">Review my progress →</Link>
        </div>
        <QuickActions/>
        <section className="desk-exercises" aria-labelledby="exercises-title">
          <ListChecks size={28} aria-hidden="true"/>
          <div><h2 id="exercises-title">Check your sentence skills</h2><p>Try a grammar question and read the explanation.</p></div>
          <Link className="desk-panel-link" to="/grammar-course?day=1&section=questions">Open grammar practice<ArrowRight size={16}/></Link>
        </section>
        <GettingStartedHelp/>
      </div>
    </AccountPage>
  )
}
