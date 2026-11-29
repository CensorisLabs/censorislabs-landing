import { useEffect, useState } from 'react'
import './EasterEgg.css'

const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

const FACTS = [
  { year: 'c. 300 BCE', text: 'The Arthashastra — the treatise this app is named for — is a manual of statecraft that spends much of its length on weights, measures, prices and the ethics of a treasury. Its author is traditionally Kautilya, adviser to Chandragupta Maurya.' },
  { year: '2010', text: 'The ₹ symbol was designed by D. Udaya Kumar and adopted by India in 2010, combining the Devanagari "Ra" with two horizontal lines borrowed from the national flag.' },
  { year: '1540s', text: 'The rupee takes its name from rūpya, Sanskrit for "wrought silver" — a coin named after the metal before it was a currency of account.' },
]

const isTyping = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable
}

/** The Konami code opens a small card with a fact about the history of money
 *  and record-keeping. It is the only way in and it does nothing else. */
export function EasterEgg() {
  const [index, setIndex] = useState<number | null>(null)

  useEffect(() => {
    let progress = 0
    const onKeydown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) { progress = 0; return }
      if (event.key === 'Escape') { setIndex(null); return }
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key === SEQUENCE[progress]) {
        progress += 1
        if (progress === SEQUENCE.length) {
          progress = 0
          setIndex(current => current === null ? 0 : (current + 1) % FACTS.length)
        }
      } else {
        progress = key === SEQUENCE[0] ? 1 : 0
      }
    }
    window.addEventListener('keydown', onKeydown)
    return () => window.removeEventListener('keydown', onKeydown)
  }, [])

  if (index === null) return null
  const fact = FACTS[index]
  return <aside className="egg-card" role="status" aria-live="polite">
    <small>From the archive · {fact.year}</small>
    <p>{fact.text}</p>
    <footer>
      <button type="button" onClick={() => setIndex((index + 1) % FACTS.length)}>Another</button>
      <button type="button" onClick={() => setIndex(null)}>Close</button>
    </footer>
  </aside>
}
