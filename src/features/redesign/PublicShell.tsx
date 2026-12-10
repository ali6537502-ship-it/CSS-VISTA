import MainContent from '@/components/MainContent'
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { ArrowRight, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, ClipboardList, Compass, LibraryBig, Menu, Search, X } from 'lucide-react'
import { useAccount } from '@/lib/accountContext'
import { lazyWithRecovery } from '@/lib/chunkRecovery'
import { scheduleIdleWork } from '@/lib/idle'
import { publicNavigation } from './navigation'
import './publicNavigation.css'

import SiteSearch from './SiteSearch'

const VistaShortcut = lazyWithRecovery(() => import('@/components/VistaShortcut'))

function DeferredVistaShortcut() {
  const [ready, setReady] = useState(false)
  useEffect(() => scheduleIdleWork(() => setReady(true), { timeout: 1_200, fallbackDelay: 500 }), [])
  if (!ready) return null
  return <Suspense fallback={null}><VistaShortcut /></Suspense>
}

type Group = typeof publicNavigation[number]
const icons = { 'Subjects & courses': BookOpen, 'MCQs & writing': ClipboardList, 'Papers & books': LibraryBig, 'Exam guidance': Compass }

function NavigationGroup({ group, mobile, onNavigate }: {
  group: Group
  mobile?: boolean
  onNavigate?: () => void
}) {
  const details = useRef<HTMLDetailsElement>(null)
  const Icon = icons[group.title]
  function close() {
    if (details.current) details.current.open = false
    onNavigate?.()
  }
  return (
    <details ref={details} data-section={group.title} className={mobile ? 'vista-mobile-group' : 'vista-nav-group'}
      name={mobile ? 'mobile-resources' : 'desktop-resources'}
      onBlur={e => {
        if (!mobile && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
      }}>
      <summary onKeyDown={e => {
        if (e.key === 'ArrowDown' && details.current) {
          e.preventDefault()
          details.current.open = true
          details.current.querySelector('a')?.focus()
        }
      }}>
        {mobile && <Icon aria-hidden="true" size={19}/>}
        {group.title}<ChevronDown className="vista-disclosure-arrow" size={15} aria-hidden="true"/>
      </summary>
      <div className="vista-resource-panel">
        <NavLink className="vista-group-overview" to={group.to} onClick={close}>
          <span className="vista-overview-icon"><Icon size={21} aria-hidden="true"/></span>
          {group.overview}<ArrowRight size={16} aria-hidden="true"/>
        </NavLink>
        <ul>{group.links.map(([label, to]) => (
          <li key={to}><NavLink to={to} onClick={close}>{label}<ChevronRight size={13} aria-hidden="true"/></NavLink></li>
        ))}</ul>
      </div>
    </details>
  )
}

export default function PublicShell({ children }: { children: ReactNode }) {
  const { user } = useAccount()
  const location = useLocation()
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const menu = menuPath !== null
  const [search, setSearch] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const desktop = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const searchButton = useRef<HTMLButtonElement>(null)
  const searchTrigger = useRef<HTMLElement | null>(null)
  const openSearch = useCallback(() => {
    searchTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : searchButton.current
    setSearch(true)
  }, [])
  const closeSearch = useCallback(() => {
    setSearch(false)
    requestAnimationFrame(() => searchTrigger.current?.focus())
  }, [])

  useEffect(() => {
    setSearch(false)
    setMenuPath(openedOn => openedOn === window.location.pathname ? openedOn : null)
    desktop.current?.querySelector('details[open]')?.removeAttribute('open')
  }, [location.pathname])

  const navigationPath = menuPath ?? location.pathname
  const currentGroup = publicNavigation.find(group =>
    [group.to, ...group.links.map(([, to]) => to)].some(to => navigationPath === to || navigationPath.startsWith(to + '/'))
  ) ?? publicNavigation[0]
  useEffect(() => {
    const el = drawer.current
    if (!menu || !el) return
    const active = el.querySelector<HTMLDetailsElement>('details[data-section="' + currentGroup.title + '"]')
    if (active) active.open = true
    el.showModal()
    return () => el.close()
  }, [menu, currentGroup])

  useEffect(() => {
    const breakpoint = window.matchMedia('(max-width: 1080px)')
    const resetNavigation = () => {
      setMenuPath(null)
      desktop.current?.querySelector('details[open]')?.removeAttribute('open')
    }
    function handleKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) openSearch()
      }
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        const group = desktop.current?.querySelector<HTMLDetailsElement>('details[open]')
        if (group) {
          group.open = false
          group.querySelector('summary')?.focus()
        }
      }
    }
    function dismissOutside(e: PointerEvent) {
      const group = desktop.current?.querySelector('details[open]')
      if (group && !group.contains(e.target as Node)) group.removeAttribute('open')
    }
    breakpoint.addEventListener('change', resetNavigation)
    document.addEventListener('pointerdown', dismissOutside)
    window.addEventListener('keydown', handleKey)
    window.addEventListener('cssvista:open-search', openSearch)
    return () => {
      breakpoint.removeEventListener('change', resetNavigation)
      document.removeEventListener('pointerdown', dismissOutside)
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('cssvista:open-search', openSearch)
    }
  }, [openSearch])

  const accountPath = user ? '/account/dashboard' : '/account'


  return (
    <div className="vista-shell">
      <a className="vista-skip" href="#vista-content">Skip to content</a>
      <header className="vista-header"><div className="vista-header-inner">
        <Link to="/" className="vista-brand" aria-label="CSS Vista home"><img src="/images/logo.webp" width="480" height="157" alt="CSS Vista"/></Link>
        <nav ref={desktop} className="vista-desktop-nav" aria-label="Primary navigation">
          {publicNavigation.map(group => <NavigationGroup key={group.title} group={group}/>)}
        </nav>
        <div className="vista-header-actions">
          <button ref={searchButton} className="vista-icon-button" onClick={openSearch} aria-label="Search CSS Vista"><Search size={20}/></button>
          <Link to={accountPath} className="vista-button vista-account-link">{user ? 'My study home' : 'Free account'}<ArrowUpRight size={16}/></Link>
          <button ref={menuButton} className="vista-icon-button vista-menu-toggle" onClick={() => setMenuPath(window.location.pathname)}
            aria-label="Open navigation menu" aria-haspopup="dialog" aria-controls="vista-mobile-menu" aria-expanded={menu}><Menu size={22}/></button>
        </div>
      </div></header>
      <MainContent id="vista-content" tabIndex={-1} className="vista-main-content">{children}</MainContent>
      <dialog id="vista-mobile-menu" ref={drawer} onCancel={() => setMenuPath(null)}
        onClick={e => {
          if (e.target === e.currentTarget && e.clientX < e.currentTarget.getBoundingClientRect().left) setMenuPath(null)
        }}
        className="vista-mobile-drawer" aria-labelledby="vista-menu-title">
        <header><h2 id="vista-menu-title">Explore CSS Vista</h2>
          <button className="vista-icon-button" onClick={() => setMenuPath(null)} aria-label="Close navigation menu"><X/></button>
        </header>
        {menu && <nav aria-label="Mobile navigation">
          {publicNavigation.map(group => <NavigationGroup key={group.title} group={group} mobile onNavigate={() => setMenuPath(null)}/>)}
          <Link className="vista-drawer-account" to={accountPath} onClick={() => setMenuPath(null)}>My learning account<ArrowRight size={16}/></Link>
        </nav>}
        <p className="vista-muted">Free study resources. Paid mentor services are available.</p>
      </dialog>
      {search && <SiteSearch close={closeSearch}/>}
      {location.pathname.replace(/\/+$/, '') !== '/grammar-course' && <DeferredVistaShortcut/>}
    </div>
  )
}
