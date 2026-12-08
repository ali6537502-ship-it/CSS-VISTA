import { Link } from 'react-router'
import RecallDeck from '@/features/current-affairs/RecallDeck'
import { latestRange, overviewSchema } from '@/features/current-affairs/model'
import { useBriefing } from '@/features/current-affairs/useBriefing'

/** Retains the original library's recall activity using published facts. */
export default function RevisionRecall() {
  const result = useBriefing('view=overview&date=' + latestRange, overviewSchema)
  const facts = (result.data?.facts ?? []).flatMap(story => story.facts.map(fact => ({ fact, story }))).slice(0, 10)
  return <section className="vista-recall" aria-labelledby="revision-recall-title">
    <div className="vista-section-heading"><h2 id="revision-recall-title">Current affairs flashcards</h2><Link to="/account/factbook">Open factbook ↗</Link></div>
    <p className="vista-muted">Recall a fact from the latest published briefing, reveal the answer, then read it in context.</p>
    {result.loading ? <p role="status" className="vista-muted">Loading revision facts…</p>
      : result.error ? <div className="vista-error"><p>Revision facts could not be loaded. Your saved learning items are still available above.</p><button className="vista-button vista-button-light" onClick={result.retry}>Retry revision facts</button></div>
      : facts.length ? <RecallDeck facts={facts}/>
      : <p className="vista-muted">No published facts are available yet. Your saved topics and existing notebooks are ready to use.</p>}
  </section>
}
