import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Lock } from 'lucide-react'
import CurrentAffairsAdmin from '@/features/current-affairs/Admin'
import AdminPanel from './AdminPanel'
import AccountMailPanel from './AccountMailPanel'
import StudentManagementPanelV2 from './StudentManagementPanelV2'
import MptAdminPanel from './MptAdminPanel'
import AiUsagePanel from './AiUsagePanel'
import TopicsPanel from './TopicsPanel'
import LuckyDrawPanel from './LuckyDrawPanel'

export default function Admin() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [workspace, setWorkspace] = useState<'students' | 'website' | 'briefing' | 'mail' | 'mpt' | 'ai-usage' | 'topics' | 'lucky-draw'>('students')

  useEffect(() => {
    let active = true
    void fetch('/api/admin-auth/session.php', { credentials: 'include', headers: { Accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('Private admin sign-in required.')
        if (active) setReady(true)
      })
      .catch(() => {
        if (active) navigate('/sadiaali/login', { replace: true })
      })
    return () => { active = false }
  }, [navigate])

  if (!ready) {
    return (
      <div className="mx-auto max-w-sm px-4 py-20 text-center">
        <div className="rounded-xl border bg-white p-6">
          <Lock className="mx-auto h-8 w-8 animate-pulse text-pine" />
          <h1 className="mt-3 font-display text-xl font-bold text-pine">Checking private admin access</h1>
        </div>
      </div>
    )
  }

  const sections = [
    ['students','Students'],['website','Website content'],['briefing','Daily briefing'],
    ['topics','Subject learning'],['mail','Account emails'],['lucky-draw','Lucky draw'],
    ['mpt','MPT records'],['ai-usage','Usage records'],
  ] as const
  return <div className="owner-workspace">
    <nav className="vista-admin-tabs" aria-label="Administration sections">
      {sections.map(([id,label])=><button key={id} type="button" aria-current={workspace===id?'page':undefined} onClick={()=>setWorkspace(id)}>{label}</button>)}
    </nav>
    <section aria-label={sections.find(([id])=>id===workspace)?.[1]}>
      {workspace === 'students' ? <StudentManagementPanelV2 onOpenWebsiteTools={() => setWorkspace('website')} /> : workspace === 'topics' ? <TopicsPanel /> : workspace === 'briefing' ? <CurrentAffairsAdmin /> : workspace === 'mail' ? <AccountMailPanel /> : workspace === 'mpt' ? <MptAdminPanel /> : workspace === 'ai-usage' ? <AiUsagePanel /> : workspace === 'lucky-draw' ? <LuckyDrawPanel /> : <AdminPanel />}
    </section>
  </div>
}
