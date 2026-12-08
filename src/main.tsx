import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import './features/redesign/vista.css'
import './features/redesign/expressive.css'
import './features/redesign/atlas.css'
import './features/redesign/interiors.css'
import './features/redesign/workspaceInteriors.css'
import App from './App.tsx'
import { AccountProvider } from './components/AccountProvider.tsx'
import { SiteContentProvider } from './components/SiteContentProvider.tsx'
import { installChunkRecovery } from './lib/chunkRecovery.ts'
import { useAccount } from './lib/accountContext.ts'
import WorkspacePreviewProvider from './features/workspace-preview/WorkspacePreviewProvider.tsx'

installChunkRecovery()

// Direct account visits can fetch presentation code during the session check.
// ProfileGate still controls rendering and the native API owns private data.
if (window.location.pathname.startsWith('/account/')) {
  void import('./features/workspace/StudentWorkspace').catch(() => {})
  if (window.location.pathname === '/account/dashboard') {
    void import('./pages/AccountHome').catch(() => {})
  }
}

// A direct topic link can load its reader while the shared shell starts.
if (/^\/study-material\/optional\/[a-z0-9-]+\/[a-z0-9-]+\/?$/.test(window.location.pathname)) {
  void import('./pages/OptionalTopicNotes').catch(() => {})
}

const TaskReminderOverlay = lazy(() => import('./components/TaskReminderOverlay.tsx'))

function SignedInTaskReminderOverlay() {
  const { user } = useAccount()
  if (!user) return null
  return <Suspense fallback={null}><TaskReminderOverlay /></Suspense>
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AccountProvider>
        <WorkspacePreviewProvider><SiteContentProvider>
          <App />
          <SignedInTaskReminderOverlay />
        </SiteContentProvider></WorkspacePreviewProvider>
      </AccountProvider>
    </BrowserRouter>
  </StrictMode>,
)
