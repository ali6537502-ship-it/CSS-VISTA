import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Check, RotateCcw } from 'lucide-react'
import { questions } from '@/data/quiz'

const samples = questions.filter(q => [28, 58, 71].includes(q.id))
const labels: Record<string,string> = { pakistan: 'Pakistan Affairs', abilities: 'Numerical reasoning', science: 'Everyday science' }

export default function HomeQuestion() {
  const [index, setIndex] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const item = samples[index]
  function answer(option: number) {
    if (choice !== null) return
    setChoice(option)
    if (option === item.answer) setScore(n => n + 1)
  }
  function advance() {
    if (index === samples.length - 1) setFinished(true)
    else { setIndex(i => i + 1); setChoice(null) }
  }
  function reset() { setIndex(0); setScore(0); setChoice(null); setFinished(false) }
  return <section className="desk-quiz" aria-labelledby="desk-quiz-title">
    <div className="desk-panel-head"><h2 id="desk-quiz-title">Try three exam questions</h2><span className="desk-quiz-count">{finished ? samples.length : index + 1} / {samples.length}</span></div>
    {finished ? <div className="desk-result" role="status"><strong>{score} of {samples.length} correct</strong><p>You’ve tried Pakistan Affairs, numerical reasoning and everyday science.</p>
      <Link className="desk-more" to="/css-mcqs">Open the CSS question banks <ArrowRight size={16}/></Link>
      <button type="button" onClick={reset}><RotateCcw size={14}/> Try again</button></div>
    : <><p className="desk-small-label">{labels[item.category]}</p>
      <h3>{item.question}</h3>
      <div role="group" aria-label="Sample answer choices" className="desk-answers">
        {item.options.map((text,i) => <button key={text} type="button" onClick={() => answer(i)} disabled={choice !== null}
          className={choice !== null && i === item.answer ? 'right' : i === choice ? 'wrong' : ''}>
          <span>{choice !== null && i === item.answer ? <Check size={15}/> : String.fromCharCode(65+i)}</span>{text}
        </button>)}
      </div>
      {choice !== null && <div className="desk-answer-feedback"><p role="status"><strong>{choice === item.answer ? 'Correct.' : 'Answer: ' + item.options[item.answer] + '.'}</strong> {item.explanation}</p>
        <button type="button" onClick={advance}>{index === samples.length - 1 ? 'See my score' : 'Next question'} <ArrowRight size={15}/></button></div>}
    </>}
  </section>
}
