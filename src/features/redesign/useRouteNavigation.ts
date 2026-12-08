import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useLocation,useNavigate,useNavigationType} from 'react-router'
import {requestPageBack} from '@/lib/backNavigation'
import {getRouteScrollPosition,parseRouteScrollState,resolveScrollIntent,updateRouteScrollState,type RouteScrollEntry} from '@/lib/navigationState'
// Existing back/forward, anchor and asynchronous scroll restoration behavior.
const ROUTE_SCROLL_STORAGE_KEY = 'cssvista:navigation-scroll:v1'
let routeScrollPositions: RouteScrollEntry[] = []
let routeScrollHydrated = false
let lastRouteKey: string | null = null
let lastRoutePathname: string | null = null
let animatedRouteKey: string | null = null
let animatedRouteDirection: 'forward' | 'back' | 'none' = 'none'

function hydrateRouteScrollPositions() {
  if (routeScrollHydrated) return
  routeScrollHydrated = true
  try {
    routeScrollPositions = parseRouteScrollState(window.sessionStorage.getItem(ROUTE_SCROLL_STORAGE_KEY))
  } catch {
    routeScrollPositions = []
  }
}

function persistRouteScrollPositions() {
  try {
    window.sessionStorage.setItem(ROUTE_SCROLL_STORAGE_KEY, JSON.stringify(routeScrollPositions))
  } catch {
    // Private browsing and strict storage policies must not affect navigation.
  }
}

function historyScrollKey(historyIndex: number | null) {
  return historyIndex === null ? null : `history:${historyIndex}`
}

function saveRouteScroll(locationKey: string, position: number, historyIndex: number | null = null) {
  hydrateRouteScrollPositions()
  routeScrollPositions = updateRouteScrollState(routeScrollPositions, locationKey, position)
  const indexedKey = historyScrollKey(historyIndex)
  if (indexedKey) routeScrollPositions = updateRouteScrollState(routeScrollPositions, indexedKey, position)
}

function resolveRouteDirection(locationKey: string, pathname: string, navigationType: 'POP' | 'PUSH' | 'REPLACE') {
  if (animatedRouteKey === locationKey) return animatedRouteDirection
  animatedRouteKey = locationKey
  animatedRouteDirection = lastRouteKey === null || lastRouteKey === locationKey || lastRoutePathname === pathname
    ? 'none'
    : navigationType === 'PUSH'
        ? 'forward'
        : 'none'
  return animatedRouteDirection
}

function fallbackRoute(pathname: string) {
  if (/^\/vistagram\/[^/]+\/?$/.test(pathname)) return '/vistagram'
  if (/^\/subjects\/compulsory\/[^/]+\/?$/.test(pathname)) return '/subjects/compulsory'
  if (/^\/past-papers\/view\/[^/]+\/?$/.test(pathname)) return '/past-papers'
  if (pathname === '/css-past-paper-analysis') return '/past-papers'
  if (/^\/gk\/(?:cat\/[^/]+|quiz)\/?$/.test(pathname)) return '/gk'
  if (['/fpsc-syllabus', '/study-planner', '/answer-timer', '/checklists', '/dashboard', '/exam-intelligence'].includes(pathname)) return '/study-tools'
  return '/'
}

export function useRouteNavigation(){
  const location = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const currentRoute = `${location.pathname}${location.search}${location.hash}`
  const currentHistoryIndex = typeof window.history.state?.idx === 'number' ? window.history.state.idx : null
  const initialHistoryIndexRef = useRef(currentHistoryIndex)
  const [releasedRestoreKey, setReleasedRestoreKey] = useState<string | null>(null)
  const restoringRef = useRef<string | null>(null)
  const previousPathnameRef = useRef(location.pathname)
  const previousHashRef = useRef(location.hash)
  const focusPathnameRef = useRef(location.pathname)
  const activeRouteKeyRef = useRef(location.key)
  hydrateRouteScrollPositions()
  const indexedScrollKey = historyScrollKey(currentHistoryIndex)
  const renderSavedPosition = getRouteScrollPosition(routeScrollPositions, location.key)
    ?? (indexedScrollKey ? getRouteScrollPosition(routeScrollPositions, indexedScrollKey) : undefined)
  const renderRestoreMinHeight = navigationType === 'POP'
    && renderSavedPosition !== undefined
    && renderSavedPosition > 0
    && releasedRestoreKey !== location.key
      ? Math.ceil(renderSavedPosition + window.innerHeight)
      : undefined
  const routeDirection = resolveRouteDirection(location.key, location.pathname, navigationType)
  // Full-screen readers must remain viewport-fixed. A transformed ancestor
  // becomes the containing block for position: fixed, so skip the route
  // transition transform on individual Book Summary reader routes.
  const routeTransition = location.pathname.startsWith('/book-summaries/')
    ? 'none'
    : routeDirection

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = previous }
  }, [])
  useLayoutEffect(() => {
    const routeKey = location.key
    let frame = 0
    const isCurrentHistoryEntry = () => {
      const browserIndex = typeof window.history.state?.idx === 'number' ? window.history.state.idx : null
      return activeRouteKeyRef.current === routeKey && browserIndex === currentHistoryIndex
    }
    const capture = () => {
      if (!isCurrentHistoryEntry() || restoringRef.current === routeKey) return
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => saveRouteScroll(routeKey, window.scrollY, currentHistoryIndex))
    }
    const captureImmediately = () => {
      if (!isCurrentHistoryEntry() || restoringRef.current === routeKey) return
      window.cancelAnimationFrame(frame)
      saveRouteScroll(routeKey, window.scrollY, currentHistoryIndex)
    }
    const captureAndPersist = () => {
      captureImmediately()
      persistRouteScrollPositions()
    }
    if (navigationType !== 'POP') captureImmediately()
    window.addEventListener('scroll', capture, { passive: true })
    window.addEventListener('pagehide', captureAndPersist)
    document.addEventListener('pointerdown', captureImmediately, true)
    document.addEventListener('keydown', captureImmediately, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', capture)
      window.removeEventListener('pagehide', captureAndPersist)
      document.removeEventListener('pointerdown', captureImmediately, true)
      document.removeEventListener('keydown', captureImmediately, true)
    }
  }, [currentHistoryIndex, location.key, navigationType])
  useLayoutEffect(() => {
    activeRouteKeyRef.current = location.key
    lastRouteKey = location.key
    lastRoutePathname = location.pathname
  }, [currentHistoryIndex, location.key, location.pathname])
  useLayoutEffect(() => {
    hydrateRouteScrollPositions()
    const indexedKey = historyScrollKey(currentHistoryIndex)
    const savedPosition = getRouteScrollPosition(routeScrollPositions, location.key)
      ?? (indexedKey ? getRouteScrollPosition(routeScrollPositions, indexedKey) : undefined)
    const intent = resolveScrollIntent({
      navigationType,
      previousPathname: previousPathnameRef.current,
      pathname: location.pathname,
      previousHash: previousHashRef.current,
      hash: location.hash,
      hasSavedPosition: savedPosition !== undefined,
    })
    previousPathnameRef.current = location.pathname
    previousHashRef.current = location.hash

    if (intent === 'preserve') {
      saveRouteScroll(location.key, window.scrollY)
      return
    }

    const target = intent === 'restore' ? savedPosition ?? window.scrollY : 0
    let frame = 0
    let cancelled = false
    const startedAt = performance.now()
    const routeStage = document.querySelector<HTMLElement>('.cssv-route-stage')
    const stageTop = routeStage ? routeStage.getBoundingClientRect().top + window.scrollY : 0
    const requiredStageHeight = Math.max(0, Math.ceil(target + window.innerHeight - stageTop))
    let reservedRestoreHeight = intent === 'restore' && target > 0 && Boolean(routeStage)
    restoringRef.current = location.key
    if (reservedRestoreHeight && routeStage) {
      const renderedMinHeight = Number.parseFloat(routeStage.style.minHeight) || 0
      routeStage.style.minHeight = `${Math.max(requiredStageHeight, renderedMinHeight)}px`
      window.scrollTo({ top: target, left: 0, behavior: 'auto' })
    }
    const releaseRestoreHeight = () => {
      if (!reservedRestoreHeight) return
      reservedRestoreHeight = false
      if (routeStage) routeStage.style.minHeight = ''
      setReleasedRestoreKey(location.key)
    }
    const finishRestore = () => {
      releaseRestoreHeight()
      if (restoringRef.current === location.key) restoringRef.current = null
    }
    let interactionReleaseFrame = 0
    let waitingForInteractionEnd = false
    const interactionEvents = ['pointerup', 'pointercancel', 'touchend', 'touchcancel'] as const
    const removeInteractionListeners = () => {
      for (const type of interactionEvents) window.removeEventListener(type, releaseAfterInteraction)
    }
    const releaseAfterInteraction = () => {
      removeInteractionListeners()
      interactionReleaseFrame = window.requestAnimationFrame(() => {
        waitingForInteractionEnd = false
        finishRestore()
      })
    }
    const cancelRestore = (event: Event) => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      // Removing reserved height can clamp scroll and move the pressed control.
      // Keep it until the pointer/touch release and its click have completed.
      if (waitingForInteractionEnd) return
      if (reservedRestoreHeight && (event.type === 'pointerdown' || event.type === 'touchstart')) {
        waitingForInteractionEnd = true
        for (const type of interactionEvents) window.addEventListener(type, releaseAfterInteraction)
        return
      }
      finishRestore()
    }

    window.addEventListener('wheel', cancelRestore, { passive: true })
    window.addEventListener('touchstart', cancelRestore, { passive: true })
    window.addEventListener('pointerdown', cancelRestore, { passive: true })
    window.addEventListener('keydown', cancelRestore)

    const restore = () => {
      if (cancelled) return
      if (intent === 'hash' && location.hash) {
        const rawId = location.hash.slice(1)
        let id = rawId
        try { id = decodeURIComponent(rawId) } catch { /* Keep the original hash when malformed. */ }
        const anchor = document.getElementById(id) ?? document.querySelector<HTMLElement>(`[name="${CSS.escape(id)}"]`)
        if (anchor) {
          anchor.scrollIntoView({ block: 'start', behavior: 'auto' })
          finishRestore()
          return
        }
      }
      if (reservedRestoreHeight) {
        const naturalHeight = routeStage?.firstElementChild instanceof HTMLElement
          ? routeStage.firstElementChild.scrollHeight
          : 0
        if (naturalHeight >= requiredStageHeight - 1) {
          releaseRestoreHeight()
          window.scrollTo({ top: target, left: 0, behavior: 'auto' })
          finishRestore()
          return
        }
        window.scrollTo({ top: target, left: 0, behavior: 'auto' })
        if (performance.now() - startedAt < 4000) {
          frame = window.requestAnimationFrame(restore)
        } else {
          finishRestore()
        }
        return
      }
      const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      const reachableTarget = Math.min(target, maximum)
      if (Math.abs(window.scrollY - reachableTarget) > 1) {
        window.scrollTo({ top: reachableTarget, left: 0, behavior: 'auto' })
      }
      const fullyRestored = maximum >= target - 1 && Math.abs(window.scrollY - target) <= 1
      const timeLimit = intent === 'restore' ? 1400 : 360
      if (!fullyRestored && performance.now() - startedAt < timeLimit) {
        frame = window.requestAnimationFrame(restore)
      } else {
        finishRestore()
      }
    }
    restore()

    return () => {
      window.cancelAnimationFrame(frame)
      window.cancelAnimationFrame(interactionReleaseFrame)
      removeInteractionListeners()
      window.removeEventListener('wheel', cancelRestore)
      window.removeEventListener('touchstart', cancelRestore)
      window.removeEventListener('pointerdown', cancelRestore)
      window.removeEventListener('keydown', cancelRestore)
      finishRestore()
    }
  }, [currentHistoryIndex, currentRoute, location.hash, location.key, location.pathname, navigationType])
  useEffect(() => {
    const previousPathname = focusPathnameRef.current
    focusPathnameRef.current = location.pathname
    if (navigationType === 'POP' || previousPathname === location.pathname || location.hash) return
    const frame = window.requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('.cssv-route-stage h1')
      if (!heading) return
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.hash, location.pathname, navigationType])
  const goBack = () => {
    if (requestPageBack()) return
    saveRouteScroll(location.key, window.scrollY, currentHistoryIndex)
    persistRouteScrollPositions()
    const historyIndex = typeof window.history.state?.idx === 'number' ? window.history.state.idx : null
    const initialHistoryIndex = initialHistoryIndexRef.current
    if (historyIndex !== null && initialHistoryIndex !== null && historyIndex > initialHistoryIndex) {
      navigate(-1)
      return
    }
    navigate(fallbackRoute(location.pathname), { replace: true })
  }


return {location,goBack,routeTransition,renderRestoreMinHeight}
}
