import {lazy,Suspense,useEffect,useState} from 'react'
import {Link,Outlet} from 'react-router'
import {ArrowLeft} from 'lucide-react'
import MainContent from './MainContent'
import {ProfileGate} from './ProfileGate'
import {useAccount} from '@/lib/accountContext'
import {STORAGE_FAILED_EVENT} from '@/lib/progressEvents'
import RouteSeo from './RouteSeo'
import InteriorLayout from '@/features/redesign/InteriorLayout'
import PublicShell from '@/features/redesign/PublicShell'
import {useRouteNavigation} from '@/features/redesign/useRouteNavigation'
import {StudyRail} from '@/features/daily-study/Flow'
const StudentWorkspace=lazy(()=>import('@/features/workspace/StudentWorkspace'))
const StudyActivityTracker=lazy(()=>import('./StudyActivityTracker'))
function PrintBranding() {
  return (
    <div className="print-branding" aria-hidden="true">
      <div className="print-brand-header">
        <img src="/images/logo.webp?v=20260909" alt="" width="480" height="157" decoding="async" />
        <div><strong>Official study resource</strong><span>Study · Practice · Progress</span></div>
      </div>
      <img className="print-brand-watermark" src="/images/logo.webp?v=20260909" alt="" width="480" height="157" decoding="async" />
      <div className="print-brand-footer">CSS Vista · Official study resource</div>
    </div>
  )
}


function StorageFailureNotice(){const [failed,setFailed]=useState(false);useEffect(()=>{const fail=()=>setFailed(true);window.addEventListener(STORAGE_FAILED_EVENT,fail);return()=>window.removeEventListener(STORAGE_FAILED_EVENT,fail)},[]);return failed?<p role="alert" className="vista-storage-error">Progress could not be saved on this device. Allow browser storage or free up space, then try again.</p>:null}
export default function Layout(){
 const {location,goBack,routeTransition,renderRestoreMinHeight}=useRouteNavigation(),{user,loading}=useAccount()
 const account=location.pathname.startsWith('/account/'),admin=location.pathname.startsWith('/sadiaali')
 const page=<div className={'cssv-route-stage route-transition-'+routeTransition} style={renderRestoreMinHeight?{minHeight:renderRestoreMinHeight}:undefined}><Outlet/></div>
 const shared=<><RouteSeo/><PrintBranding/><StorageFailureNotice/><Suspense fallback={null}><StudyActivityTracker/></Suspense></>
 if(location.pathname==='/100-million-trees')return <>{shared}{page}</>
 if(account)return <>{shared}<ProfileGate><Suspense fallback={<div role="status" className="vista-empty">Opening your study space…</div>}><StudentWorkspace key={user?.id}>{page}</StudentWorkspace></Suspense></ProfileGate></>
 if(location.pathname==='/account')return <div className="vista-auth-shell">{shared}<header className="vista-auth-header"><Link to="/" aria-label="CSS Vista home"><img src="/images/logo.webp" width="180" height="59" alt="CSS Vista"/></Link><Link to="/" className="vista-text-link"><ArrowLeft size={16}/>Back to learning</Link></header>{loading?<p role="status" className="vista-empty">Checking your account…</p>:page}</div>
 if(admin)return <div className="vista-admin">{shared}<header className="vista-admin-header"><Link to="/" aria-label="CSS Vista home"><img src="/images/logo.webp" width="150" height="49" alt="CSS Vista"/></Link><span>Administration</span><Link to="/account/dashboard">Learner workspace ↗</Link></header><MainContent>{page}</MainContent></div>
 if(location.pathname==='/')return <>{shared}<PublicShell><StudyRail/>{page}</PublicShell></>
 return <>{shared}<PublicShell><InteriorLayout goBack={goBack} signedIn={Boolean(user)}><StudyRail/>{page}</InteriorLayout></PublicShell></>
}
