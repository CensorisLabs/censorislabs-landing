import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'

import { COMPARISONS } from '../data/comparisons'
import { NOTES } from '../data/notes'
import { PRODUCTS } from '../data/products'
import { readRecents, rememberRecent, type RecentEntry as Entry } from '../lib/recents'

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
  { label: 'Install matrix', hint: 'Asset and device checks', href: '#/matrix', group: 'PAGES' },
  { label: 'Data playground', hint: 'Export and import JSON', href: '#/playground', group: 'PAGES' },
  { label: 'Security & threat model', hint: 'What the network sees', href: '#/security', group: 'PAGES' },
  { label: 'Accessibility', hint: 'Statement and shortcuts', href: '#/accessibility', group: 'PAGES' },
  { label: 'Roadmap', hint: 'Vote locally', href: '#/roadmap', group: 'PAGES' },
]

const ENTRIES: Entry[] = [
  ...PAGES,
  ...NOTES.map(note => ({ label: note.title, hint: note.date, href: `#/notes/${note.slug}`, group: 'NOTES' })),
  ...COMPARISONS.map(item => ({ label: item.title, hint: 'Cloud vs local', href: `#/compare/${item.slug}`, group: 'COMPARISONS' })),
  ...PRODUCTS.map(product => ({ label: product.name, hint: product.kind, href: `#/apps/${product.id}`, group: 'APPS' })),
]

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<Entry[]>(() => readRecents())
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const record = () => {
      const href = window.location.hash
      const entry = ENTRIES.find(item => item.href === href)
      if (entry) setRecent(rememberRecent(entry))
    }
    record()
    window.addEventListener('hashchange', record)
    return () => window.removeEventListener('hashchange', record)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(value => !value)
      }
      const target = event.target instanceof HTMLElement ? event.target : null
      const typing = !!target?.closest('input, textarea, select, [contenteditable="true"]')
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        setOpen(true)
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
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setQuery('')
      setActive(0)
      window.setTimeout(() => inputRef.current?.focus(), 20)
      return () => previousFocus.current?.focus()
    }
  }, [open])

  const trapFocus = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Tab') return
    const nodes = [...(panelRef.current?.querySelectorAll<HTMLElement>('input, button, [href]') ?? [])].filter(node => !node.hasAttribute('disabled'))
    if (!nodes.length) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) {
      const seen = new Set(recent.map(entry => entry.href))
      return [...recent, ...ENTRIES.filter(entry => !seen.has(entry.href))]
    }
    return ENTRIES.filter(entry => `${entry.label} ${entry.hint} ${entry.group}`.toLowerCase().includes(needle))
  }, [query, recent])

  const go = (entry?: Entry) => {
    if (!entry) return
    setOpen(false)
    window.location.hash = entry.href.replace(/^#/, '')
  }

  if (!open) return null

  return (
    <div className="bp-palette" role="dialog" aria-modal="true" aria-label="Search the site">
      <button type="button" className="bp-palette__backdrop" aria-label="Close search" onClick={() => setOpen(false)} />
      <div className="bp-palette__panel" ref={panelRef} onKeyDown={trapFocus}>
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
            placeholder="Search apps, sections, pages…  /"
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
