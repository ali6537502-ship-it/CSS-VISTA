import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, Bookmark, Search, Trash2 } from 'lucide-react'
import { AccountPage } from './shared'
import { savedLearning } from '@/features/learning-journey/model'
import { setRevision, useJourney } from '@/features/learning-journey/useJourney'
import RevisionRecall from '@/features/redesign/RevisionRecall'

const notebooks=[
  {to:'/account/factbook',title:'Daily factbook',detail:'Revise facts and return to their original sources.'},
  {to:'/account/current-affairs/archive',title:'Briefing archive',detail:'Reopen an earlier published edition.'},
  {to:'/answer-writing',title:'Writing notebook',detail:'Your saved drafts, outlines and answers.'},
  {to:'/gk/quiz?mode=saved',title:'Saved MCQs',detail:'Revisit questions in your existing question notebook.'},
  {to:'/grammar-course?view=saved',title:'Grammar bookmarks & notes',detail:'Keep using your saved course concepts and reflections.'},
  {to:'/account/saved',title:'Saved Current Affairs',detail:'Return to developments saved from the reading desk.'},
  {to:'/mistakes',title:'Mistake notebook',detail:'Retry questions and inspect their explanations.'},
  {to:'/account/notes',title:'My notes',detail:'Your private pages, folders and writing.'},
  {to:'/resources',title:'Research bookmarks',detail:'Open your saved research sources.'},
]
export default function Revision(){
  const {journey,owner,syncStatus}=useJourney(),[query,setQuery]=useState(''),[message,setMessage]=useState(''),[error,setError]=useState(false)
  const saved=savedLearning(journey), shown=saved.filter(item=>(item.title+' '+item.subject).toLowerCase().includes(query.trim().toLowerCase()))
  function remove(item:typeof saved[number]){if(!owner)return;const ok=setRevision(owner,item,false);setError(!ok);setMessage(ok?`${item.title} removed from revision.`:'This item could not be removed. Check browser storage and retry.')}
  return <AccountPage title="Revision" intro="Bring the ideas worth remembering back into focus."><div className="vista-revision-head"><span className="vista-eyebrow">{saved.length} saved learning {saved.length===1?'item':'items'}</span><label className="vista-filter"><Search size={17}/><span className="sr-only">Search saved learning</span><input type="search" placeholder="Find a saved topic" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>{message&&<p className={error?'vista-error':'vista-save-status'} role={error?'alert':'status'}>{message}</p>}{saved.length?<div className="vista-revision-list">{shown.map(item=><article key={item.path}><div className="vista-item-symbol"><Bookmark size={19}/></div><Link to={item.path}><small>{item.subject}</small><h2>{item.title}</h2><span>Open learning material <ArrowUpRight size={14}/></span></Link><button className="vista-icon-button" onClick={()=>remove(item)} aria-label={'Remove '+item.title+' from revision'}><Trash2 size={18}/></button></article>)}{!shown.length&&<div className="vista-empty"><h2>No matching saved material</h2><p>Try another topic or clear your search.</p><button className="vista-button vista-button-light" onClick={()=>setQuery('')}>Clear search</button></div>}</div>:<section className="vista-empty"><Bookmark size={28}/><h2>Your revision list is empty</h2><p>Use “Save for revision” while reading a topic or lesson. Your saved material will be ready here when you return.</p><Link className="vista-button" to="/grammar-course?day=1&amp;section=orientation">Open the first grammar lesson <ArrowUpRight size={16}/></Link></section>}<p className="vista-muted vista-sync-status">{syncStatus==='syncing'?'Synchronizing your revision list…':syncStatus==='error'?'Saved on this device. Account synchronization needs attention.':'Changes are saved on this device and included in account synchronization.'} <Link to="/account/settings">Review sync status</Link></p><div className="vista-section-heading"><h2>Your existing notebooks</h2></div><p className="vista-muted">Earlier saved work stays in its original tool. Start from here to revisit it.</p><div className="vista-notebook-grid">{notebooks.map(item=><Link to={item.to} key={item.to}><h3>{item.title}<ArrowUpRight size={16}/></h3><p>{item.detail}</p></Link>)}</div><RevisionRecall/></AccountPage>
}
