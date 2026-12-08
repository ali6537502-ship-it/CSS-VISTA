import type { ReactNode } from 'react'
import { useAccount } from '@/lib/accountContext'
import { WorkspacePreviewContext } from './context'

/** The redesigned presentation is shared by every learner. This context is
 * presentation only; ProfileGate and native APIs still enforce access/ownership.
 * Keeping its shape lets existing tools use the same account layouts without
 * migrating or rewriting any learner records. */
export default function WorkspacePreviewProvider({ children }: { children: ReactNode }) {
  const { loading }=useAccount()
  return <WorkspacePreviewContext.Provider value={{enabled:true,pending:loading,entryEnabled:true,entryPending:loading}}>{children}</WorkspacePreviewContext.Provider>
}
