import { RESET_CHANGED_EVENT, RESET_PHASE_EVENT, RESET_FAILED_EVENT } from '@/features/preparation-reset/model'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { AccountContext, type AccountContextValue, type AccountUser, type ActionResult, type SyncStatus } from '@/lib/accountContext'
import { ACCOUNT_EXPIRED_EVENT, PROFILE_UPDATED_EVENT, csrfToken, hostingerRequest, loadAccountSession, logoutHostinger, setHostingerAccountUser } from '@/lib/hostingerApi'
import { applyProgressSnapshot, clearLocalStudentProgress, stashAccountProgress, restoredAccountProgress } from '@/lib/accountSync'
import { PROGRESS_CHANGED_EVENT } from '@/lib/progressEvents'
import { bindLegacyStudySessions } from '@/lib/localStudySession'

const ACCOUNT_CHANGE_KEY = 'cssvista:account-change'
const PROGRESS_OWNER_KEY = 'cssvista:progress-owner'
const SYNC_DELAY = 60_000
function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'The account service is temporarily unavailable. Please try again.' }
function validAccountUser(value: unknown): value is AccountUser {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<AccountUser>
  return typeof candidate.id === 'string' && candidate.id.length > 0
    && typeof candidate.email === 'string' && candidate.email.includes('@')
    && typeof candidate.display_name === 'string'
}
function stashProgress(id: string) {
  try { stashAccountProgress(id) } catch { /* The server retains previously synced progress. */ }
}
function moveProgress(nextId: string | null) {
  const oldId = localStorage.getItem(PROGRESS_OWNER_KEY)
  bindLegacyStudySessions(oldId)
  if (oldId && oldId !== nextId) { stashProgress(oldId); clearLocalStudentProgress(oldId) }
  if (nextId && nextId !== oldId) {
    const saved = localStorage.getItem(`cssvista:account-progress:${nextId}`)
    if (saved) { try { const restored = restoredAccountProgress(nextId, JSON.parse(saved)); if (restored) applyProgressSnapshot(restored, nextId) } catch { /* Ignore a malformed device cache. */ } }
  }
  if (nextId) localStorage.setItem(PROGRESS_OWNER_KEY, nextId)
  else localStorage.removeItem(PROGRESS_OWNER_KEY)
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<AccountUser | null>(null)
  const [passwordRecovery, setPasswordRecovery] = useState(new URLSearchParams(window.location.search).get('reset') === '1')
  const [applyingReset, setApplyingReset] = useState(false)
  const [resetRevision, setResetRevision] = useState(0)
  const [preparationResetNotice, setPreparationResetNotice] = useState('')
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const [syncError, setSyncError] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null)
  const userRef = useRef<AccountUser | null>(null)
  const sessionRequest = useRef<AbortController | null>(null)
  const authVersion = useRef(0)
  const authTransition = useRef(false)
  const hydrated = useRef(false)
  const syncInFlight = useRef<{ id: string; promise: Promise<ActionResult> } | null>(null)
  const applyUser = useCallback((next: AccountUser | null) => {
    if (userRef.current?.id !== next?.id || !next) {
      try { moveProgress(next?.id ?? null) } catch { /* Browsers may disable local storage. */ }
      setPreparationResetNotice(''); setApplyingReset(false)
      setSyncStatus('idle'); setSyncError(''); setLastSyncedAt(null)
    }
    userRef.current = next
    setHostingerAccountUser(next?.id ?? null)
    setUser(next)
  }, [])
  const refreshSession = useCallback(async () => {
    if (authTransition.current) return
    sessionRequest.current?.abort()
    const controller = new AbortController()
    sessionRequest.current = controller
    const version = ++authVersion.current
    try {
      const session = await loadAccountSession(controller.signal)
      if (version === authVersion.current) applyUser(session.authenticated ? session.user ?? null : null)
    } catch (error) {
      if (!controller.signal.aborted && version === authVersion.current) setSyncError(errorMessage(error))
    } finally { if (version === authVersion.current) setLoading(false) }
  }, [applyUser])
  useEffect(() => {
    const critical = /^\/(?:account|dashboard|factbook|admin|vistagram|gsa-tutor)(?:\/|$)/.test(location.pathname)
    if ((!hydrated.current || sessionRequest.current?.signal.aborted) && (critical || csrfToken())) { hydrated.current = true; void refreshSession() }
    else if (!hydrated.current) setLoading(false)
  }, [location.pathname, refreshSession])
  useEffect(() => {
    const expire = (event: Event) => { const expected = (event as CustomEvent<{ userId?: string }>).detail?.userId; if (expected && expected !== userRef.current?.id) return; ++authVersion.current; sessionRequest.current?.abort(); applyUser(null); setSyncError('Your session has ended. Please sign in again.') }
    const check = () => { if (hydrated.current) void refreshSession() }
    const visibility = () => { if (document.visibilityState === 'visible') check() }
    const storage = (event: StorageEvent) => { if (event.key === ACCOUNT_CHANGE_KEY) check() }
    window.addEventListener(ACCOUNT_EXPIRED_EVENT, expire)
    window.addEventListener('focus', check)
    window.addEventListener(PROFILE_UPDATED_EVENT, check)
    window.addEventListener('storage', storage)
    document.addEventListener('visibilitychange', visibility)
    return () => { sessionRequest.current?.abort(); window.removeEventListener(ACCOUNT_EXPIRED_EVENT, expire); window.removeEventListener('focus', check); window.removeEventListener(PROFILE_UPDATED_EVENT, check); window.removeEventListener('storage', storage); document.removeEventListener('visibilitychange', visibility) }
  }, [applyUser, refreshSession])
  const syncNow = useCallback(async (): Promise<ActionResult> => {
    const id = userRef.current?.id
    if (!id) return { error: 'Sign in to sync progress.' }
    if (!userRef.current?.profile_complete) return { error: 'Complete all 12 profile checks to unlock account sync.' }
    if (syncInFlight.current?.id === id) return syncInFlight.current.promise
    const run = async (): Promise<ActionResult> => {
      setSyncStatus('syncing'); setSyncError('')
      try {
        const { syncStudentProgressToHostinger } = await import('@/lib/hostingerSync')
        await syncStudentProgressToHostinger(id)
        if (userRef.current?.id === id) { setSyncStatus('synced'); setLastSyncedAt(new Date()) }
        return {}
      } catch (error) {
        const message = errorMessage(error)
        if (userRef.current?.id === id) { setSyncStatus('error'); setSyncError(message) }
        return { error: message }
      }
    }
    const promise = run()
    syncInFlight.current = { id, promise }
    try { return await promise } finally { if (syncInFlight.current?.promise === promise) syncInFlight.current = null }
  }, [])
  const userId = user?.profile_complete ? user.id : undefined
  useEffect(() => { if (userId) void syncNow() }, [userId, syncNow])
  useEffect(() => {
    if (!userId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => { if (syncInFlight.current?.id === userId) return; clearTimeout(timer); timer = setTimeout(() => void syncNow(), SYNC_DELAY) }
    const flush = () => { clearTimeout(timer); void syncNow() }
    const visibility = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener(PROGRESS_CHANGED_EVENT, schedule)
    window.addEventListener('online', flush)
    document.addEventListener('visibilitychange', visibility)
    return () => { clearTimeout(timer); window.removeEventListener(PROGRESS_CHANGED_EVENT, schedule); window.removeEventListener('online', flush); document.removeEventListener('visibilitychange', visibility) }
  }, [userId, syncNow])
  useEffect(() => {
    const applied = (event: Event) => {
      const detail = (event as CustomEvent<{ owner: string; full: boolean }>).detail
      if (detail?.owner !== userRef.current?.id) return
      setPreparationResetNotice('Preparation reset applied. Your login, profile and membership are retained.')
      if (detail.full) setResetRevision(value => value + 1)
    }
    const phase = (event: Event) => { const detail = (event as CustomEvent<{ owner: string; active: boolean }>).detail; if (detail?.owner === userRef.current?.id) setApplyingReset(detail.active) }
    const failed = (event: Event) => { const detail = (event as CustomEvent<{ owner: string; message: string }>).detail; if (detail?.owner === userRef.current?.id) { setSyncError(detail.message); setSyncStatus('error') } }
    window.addEventListener(RESET_FAILED_EVENT, failed)
    window.addEventListener(RESET_PHASE_EVENT, phase)
    window.addEventListener(RESET_CHANGED_EVENT, applied)
    return () => { window.removeEventListener(RESET_FAILED_EVENT, failed); window.removeEventListener(RESET_CHANGED_EVENT, applied); window.removeEventListener(RESET_PHASE_EVENT, phase) }
  }, [])
  useEffect(() => {
    const resetInAnotherTab = (event: StorageEvent) => {
      const id = userRef.current?.id
      if (!id || event.key !== `cssvista:sync-generation:v1:${id}` || !event.newValue) return
      const wasSyncing = syncInFlight.current?.id === id
      void syncNow().then(() => { if (wasSyncing && userRef.current?.id === id) void syncNow() })
    }
    window.addEventListener('storage', resetInAnotherTab)
    return () => window.removeEventListener('storage', resetInAnotherTab)
  }, [syncNow])
  const broadcast = () => { try { localStorage.setItem(ACCOUNT_CHANGE_KEY, String(Date.now())) } catch { /* Focus checks also refresh the session. */ } }
  const value = useMemo<AccountContextValue>(() => ({
    configured: true, loading, user, passwordRecovery, preparationResetNotice, dismissPreparationResetNotice: () => setPreparationResetNotice(''), syncStatus, syncBackend: user ? 'hostinger' : null, syncError, lastSyncedAt,
    async signIn(email, password) {
      authTransition.current = true
      sessionRequest.current?.abort(); const version = ++authVersion.current
      try {
        const response = await hostingerRequest<{ user: AccountUser }>('auth/login.php', { method: 'POST', body: JSON.stringify({ email, password }) })
        if (!validAccountUser(response.user)) return { error: 'The account service returned an invalid response. Please refresh and try again.' }
        if (version === authVersion.current) { applyUser(response.user); hydrated.current = true; setLoading(false); broadcast() }
        return {}
      } catch (error) { return { error: errorMessage(error) } }
      finally { authTransition.current = false }
    },
    async signUp(email, password, fullName) {
      authTransition.current = true
      sessionRequest.current?.abort(); const version = ++authVersion.current
      try {
        const response = await hostingerRequest<{ user: AccountUser }>('auth/register.php', { method: 'POST', body: JSON.stringify({ email, password, full_name: fullName.trim() }) })
        if (!validAccountUser(response.user)) return { error: 'Account creation could not be confirmed. Please refresh and try again.' }
        if (version === authVersion.current) { applyUser(response.user); hydrated.current = true; setLoading(false); broadcast() }
        return {}
      } catch (error) { return { error: errorMessage(error) } }
      finally { authTransition.current = false }
    },
    async requestPasswordReset(email) {
      try { await hostingerRequest('auth/forgot-password.php', { method: 'POST', body: JSON.stringify({ email }) }); return {} }
      catch (error) { return { error: errorMessage(error) } }
    },
    async resendVerification(email) {
      try { await hostingerRequest('auth/resend-verification.php', { method: 'POST', body: JSON.stringify({ email }) }); return {} }
      catch (error) { return { error: errorMessage(error) } }
    },
    async verifyEmail(token) {
      try { await hostingerRequest('auth/verify-email.php', { method: 'POST', body: JSON.stringify({ token }) }); return {} }
      catch (error) { return { error: errorMessage(error) } }
    },
    async updatePassword(password, currentPassword, resetToken, recovery) {
      try {
        await hostingerRequest(resetToken || recovery ? 'auth/reset-password.php' : 'auth/change-password.php', { method: 'POST', body: JSON.stringify(recovery ? { password, ...recovery } : resetToken ? { password, token: resetToken } : { password, current_password: currentPassword }) })
        setPasswordRecovery(false)
        if (resetToken || recovery) applyUser(null)
        broadcast()
        return {}
      } catch (error) { return { error: errorMessage(error) } }
    },
    clearPasswordRecovery() { setPasswordRecovery(false) },
    async signOut() {
      if (userRef.current) { stashProgress(userRef.current.id); await syncNow() }
      sessionRequest.current?.abort(); ++authVersion.current
      try { await logoutHostinger(); applyUser(null); setPasswordRecovery(false); broadcast(); return {} }
      catch { return { error: 'We could not securely finish signing out. Please check your connection and try again.' } }
    },
    syncNow,
    async resetProgress() {
      const id = userRef.current?.id
      try {
        if (id) { const { clearHostingerStudentProgress } = await import('@/lib/hostingerSync'); await clearHostingerStudentProgress(id) }
        if (id === userRef.current?.id) { clearLocalStudentProgress(); if (id) localStorage.removeItem(`cssvista:account-progress:${id}`); setSyncStatus(id ? 'synced' : 'idle') }
        return {}
      } catch (error) { return { error: errorMessage(error) } }
    },
  }), [applyUser, lastSyncedAt, loading, passwordRecovery, preparationResetNotice, syncError, syncNow, syncStatus, user])
  return <AccountContext.Provider value={value}><Fragment key={resetRevision}>{applyingReset ? <div role="status" className="p-8 text-center">Applying your preparation reset…</div> : children}</Fragment></AccountContext.Provider>
}
