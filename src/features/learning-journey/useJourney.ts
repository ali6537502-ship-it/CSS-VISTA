import { useEffect, useState } from 'react'
import { useAccount } from '@/lib/accountContext'
import { currentHostingerAccountUser } from '@/lib/hostingerApi'
import { preparationPhysicalKey, preparationWriteCurrent } from '@/lib/preparationStorage'
import { PROGRESS_CHANGED_EVENT, notifyProgressChanged, notifyStorageFailed } from '@/lib/progressEvents'
import { emptyJourney, JOURNEY_KEY, learningItem, normalizeJourney, type LearningItem, type LearningJourney } from './model'

export function readJourney(owner: string): LearningJourney {
  try { return normalizeJourney(JSON.parse(localStorage.getItem(preparationPhysicalKey(JOURNEY_KEY)) || 'null'),owner) } catch { return emptyJourney(owner) }
}
function writeJourney(owner: string, update: (state: LearningJourney)=>LearningJourney) {
  if (currentHostingerAccountUser() !== owner || !preparationWriteCurrent()) return false
  try {
    const next=update(readJourney(owner))
    localStorage.setItem(preparationPhysicalKey(JOURNEY_KEY),JSON.stringify(next))
    notifyProgressChanged(); return true
  } catch { notifyStorageFailed(); return false }
}
export function visitLearning(owner: string, item: Omit<LearningItem,'visitedAt'>) {
  const next=learningItem({...item,visitedAt:Date.now()})
  if(!next) return false
  return writeJourney(owner,state=>({...state,recent:[next,...state.recent.filter(v=>v.path!==next.path)].slice(0,40)}))
}
export function setRevision(owner: string, item: Omit<LearningItem,'visitedAt'>, saved: boolean) {
  const next=learningItem({...item,visitedAt:Date.now()})
  if(!next) return false
  return writeJourney(owner,state=>({...state,revision:{...state.revision,[next.path]:{...next,saved,changedAt:Date.now()}}}))
}
export function useJourney() {
  const {user,syncStatus}=useAccount()
  const [,refresh]=useState(0)
  useEffect(()=>{
    const changed=()=>refresh(v=>v+1)
    window.addEventListener(PROGRESS_CHANGED_EVENT,changed);window.addEventListener('storage',changed)
    return ()=>{window.removeEventListener(PROGRESS_CHANGED_EVENT,changed);window.removeEventListener('storage',changed)}
  },[])
  // Account and synchronization changes rerender this hook, including native
  // hydration, which does not always dispatch a progress-changed event.
  return {journey:user?readJourney(user.id):emptyJourney(''),owner:user?.id,syncStatus}
}
