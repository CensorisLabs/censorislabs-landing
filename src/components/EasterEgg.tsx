import { useEffect, useState } from 'react'

const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

// One fact per page, chosen from the history of whatever the page is about.
const PAGE_FACTS: Array<{ match: (path: string) => boolean; fact: { year: string; text: string } }> = [
  {
    match: path => path.startsWith('/apps'),
    fact: { year: '1969', text: 'On 23 June 1969 IBM announced it would sell software separately from its machines. Software had existed before; the invoice for it had not.' },
  },
  {
    match: path => path.startsWith('/atlas'),
    fact: { year: '1507', text: 'A map printed in Saint-Dié by Martin Waldseemüller labelled the new continent "America" — a name that stuck because the mapmaker was persuasive, not because he was right about who got there first.' },
  },
  {
    match: path => path.startsWith('/about'),
    fact: { year: '1944', text: 'Until the 1940s a "computer" was a person, usually a woman in a lab coat, paid to do arithmetic. The machine inherited both the word and the job title.' },
  },
  {
    match: path => path.startsWith('/game'),
    fact: { year: '1974', text: 'Maze War ran on ARPANET machines in 1974 and is usually called the first networked first-person shooter. Its players were numbered by the terminals they sat at.' },
  },
  {
    match: path => path.startsWith('/reviews'),
    fact: { year: '1665', text: 'The first issue of the Journal des sçavans appeared in January 1665, inventing the notion that a new publication could be judged by a periodical that had read it first.' },
  },
  {
    match: path => path.startsWith('/request'),
    fact: { year: '1876', text: 'On 14 February 1876 Bell\'s patent for the telephone was filed hours before Elisha Gray\'s caveat describing a similar device — one of the most consequential afternoons in office administration.' },
  },
  {
    match: path => path.startsWith('/donate'),
    fact: { year: '1721', text: 'Bach sent a superscription-and-score package to the Margrave of Brandenburg in 1721 as a job application. They gathered dust for more than a century before becoming the Brandenburg Concertos.' },
  },
]

const DEFAULT_FACT = { year: '1971', text: 'Project Gutenberg began in 1971, when Michael Hart typed the US Declaration of Independence into a mainframe and decided the cheapest thing a computer could store was a book.' }

const isTyping = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable
}

/** The Konami code reveals one historical aside chosen by the current page.
 *  Nothing is advertised about it and it changes no other behaviour. */
export default function EasterEgg() {
  const [fact, setFact] = useState<{ year: string; text: string } | null>(null)

  useEffect(() => {
    let progress = 0
    const onKeydown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) { progress = 0; return }
      if (event.key === 'Escape') { setFact(null); return }
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key === SEQUENCE[progress]) {
        progress += 1
        if (progress === SEQUENCE.length) {
          progress = 0
          const path = window.location.pathname
          const chosen = PAGE_FACTS.find(entry => entry.match(path))
          setFact(chosen?.fact || DEFAULT_FACT)
        }
      } else {
        progress = key === SEQUENCE[0] ? 1 : 0
      }
    }
    window.addEventListener('keydown', onKeydown)
    return () => window.removeEventListener('keydown', onKeydown)
  }, [])

  if (!fact) return null
  return <aside role="status" aria-live="polite" style={{ position: 'fixed', right: 18, bottom: 18, zIndex: 9999, maxWidth: 'min(380px, calc(100vw - 36px))', padding: '16px 18px', borderRadius: 14, border: '1px solid rgba(140,120,80,.35)', background: '#fffdf6', color: '#2f3a33', boxShadow: '0 18px 48px rgba(20,30,24,.24)', font: '14px/1.6 "Iowan Old Style","Palatino Linotype",Georgia,serif' }}>
    <small style={{ display: 'block', font: '650 9.5px/1.4 ui-sans-serif,system-ui,sans-serif', letterSpacing: '.14em', textTransform: 'uppercase', color: '#8a7a55', marginBottom: 8 }}>From the archive · {fact.year}</small>
    <p style={{ margin: '0 0 12px' }}>{fact.text}</p>
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <button type="button" onClick={() => setFact(null)} style={{ font: '650 11px/1 ui-sans-serif,system-ui,sans-serif', letterSpacing: '.06em', textTransform: 'uppercase', padding: '8px 12px', borderRadius: 999, border: '1px solid rgba(140,120,80,.4)', background: 'transparent', color: 'inherit', cursor: 'pointer' }}>Close</button>
    </div>
  </aside>
}
