import { useEffect, useMemo, useRef, useState } from 'react'

import { PRODUCTS } from '../data/products'

type Entry = { label: string; hint: string; href: string; group: string }

const PAGES: Entry[] = [
  { label: 'Architecture', hint: 'Blueprint', href: '#architecture', group: 'SECTIONS' },
  { label: 'Software', hint: 'Release index', href: '#software', group: 'SECTIONS' },
  { label: 'Manifesto', hint: 'Why local-first', href: '#manifesto', group: 'SECTIONS' },
  { label: 'History', hint: 'Archive drawer', href: '#history', group: 'SECTIONS' },
  { label: 'What If', hint: 'Failure simulator', href: '#what-if', group: 'SECTIONS' },
  { label: 'Stack Audit', hint: 'Sovereignty score', href: '#audit', group: 'SECTIONS' },
  { label: 'Arcade', hint: 'Packet Snake', href: '#arcade', group: 'SECTIONS' },
  { label: 'All apps', hint: 'Directory', href: '#/apps', group: 'PAGES' },
  { label: 'Compare', hint: 'Cloud vs local', href: '#/compare', group: 'PAGES' },
  { label: 'Field notes', hint: 'Changelog and writing', href: '#/notes', group: 'PAGES' },
  { label: 'Release status', hint: 'Build dashboard', href: '#/status', group: 'PAGES' },
  { label: 'Security & threat model', hint: 'What the network sees', href: '#/security', group: 'PAGES' },
  { label: 'Accessibility', hint: 'Statement and shortcuts', href: '#/accessibility', group: 'PAGES' },
  { label: 'Roadmap', hint: 'Vote locally', href: '#/roadmap', group: 'PAGES' },
]

const ENTRIES: Entry[] = [
  ...PAGES,
  ...PRODUCTS.map(product => ({ label: product.name, hint: product.kind, href: `#/apps/${product.id}`, group: 'APPS' })),
]

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(value => !value)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('open-command-palette', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('open-command-palette', onOpen)
    }
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      window.setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return ENTRIES
    return ENTRIES.filter(entry => `${entry.label} ${entry.hint} ${entry.group}`.toLowerCase().includes(needle))
  }, [query])

  const go = (entry?: Entry) => {
    if (!entry) return
    setOpen(false)
    window.location.hash = entry.href.replace(/^#/, '')
  }

  if (!open) return null

  return (
    <div className="bp-palette" role="dialog" aria-modal="true" aria-label="Search the site">
      <button type="button" className="bp-palette__backdrop" aria-label="Close search" onClick={() => setOpen(false)} />
      <div className="bp-palette__panel">
        <div className="bp-palette__input-row">
          <span aria-hidden="true">⌘K</span>
          <input
            ref={inputRef}
            value={query}
            onChange={event => { setQuery(event.target.value); setActive(0) }}
            onKeyDown={event => {
              if (event.key === 'ArrowDown') { event.preventDefault(); setActive(i => Math.min(i + 1, results.length - 1)) }
              if (event.key === 'ArrowUp') { event.preventDefault(); setActive(i => Math.max(i - 1, 0)) }
              if (event.key === 'Enter') { event.preventDefault(); go(results[active]) }
            }}
            placeholder="Search apps, sections, pages…"
            aria-label="Search"
          />
          <button type="button" className="bp-palette__close" onClick={() => setOpen(false)} aria-label="Close">✕</button>
        </div>
        <div className="bp-palette__results" role="listbox" aria-label="Results">
          {results.length === 0 && <p className="bp-palette__empty">No matches. Try “audit”, “status”, or an app name.</p>}
          {results.map((entry, index) => (
            <button
              key={`${entry.group}-${entry.label}-${entry.href}`}
              type="button"
              role="option"
              aria-selected={index === active}
              className={`bp-palette__item ${index === active ? 'bp-palette__item--active' : ''}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => go(entry)}
            >
              <span className="bp-palette__group">{entry.group}</span>
              <span className="bp-palette__label">{entry.label}</span>
              <span className="bp-palette__hint">{entry.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
