import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Search, X, ArrowUpRight } from 'lucide-react'
import type { SearchResult } from '@/lib/search'
export default function SiteSearch({close}:{close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null), [query,setQuery]=useState(''),[results,setResults]=useState<SearchResult[]>([]),[state,setState]=useState<'idle'|'loading'|'ready'|'error'>('idle')
  useEffect(()=>{
    const el = dialog.current
    el?.showModal()
    void import('@/lib/search').catch(() => {})
    return () => el?.close()
  },[])
  useEffect(()=>{
    if(query.trim().length<2){setState('idle');setResults([]);return}
    const request = new AbortController()
    setState('loading')
    setResults([])
    const timer = setTimeout(async () => {
      try {
        const { searchSite } = await import('@/lib/search')
        const items = await searchSite(query, 18, { signal: request.signal, onLocalResults: setResults })
        if (!request.signal.aborted) { setResults(items); setState('ready') }
      } catch {
        if (!request.signal.aborted) setState('error')
      }
    }, 70)
    return () => { request.abort(); clearTimeout(timer) }
  },[query])
  return (
    <dialog
      ref={dialog}
      className="vista-search-dialog"
      aria-labelledby="vista-search-title"
      onCancel={close}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onClick={event => { if (event.target === event.currentTarget) close() }}
    >
      <div className="vista-dialog-content">
        <header>
          <h2 id="vista-search-title">Search CSS Vista</h2>
          <button className="vista-icon-button" onClick={close} aria-label="Close search"><X/></button>
        </header>
        <label className="vista-search-field">
          <Search size={20}/>
          <span className="sr-only">Search lessons, subjects and tools</span>
          <input autoFocus type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Try political science, grammar, or past papers"/>
        </label>
        <div aria-live="polite" className="vista-search-feedback">
          {state === 'idle' && 'Type at least two characters to search lessons, subjects and tools.'}
          {state === 'loading' && 'Searching the library…'}
          {state === 'error' && 'Search could not load. Change your search to retry.'}
          {state === 'ready' && `${results.length} matching resources`}
        </div>
        <div className="vista-search-results">
          {results.map(item => (
            <Link to={item.link} key={item.id} onClick={close}>
              <span><small>{item.category}</small><strong>{item.title}</strong><p>{item.snippet}</p></span>
              <ArrowUpRight size={18}/>
            </Link>
          ))}
          {state === 'ready' && !results.length && (
            <p>No matching material. Try a shorter search, such as “grammar” or “past papers”.</p>
          )}
        </div>
      </div>
    </dialog>
  )
}
