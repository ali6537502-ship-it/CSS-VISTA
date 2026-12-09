import { Link } from 'react-router'
import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import {
  ArrowRight, BarChart3, BookOpen, CalendarCheck2, ChevronRight,
  CheckCircle2, ClipboardCheck, FileText, Globe2, ListChecks, Map, SpellCheck,
  PlayCircle, Search, Eye, EyeOff,
  TimerReset, UserPlus, type LucideIcon,
} from 'lucide-react'
import { getState, getStats } from '@/lib/store'
import { getRevisionStats, recentActivities, type Activity } from '@/lib/progress'
import { defaultHomeCards, sortHomeCardsByPriority } from '@/data/homeCards'
import { firstLesson, nextLearning } from '@/features/learning-journey/model'
import { useJourney } from '@/features/learning-journey/useJourney'
import HomeStudySamples from '@/features/redesign/HomeStudySamples'
import { HomeSectionIndex, HomeResourceRail } from '@/features/redesign/HomeRails'
import HomeDirectory from '@/features/redesign/HomeDirectory'
import { css2026WrittenResult } from '@/data/css2026Result'
import '@/features/redesign/homeCatalogue.css'
import '@/features/redesign/homeLayout.css'
import { buildDailyPlan, localDateKey } from '@/lib/studyPlanner'
import { lazyWithRecovery } from '@/lib/chunkRecovery'
import { scheduleIdleWork } from '@/lib/idle'
import { useAccount } from '@/lib/accountContext'
import LuckyDrawDiscovery from '@/components/LuckyDrawDiscovery'
import { MptMockStrip } from '@/components/mpt/MptMockStrip'
import { MPT_HIBERNATED } from '@/lib/featureHibernation'
import TutorialVideoCard from '@/components/TutorialVideoCard'

interface LinkCard {
  title: string
  description: string
  to: string
  icon: LucideIcon
}

const quickActions: LinkCard[] = [
  {
    title: 'CSS optional subject guides',
    description: '45 subject outlines and topic guides',
    to: '/css-vista',
    icon: BookOpen,
  },
  {
    title: 'Punjab PMS syllabus',
    description: '40 subject outlines and chapter plans',
    to: '/pms-vista',
    icon: Map,
  },
  {
    title: 'CSS subject MCQs',
    description: 'Compulsory and optional question banks',
    to: '/css-mcqs',
    icon: ListChecks,
  },
  {
    title: 'English grammar course',
    description: '30 days · lessons, practice & reference',
    to: '/grammar-course',
    icon: SpellCheck,
  },
  {
    title: 'Past paper analysis',
    description: '3,277 questions mapped topic-wise',
    to: '/css-past-paper-analysis',
    icon: BarChart3,
  },
  {
    title: 'CSS MPT',
    description: 'MCQs, timed mocks & review',
    to: '/mpt',
    icon: TimerReset,
  },
  {
    title: 'General Knowledge quizzes',
    description: 'One-liners and category-wise MCQs',
    to: '/gk',
    icon: Globe2,
  },
]

const featuredServices = [
  {
    title: 'Customized Written Test Series',
    description: 'Choose your subjects and print a test schedule with Miss Sadia Zahoor, PAS.',
    to: '/test-series',
    action: 'Start customizing',
    variant: 'test',
  },
  {
    title: 'Miss Sadia Zahoor’s handwritten notes',
    description: 'Handwritten, annotated preparation for CSS subjects.',
    to: '/handwritten-notes',
    action: 'Explore notes',
    variant: 'handwritten',
  },
  {
    title: 'CSS Notes by Sir Ali Hassan Sargana',
    description: 'Structured examination notes for Current Affairs, Pakistan Affairs, Criminology and Political Science.',
    to: '/notes',
    action: 'View library',
    variant: 'library',
  },
]

function relativeTime(timestamp: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'Yesterday' : `${days} days ago`
}

function openSearch() {
  window.dispatchEvent(new Event('cssvista:open-search'))
}


function HomeHero() {
  const { user } = useAccount()

  return (
    <section
      className="catalogue-hero"
      aria-labelledby="css-vista-home-title"
    >
      <img className="catalogue-art" src="/images/study-atlas/islamabad-paper-atlas-960.webp"
        srcSet="/images/study-atlas/islamabad-paper-atlas-560.webp 560w, /images/study-atlas/islamabad-paper-atlas-960.webp 960w"
        sizes="(max-width: 600px) 57vw, (max-width: 1000px) 54vw, 560px" width="960" height="640" alt="" fetchPriority="high" />
      <div className="catalogue-intro">
        <p className="catalogue-kicker">Pakistan’s CSS &amp; PMS exams</p>
        <h1 id="css-vista-home-title">Everything you need to prepare. <span>Free study resources. Expert guidance.</span></h1>
        <p>Access free past papers, MCQs, grammar and essay study tools. Inquire separately about paid mentor notes and personalised services.</p>
        <div className="catalogue-actions">
          <Link to="#all-css-vista-features">All CSS Vista features <ArrowRight size={16}/></Link>
          <Link to={user ? '/account/dashboard' : '/start-css'}>{user ? 'My study home' : 'Beginner’s guide to CSS'} <ChevronRight size={15}/></Link>
        </div>
      </div>
    </section>
  )
}

function HomeAccount() {
  const { user } = useAccount()
  return (
      <div className="cssv-home-account-column">
        <div className="cssv-home-account-heading">
          <span className="cssv-home-account-icon" aria-hidden="true"><UserPlus className="h-5 w-5" /></span>
          <span className="cssv-home-account-status"><i /> Always free</span>
        </div>
        <h2 className="cssv-home-account-title"><span>Free</span> student account</h2>
        <p className="cssv-home-account-intro">Save lessons for revision and keep your place across study sessions.</p>
        <ul className="cssv-home-account-benefits" aria-label="Free account benefits">
          <li><CheckCircle2 /><span><strong>Continue instantly</strong> from your last question or resource</span></li>
          <li><CheckCircle2 /><span><strong>Access daily Current Affairs</strong> alongside MCQs and study resources</span></li>
          <li><CheckCircle2 /><span><strong>Keep everything together</strong>—planner, progress, bookmarks and mistakes</span></li>
        </ul>
        <Link to={user ? '/account/dashboard' : '/account?mode=create'} className="cssv-home-account-cta">
          {user ? 'Open my dashboard' : 'Create my free account'} <ArrowRight className="h-4 w-4" />
        </Link>
        {!user && <span className="cssv-home-account-note">No payment required · Private study data</span>}
      </div>
  )
}

const ExamIntelligenceHomeCard = lazyWithRecovery(() => import('@/components/ExamIntelligenceHomeCard'))
const VistagramHomePreview = lazyWithRecovery(() => import('@/features/vistagram/HomePreview'))
const TutorialAnnouncement = lazyWithRecovery(() => import('@/components/TutorialAnnouncement'))
const MilestoneCelebration = lazyWithRecovery(() => import('@/components/MilestoneCelebration').then((m) => ({ default: m.MilestoneCelebration })))

function NearViewport({ enabled = true, children, id }: { enabled?: boolean; children: ReactNode; id?: string }) {
  const markerRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!enabled || ready) return undefined
    const marker = markerRef.current
    if (!marker) return undefined

    if (!('IntersectionObserver' in window)) {
      return scheduleIdleWork(() => setReady(true), { timeout: 4_000, fallbackDelay: 2_000 })
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      setReady(true)
      observer.disconnect()
    }, { rootMargin: '320px 0px' })

    observer.observe(marker)
    return () => observer.disconnect()
  }, [enabled, ready])

  if (!enabled) return null

  return (
    <div ref={markerRef} id={id} className="min-h-px">
      {ready && <Suspense fallback={null}>{children}</Suspense>}
    </div>
  )
}

function SectionHeading({
  title,
  eyebrow,
  action,
  to,
  headingId,
  visibility,
}: {
  title: string
  eyebrow?: string
  action?: string
  to?: string
  headingId?: string
  visibility?: { open: boolean; onToggle: () => void; label: string }
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">{eyebrow}</p>}
        <h2 id={headingId} className="mt-0.5 text-[17px] font-bold tracking-[-0.02em] text-slate-900 sm:text-lg">{title}</h2>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {action && to && (
          <Link to={to} className="cssv-tap inline-flex min-h-9 items-center gap-0.5 rounded-lg px-1.5 text-xs font-bold text-emerald-800">
            {action} <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {visibility && <VisibilityToggle {...visibility} />}
      </div>
    </div>
  )
}

function VisibilityToggle({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`cssv-visibility-toggle cssv-tap group inline-flex min-h-9 items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[10px] font-extrabold shadow-sm ${open ? 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:text-emerald-900' : 'border-emerald-900 bg-emerald-950 text-white shadow-[0_5px_16px_rgba(6,63,49,0.16)]'}`}
      aria-expanded={open}
      aria-label={`${open ? 'Hide' : 'Show'} ${label}`}
    >
      <span className={`grid h-6 w-6 place-items-center rounded-full ${open ? 'bg-slate-100 text-slate-500 group-hover:bg-emerald-50 group-hover:text-emerald-800' : 'bg-amber-300 text-emerald-950'}`}>
        {open ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </span>
      {open ? 'Hide' : 'Show'}
    </button>
  )
}

function AnimatedCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={`cssv-collapsible-panel ${open ? 'is-open' : 'is-closing'}`} aria-hidden={!open} inert={!open}>
      <div className="cssv-collapsible-panel-inner">{children}</div>
    </div>
  )
}


function getContinueProgress(activity: Activity | undefined, stats: ReturnType<typeof getStats>, state: ReturnType<typeof getState>) {
  if (!activity) return 0
  if (/mpt|gk|quiz|five-minute/.test(activity.path)) return stats.accuracy
  const slug = activity.path.split('?')[0].split('/').filter(Boolean).at(-1) ?? ''
  return state.subjectProgress[slug] ?? 0
}

export default function Home() {
  const { user, loading } = useAccount()
  return <HomeContent key={user?.id ?? (loading ? 'loading' : 'visitor')} />
}

function hasStoredAccount() {
  try { return Boolean(localStorage.getItem('cssvista:progress-owner')) } catch { return true }
}

function HomeContent() {
  const location = useLocation()
  const { user } = useAccount()
  const [showContinueStudy, setShowContinueStudy] = useState(true)
  const [homeCards, setHomeCards] = useState(defaultHomeCards)
  const { loading } = useAccount()
  const readPersonalState = !loading && (Boolean(user) || !hasStoredAccount())
  const initialState = readPersonalState ? getState() : undefined

  const { journey } = useJourney()
  const history = readPersonalState ? recentActivities(40) : []
  const lastLesson = nextLearning(journey, history)
  const legacy = history.find(item => item.path.startsWith('/') && !item.path.startsWith('//') && !item.path.includes('\\'))
  const activity: Activity | undefined = lastLesson && (!legacy || lastLesson.visitedAt >= legacy.ts)
    ? { path: lastLesson.path, label: lastLesson.title, ts: lastLesson.visitedAt, type: 'page' }
    : legacy
  const start = user ? firstLesson.path : '/start-css'
  const due = readPersonalState ? getRevisionStats().due : 0
  const today = useMemo(() => localDateKey(), [])
  const completed = initialState?.planTaskCompletions?.[today] ?? []
  const plannerSettings = initialState?.studyPlanner
  const hasPlanner = Boolean(plannerSettings)
  const todayTasks = useMemo(
    () => plannerSettings && initialState
      ? buildDailyPlan(plannerSettings, initialState.subjectProgress, today, due).slice(0, 4)
      : [],
    [initialState, plannerSettings, due, today],
  )
  const completedCount = todayTasks.filter((task) => completed.includes(task.id)).length
  const [showDailyCelebration, setShowDailyCelebration] = useState(false)
  useEffect(() => {
    if (!todayTasks.length || completedCount !== todayTasks.length) return
    const key = ['cssvista:celebrated:daily-plan', user?.id ?? 'visitor', today].join(':')
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
      setShowDailyCelebration(true)
    } catch { /* Device storage is optional for the celebration. */ }
  }, [completedCount, todayTasks.length, today, user?.id])
  const continueProgress = initialState && activity ? getContinueProgress(activity, getStats(initialState), initialState) : 0
  const allFeatures = useMemo(
    () => sortHomeCardsByPriority(homeCards
      .filter((card) => (
        card.visible
        && !(MPT_HIBERNATED && (card.to.startsWith('/mpt') || card.id === 'mpt-grand-mock'))
        && card.id !== 'pms-grand-mock'
        && !card.to.includes('mode=pms-mock')
        && !card.to.includes('/current-affairs')
        && card.id !== 'pakistan-affairs'
        && !card.to.includes('/pakistan-affairs')
        && card.id !== 'trend-analyzer'
        && !card.to.includes('/trend-analyzer')
        && card.id !== 'book-summaries'
        && !card.to.startsWith('/book-summaries')
        && card.id !== 'downloads'
        && !card.to.includes('/downloads')
        && !['study-material', 'optional-notes'].includes(card.id)
        && !['/study-material', '/study-material/optional'].includes(card.to.split(/[?#]/)[0].replace(/\/+$/, ''))
      )))
      ,
    [homeCards],
  )

  useEffect(() => {
    setShowContinueStudy(true)
  }, [location.key])

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined
    const cancel = scheduleIdleWork(() => {
      void import('@/lib/admin').then(({ ADMIN_CONTENT_EVENT, mergedHomeCards }) => {
        if (!active) return
        const refresh = () => setHomeCards(mergedHomeCards(defaultHomeCards))
        refresh()
        window.addEventListener(ADMIN_CONTENT_EVENT, refresh)
        unsubscribe = () => window.removeEventListener(ADMIN_CONTENT_EVENT, refresh)
      }).catch(() => { /* Keep the bundled catalogue available offline. */ })
    }, { timeout: 3000, fallbackDelay: 900 })
    return () => { active = false; cancel(); unsubscribe?.() }
  }, [])

  useEffect(() => {
    const restoreDismissedPanels = () => {
        setShowContinueStudy(true)
    }
    window.addEventListener('pageshow', restoreDismissedPanels)
    window.addEventListener('popstate', restoreDismissedPanels)
    return () => {
      window.removeEventListener('pageshow', restoreDismissedPanels)
      window.removeEventListener('popstate', restoreDismissedPanels)
    }
  }, [])

  const challenge = allFeatures.find(card => card.id === 'five-minute')
  const shelf = allFeatures.find(card => card.id === 'books')
  return (
    <div className="cssv-home catalogue-home min-h-screen pb-4 text-slate-900">
      <div className={'home-layout' + (challenge || shelf ? ' has-resource-rail' : '')}>
        <HomeSectionIndex cards={allFeatures}/>
        <div className="home-canvas">
        <div id="cssv-home-ad-free-top" data-cssv-auto-ad-exclusion="home-top">
          <div
            className="cssv-reveal mb-2 flex w-full flex-col items-center gap-1 text-center text-[11px] leading-tight text-emerald-800 sm:flex-row sm:justify-between sm:gap-2 sm:text-[12px]"
            style={{ '--cssv-delay': '20ms' } as CSSProperties}
            dir="rtl"
            lang="ar"
          >
            <span className="sm:flex-1 sm:truncate">سُبْحَانَ اللهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ وَرِضٰی نَفْسِهِ وَزِنَةَ عَرْشِهِ وَمِدَادَ كَلِمَاتِهِ</span>
            <span className="sm:flex-1 sm:truncate">اَللّٰهُمَّ صَلِّ عَلٰی مُحَمَّدٍ وَّعَلٰی آلِ مُحَمَّدٍ</span>
            <span className="sm:flex-1 sm:truncate">رَبِّ زِدْنِیْ عِلْمًا</span>
          </div>
          <button
            type="button"
            onClick={openSearch}
            className="cssv-glass-panel cssv-home-search cssv-reveal cssv-tap flex h-11 w-full items-center gap-2.5 rounded-xl border px-3 text-left"
            style={{ '--cssv-delay': '40ms' } as CSSProperties}
            aria-label="Search notes, MCQs, subjects, past papers and more"
          >
            <Search className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="min-w-0 flex-1 truncate text-[13px] text-slate-600">Search notes, MCQs, subjects, past papers…</span>
            <kbd className="hidden rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 sm:block">Ctrl K / ⌘ K</kbd>
          </button>

          <HomeHero />
        </div>

        <section className="cssv-reveal mt-6" style={{ '--cssv-delay': '120ms' } as CSSProperties} aria-labelledby="quick-access">
          <div className="catalogue-section-head"><h2 id="quick-access">Start preparing</h2><Link to={css2026WrittenResult.pagePath}>CSS 2026 written result <ArrowRight size={15}/></Link></div>
          <div className="catalogue-quick">
            {quickActions.filter((item) => !(MPT_HIBERNATED && item.to.startsWith('/mpt'))).map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="catalogue-shortcut"
              >
                <span className="catalogue-icon"><item.icon size={22} aria-hidden="true"/></span>
                <span><strong>{item.title}</strong><small>{item.description}</small></span>
                <ChevronRight className="catalogue-shortcut-arrow" size={15} aria-hidden="true"/>
              </Link>
            ))}
          </div>
        </section>

        <section className="cssv-reveal mt-6" style={{ '--cssv-delay': '160ms' } as CSSProperties} aria-labelledby="featured-services">
          <SectionHeading title="Mentor notes and written tests" headingId="featured-services" />
          <div className="catalogue-mentors">
            {featuredServices.map((service) => (
              <Link
                key={service.to}
                to={service.to}
                className={'catalogue-mentor catalogue-mentor-' + service.variant}
              >
                {service.variant === 'test' ? <span className="catalogue-mentor-art"><ClipboardCheck size={44} strokeWidth={1.4}/></span>
                  : <img loading="lazy" src={service.variant === 'library' ? '/images/study-atlas/mentor-ali.jpg' : '/images/study-atlas/mentor-sadia.jpg'} width="64" height="76" alt=""/>}
                <span className="catalogue-mentor-copy"><strong>{service.title}</strong><small>{service.description}</small>
                  <b>{service.action} <ArrowRight size={14}/></b></span>
              </Link>
            ))}
          </div>
        </section>

        <HomeDirectory cards={allFeatures} />

        <section className="mt-4 rounded-[24px] border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-[#e8f5e9] px-5 py-5 shadow-sm sm:px-7 sm:py-6" aria-labelledby="home-pms-vista-title">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[.13em] text-emerald-800">Free Punjab PMS preparation · Updated PPSC syllabus</p>
              <h2 id="home-pms-vista-title" className="mt-2 font-[Georgia,serif] text-2xl font-semibold leading-tight text-slate-900 sm:text-3xl">PMS Vista — prepare every chapter with a plan</h2>
              <p className="mt-2 max-w-3xl text-[13px] leading-6 text-slate-700">Explore 40 compulsory and optional subject outlines, read the revised PMS syllabus online, and build your own chapter-by-chapter timetable with analytical notes commands and revision tracking. Free to use.</p>
            </div>
            <Link to="/pms-vista" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-900 px-5 py-3 text-[13px] font-bold text-white transition hover:bg-emerald-800">Explore PMS Vista <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>
          </div>
        </section>

        <Link to="/100-million-trees" className="group relative isolate mt-4 block overflow-hidden rounded-[26px] border border-[#96c69b]/40 bg-[#092f23] text-white shadow-[0_18px_48px_rgba(5,47,29,0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_25px_55px_rgba(5,47,29,0.24)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-emerald-500" aria-label="Explore the Esar ul Ebad Welfare Foundation and CSS Vista 100 Million Trees for Punjab campaign">
          <img onError={e => { e.currentTarget.style.opacity = "0" }} src="https://images.unsplash.com/photo-1568309507341-b4cfba3caf92?auto=format&fit=crop&w=1400&q=78" width="1400" height="700" loading="lazy" decoding="async" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-700 group-hover:scale-[1.035]"/>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06291f] via-[#073a2b]/95 to-[#06291e]/55" aria-hidden="true"/>
          <div className="pointer-events-none absolute -right-8 -top-16 h-52 w-52 rounded-full border border-emerald-100/20 sm:h-72 sm:w-72" aria-hidden="true"/>
          <div className="relative flex min-h-[178px] flex-col justify-between gap-4 p-5 sm:min-h-[194px] sm:flex-row sm:items-center sm:gap-8 sm:p-7">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex w-fit max-w-full items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 shadow-sm backdrop-blur-md sm:gap-3 sm:px-3">
                <img src="/images/esar-ul-ebad-logo.webp" width="43" height="43" loading="lazy" alt="Original Esar ul Ebad Welfare Foundation logo" className="h-9 w-9 shrink-0 rounded-full bg-white object-contain p-0.5 sm:h-11 sm:w-11"/>
                <span className="text-lg font-light text-[#daf6bc]" aria-hidden="true">×</span>
                <span className="flex h-10 items-center rounded-lg bg-white px-2 sm:h-11 sm:px-3"><img src="/images/logo.webp" width="130" height="44" loading="lazy" alt="Original CSS Vista logo" className="h-8 w-[100px] object-contain sm:h-9 sm:w-[130px]"/></span>
              </div>
              <span className="block text-[9px] font-extrabold uppercase tracking-[.13em] text-[#d9f3bd] sm:text-[10px]">ESAR UL EBAD WELFARE FOUNDATION × CSS VISTA</span>
              <h2 className="mt-1.5 max-w-[690px] font-[Georgia,serif] text-[26px] font-semibold leading-[1.12] tracking-tight sm:text-[35px]">100 Million Trees for Punjab</h2>
              <p className="mt-2 max-w-xl text-[11px] leading-relaxed text-[#e5f5e3] sm:text-[13px]">Plant a sapling. Share its story. Track approved community contributions towards a greener Punjab.</p>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-[#d9f4b6] px-4 py-3 text-[12px] font-extrabold text-[#16492f] shadow-[0_10px_28px_rgba(0,0,0,0.2)] transition-transform group-hover:translate-x-1 sm:mt-12">Explore the campaign <ArrowRight className="h-4 w-4"/></span>
          </div>
        </Link>

        <MptMockStrip className="mt-3" />


        <NearViewport id="home-vistagram"><VistagramHomePreview /></NearViewport>

        <section className="cssv-reveal mt-5" style={{ '--cssv-delay': '80ms' } as CSSProperties} aria-labelledby="continue-studying">
          <SectionHeading
            title="Continue studying"
            headingId="continue-studying"
            action="History"
            to="/dashboard"
            visibility={{ open: showContinueStudy, onToggle: () => setShowContinueStudy((current) => !current), label: 'Continue studying panel' }}
          />
          <AnimatedCollapse open={showContinueStudy}>
            <article className="cssv-glass-panel cssv-continue-panel overflow-hidden rounded-2xl border text-slate-900">
              <div className="relative flex min-h-[96px] items-center gap-3 overflow-hidden p-3 sm:p-3.5">
                <div className="cssv-continue-grid absolute inset-0 opacity-40" aria-hidden="true" />
                <div className="cssv-glass-icon relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-emerald-800">
                  {activity?.type === 'past-paper' ? <FileText className="h-5 w-5" /> : <PlayCircle className="h-5 w-5" />}
                </div>
                <div className="relative min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                    {activity ? 'Pick up where you stopped' : 'Your first step'}
                  </p>
                  <h3 className="mt-0.5 line-clamp-1 text-[14px] font-bold">
                    {activity?.label || (user ? firstLesson.title : 'Build your CSS preparation roadmap')}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                    {activity ? relativeTime(activity.ts) : user ? firstLesson.subject : 'Choose subjects, understand the exam and begin with confidence.'}
                  </p>
                  {continueProgress > 0 && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-emerald-950/10">
                        <span className="cssv-progress block h-full rounded-full bg-amber-400" style={{ width: `${continueProgress}%` }} />
                      </span>
                      <span className="text-[10px] font-bold text-emerald-800">{continueProgress}%</span>
                    </div>
                  )}
                </div>
                <Link
                  to={activity?.path || start}
                  className="cssv-tap relative inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-emerald-900 px-2.5 text-[10px] font-bold text-white shadow-[0_8px_20px_rgba(4,78,52,0.18)]"
                >
                  {activity ? 'Resume' : <>Start<span className="sr-only"> CSS preparation</span></>} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          </AnimatedCollapse>
        </section>

        <HomeAccount />
        <NearViewport enabled={Boolean(user)}><ExamIntelligenceHomeCard /></NearViewport>

        {hasPlanner && (
          <section className="cssv-reveal mt-3" style={{ '--cssv-delay': '35ms' } as CSSProperties} aria-labelledby="planner-home-card">
            <Link to="/study-planner" className="cssv-glass-panel cssv-tap flex min-h-[68px] items-center gap-3 rounded-xl border p-3">
              <span className="cssv-glass-icon grid h-10 w-10 shrink-0 place-items-center rounded-xl text-emerald-800"><CalendarCheck2 className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-emerald-700">My study planner</span>
                <span id="planner-home-card" className="mt-0.5 block text-[13px] font-bold text-slate-900">{completedCount} of {todayTasks.length} tasks completed today</span>
                <span className="mt-0.5 block truncate text-[9px] text-slate-500">Open today’s syllabus-based plan</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-emerald-700" />
            </Link>
          </section>
        )}

        <LuckyDrawDiscovery />


        <HomeStudySamples/>
        <TutorialVideoCard className="mt-4" inlinePlayer={<Suspense fallback={null}><TutorialAnnouncement inline /></Suspense>} />

        </div>
        <HomeResourceRail challenge={challenge} shelf={shelf}/>
      </div>
      {showDailyCelebration && (
        <Suspense fallback={null}>
          <MilestoneCelebration
            open
            title="Today’s preparation is complete"
            description="You finished every task in today’s study plan. Keep the rhythm going tomorrow."
            onClose={() => setShowDailyCelebration(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
