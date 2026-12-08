import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Bookmark, BookmarkCheck, ArrowUpRight } from 'lucide-react'
import { setRevision, useJourney, visitLearning } from './useJourney'

export default function LearningActions({title,subject,ready=true,path: suppliedPath}:{title:string;subject:string;ready?:boolean;path?:string}) {
  const location=useLocation(), path=suppliedPath || location.pathname+location.search+location.hash
  const {journey,owner}=useJourney(), saved=!!journey.revision[path]?.saved
  const [message,setMessage]=useState(''), [failed,setFailed]=useState(false)
  useEffect(()=>{
    setMessage('');setFailed(false)
    if(owner && ready) visitLearning(owner,{path,title,subject})
  },[owner,path,title,subject,ready])
  if(!ready) return null
  function toggle(){if(!owner)return;const ok=setRevision(owner,{path,title,subject},!saved);setFailed(!ok);setMessage(ok?saved?'Removed from revision.':'Saved for revision.':'Could not save on this device. Check storage access and try again.')}
  return <div className="vista-learning-actions no-print" aria-label="Learning actions">
    {owner?<button type="button" className="vista-button vista-button-light" aria-pressed={saved} onClick={toggle}>{saved?<BookmarkCheck size={17}/>:<Bookmark size={17}/>} {saved?'Saved for revision':'Save for revision'}</button>:<Link className="vista-button vista-button-light" to={'/account?returnTo='+encodeURIComponent(path)}><Bookmark size={17}/>Sign in to save for revision</Link>}
    {owner&&<Link to="/account/revision" className="vista-text-link">Open revision <ArrowUpRight size={15}/></Link>}
    {message&&<p className={failed?'vista-error':'vista-save-status'} role={failed?'alert':'status'}>{message}</p>}
  </div>
}
