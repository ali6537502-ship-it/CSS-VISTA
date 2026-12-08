import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, Compass, Files, ListChecks, PanelsTopLeft, Search } from 'lucide-react'
import { SectionThemeContext, type SectionTheme } from './sectionTheme'
import { publicNavigation } from './navigation'

const information = {
  title: 'About CSS Vista', overview: 'About the platform', to: '/about',
  links: [['Contact the team', '/contact'], ['Editorial policy', '/editorial-policy'], ['Privacy policy', '/privacy-policy'], ['Terms and conditions', '/terms-and-conditions'], ['Copyright', '/copyright'], ['Legal information', '/legal']],
} as const
const groups = [...publicNavigation, information] as const
const symbols = [BookOpen, ListChecks, Files, Compass, PanelsTopLeft]
const themes: SectionTheme[] = ['course', 'practice', 'library', 'guidance', 'information']

function sectionIndex(path: string) {
  const exact = groups.findIndex(group => [group.to, ...group.links.map(([, to]) => to)].some(to => path === to || path.startsWith(to + '/')))
  if (exact >= 0) return exact
  const root = path.split('/')[1]
  if (/^(study-material|subjects|language-grammar|grammar-vocabulary|essay)$/.test(root)) return 0
  if (/^(mpt|answer-timer|mistakes|test-series|daily-challenge|answer-evaluation|games|psych-viva|one-liner-gk|dashboard)$/.test(root)) return 1
  if (/^(current-affairs|handwritten-notes|factbook|journal|opinions|css-past-paper-analysis|analysis)$/.test(root)) return 2
  if (/^(legal|privacy|cookie-policy|terms-and-conditions|disclaimer|copyright|about|contact|editorial-policy)$/.test(root)) return 4
  return 3
}

export default function InteriorLayout({ children, goBack, signedIn }: { children: ReactNode; goBack: () => void; signedIn: boolean }) {
  const { pathname } = useLocation()
  const jump = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (jump.current?.open && !jump.current.contains(event.target as Node)) jump.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  const index = sectionIndex(pathname)
  const group = groups[index]
  const Icon = symbols[index]
  const links = [[group.overview, group.to], ...group.links]
  const directory = <nav aria-label={group.title + ' destinations'}>{links.map(([label, to]) => {
    const current = pathname === to || pathname.startsWith(to + '/')
    return <Link key={to} to={to} aria-current={current ? pathname === to ? 'page' : 'location' : undefined}><span>{label}</span><ChevronRight size={14} aria-hidden="true"/></Link>
  })}</nav>

  return <SectionThemeContext.Provider value={themes[index]}><div className="interior" data-theme={themes[index]}>
    <aside className="interior-index">
      <div className="interior-sticky">
        <Link to="/" className="interior-home"><PanelsTopLeft size={16}/>Home</Link>
        <div className="interior-section"><Icon size={24}/><strong>{group.title}</strong></div>
        {directory}
        <button className="interior-search" onClick={() => window.dispatchEvent(new Event('cssvista:open-search'))}><Search size={16}/> Search all resources</button>
      </div>
    </aside>
    <div className="interior-body">
      <div className="interior-bar no-print">
        <button onClick={goBack} className="interior-back"><ArrowLeft size={16}/>Back</button>
        <span className="interior-section-name"><Icon size={15}/>{group.title}</span>
        <details ref={jump} key={pathname} className="interior-jump" onKeyDown={event => {
          if (event.key === 'Escape' && event.currentTarget.open) {
            event.currentTarget.open = false
            event.currentTarget.querySelector('summary')?.focus()
          }
        }} onBlur={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
        }}><summary><Icon size={15}/>{group.title}<ChevronDown size={14}/></summary>{directory}</details>
        {signedIn && <Link to="/account/dashboard" className="interior-account">My learning <ArrowUpRight size={14}/></Link>}
      </div>
      {children}
    </div>
  </div></SectionThemeContext.Provider>
}
