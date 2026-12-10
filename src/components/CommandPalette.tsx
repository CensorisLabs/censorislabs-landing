import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'

import { COMPARISONS } from '../data/comparisons'
import { NOTES } from '../data/notes'
import { PRODUCTS } from '../data/products'
import { useLanguage, type Lang } from '../i18n'
import { clearRecents, readRecents, rememberRecent, type RecentEntry as Entry } from '../lib/recents'
import { NAVIGATE_EVENT, navigateTo } from '../lib/router'

const PAGES: Entry[] = [
  { label: 'Architecture', hint: 'Blueprint', href: '#architecture', group: 'SECTIONS' },
  { label: 'Software', hint: 'Release index', href: '#software', group: 'SECTIONS' },
  { label: 'Manifesto', hint: 'Why local-first', href: '#manifesto', group: 'SECTIONS' },
  { label: 'History', hint: 'Archive drawer', href: '#history', group: 'SECTIONS' },
  { label: 'What If', hint: 'Failure simulator', href: '#what-if', group: 'SECTIONS' },
  { label: 'Stack Audit', hint: 'Sovereignty score', href: '#audit', group: 'SECTIONS' },
  { label: 'Arcade', hint: 'Packet Snake', href: '#arcade', group: 'SECTIONS' },
  { label: 'All apps', hint: 'Directory', href: '/apps', group: 'PAGES' },
  { label: 'Compare', hint: 'Cloud vs local', href: '/compare', group: 'PAGES' },
  { label: 'Field notes', hint: 'Changelog and writing', href: '/notes', group: 'PAGES' },
  { label: 'Release status', hint: 'Build dashboard', href: '/status', group: 'PAGES' },
  { label: 'Install matrix', hint: 'Asset and device checks', href: '/matrix', group: 'PAGES' },
  { label: 'Data playground', hint: 'Export and import JSON', href: '/playground', group: 'PAGES' },
  { label: 'Your browser data', hint: 'See, export or clear local data', href: '/data', group: 'PAGES' },
  { label: 'Help and troubleshooting', hint: 'Install warnings, checksums, backups', href: '/help', group: 'PAGES' },
  { label: 'Security & threat model', hint: 'What the network sees', href: '/security', group: 'PAGES' },
  { label: 'Accessibility', hint: 'Statement and shortcuts', href: '/accessibility', group: 'PAGES' },
  { label: 'Eras on screen', hint: 'Films and shows by era', href: '/eras', group: 'PAGES' },
  { label: 'Roadmap', hint: 'Vote locally', href: '/roadmap', group: 'PAGES' },
]

const PAGE_HI: Record<string, { label: string; hint: string }> = {
  '#architecture': { label: 'आर्किटेक्चर', hint: 'ब्लूप्रिंट' },
  '#software': { label: 'सॉफ़्टवेयर', hint: 'रिलीज़ सूची' },
  '#manifesto': { label: 'घोषणापत्र', hint: 'लोकल-फ़र्स्ट क्यों' },
  '#history': { label: 'इतिहास', hint: 'आर्काइव दराज़' },
  '#what-if': { label: 'क्या हो अगर', hint: 'विफलता सिम्युलेटर' },
  '#audit': { label: 'स्टैक ऑडिट', hint: 'संप्रभुता स्कोर' },
  '#arcade': { label: 'आर्केड', hint: 'पैकेट स्नेक' },
  '/apps': { label: 'सभी ऐप', hint: 'निर्देशिका' },
  '/compare': { label: 'तुलना', hint: 'क्लाउड बनाम लोकल' },
  '/notes': { label: 'फ़ील्ड नोट्स', hint: 'चेंजलॉग और लेखन' },
  '/status': { label: 'रिलीज़ स्थिति', hint: 'बिल्ड डैशबोर्ड' },
  '/matrix': { label: 'इंस्टॉल मैट्रिक्स', hint: 'एसेट और डिवाइस जाँच' },
  '/playground': { label: 'डेटा प्लेग्राउंड', hint: 'JSON निर्यात और आयात' },
  '/data': { label: 'आपका ब्राउज़र डेटा', hint: 'लोकल डेटा देखें, निर्यात या साफ़ करें' },
  '/help': { label: 'सहायता और समस्या-समाधान', hint: 'इंस्टॉल चेतावनी, चेकसम, बैकअप' },
  '/security': { label: 'सुरक्षा और ख़तरा मॉडल', hint: 'नेटवर्क क्या देखता है' },
  '/accessibility': { label: 'सुगम्यता', hint: 'वक्तव्य और शॉर्टकट' },
  '/eras': { label: 'युग, स्क्रीन पर', hint: 'युग के अनुसार फ़िल्में और शो' },
  '/roadmap': { label: 'रोडमैप', hint: 'स्थानीय वोट' },
}

const GROUPS_HI: Record<string, string> = {
  RECENT: 'हाल के',
  SECTIONS: 'सेक्शन',
  PAGES: 'पेज',
  NOTES: 'नोट्स',
  COMPARISONS: 'तुलनाएँ',
  APPS: 'ऐप',
}

const ENTRIES: Entry[] = [
  ...PAGES,
  ...NOTES.map(note => ({
    label: note.title,
    hint: note.date,
    href: `/notes/${note.slug}`,
    group: 'NOTES',
    keywords: [note.summary, ...note.body, note.hi?.summary ?? '', ...(note.hi?.body ?? [])].join(' '),
  })),
  ...COMPARISONS.map(item => ({
    label: item.title,
    hint: 'Cloud vs local',
    href: `/compare/${item.slug}`,
    group: 'COMPARISONS',
    keywords: [item.lede, item.cloudEdge, ...item.rows.flatMap(row => [row.criterion, row.local, row.cloud]), item.hi.lede, item.hi.cloudEdge].join(' '),
  })),
  ...PRODUCTS.map(product => ({
    label: product.name,
    hint: product.kind,
    href: `/apps/${product.id}`,
    group: 'APPS',
    keywords: [product.kind, product.kindHi ?? '', product.description, product.descriptionHi ?? '', ...product.free, ...(product.freeHi ?? [])].join(' '),
  })),
]

function localizeEntry(entry: Entry, lang: Lang): Entry {
  if (lang !== 'hi') return entry
  const page = PAGE_HI[entry.href]
  if (page) return { ...entry, ...page }
  const note = NOTES.find(item => `/notes/${item.slug}` === entry.href)
  if (note?.hi) return { ...entry, label: note.hi.title }
  const comparison = COMPARISONS.find(item => `/compare/${item.slug}` === entry.href)
  if (comparison) return { ...entry, label: comparison.hi.title, hint: 'क्लाउड बनाम लोकल' }
  const product = PRODUCTS.find(item => `/apps/${item.id}` === entry.href)
  if (product?.kindHi) return { ...entry, hint: product.kindHi }
  return entry
}

export default function CommandPalette() {
  const { lang, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<Entry[]>(() => readRecents())
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const record = () => {
      const href = window.location.pathname
      const entry = ENTRIES.find(item => item.href === href)
      if (entry) setRecent(rememberRecent(entry))
    }
    record()
    window.addEventListener(NAVIGATE_EVENT, record)
    window.addEventListener('popstate', record)
    return () => {
      window.removeEventListener(NAVIGATE_EVENT, record)
      window.removeEventListener('popstate', record)
    }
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

  useEffect(() => {
    if (open) itemRefs.current[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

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
    const tokens = needle.split(/\s+/).filter(Boolean)
    return ENTRIES.filter(entry => {
      const shown = localizeEntry(entry, lang)
      const haystack = `${entry.label} ${entry.hint} ${entry.group} ${entry.keywords ?? ''} ${shown.label} ${shown.hint}`.toLowerCase()
      return tokens.every(token => haystack.includes(token))
    })
  }, [lang, query, recent])

  const go = (entry?: Entry) => {
    if (!entry) return
    setOpen(false)
    navigateTo(entry.href)
  }

  if (!open) return null

  return (
    <div className="bp-palette" role="dialog" aria-modal="true" aria-label={t('Search the site', 'साइट खोजें')}>
      <button type="button" className="bp-palette__backdrop" aria-label={t('Close search', 'खोज बंद करें')} onClick={() => setOpen(false)} />
      <div className="bp-palette__panel" ref={panelRef} onKeyDown={trapFocus}>
        <div className="bp-palette__input-row">
          <span aria-hidden="true">⌘K</span>
          <input
            ref={inputRef}
            value={query}
            onChange={event => { setQuery(event.target.value); setActive(0) }}
            onKeyDown={event => {
              if (event.key === 'Escape' && query) {
                event.preventDefault()
                event.stopPropagation()
                setQuery('')
                setActive(0)
                return
              }
              if (event.key === 'ArrowDown') { event.preventDefault(); setActive(i => Math.min(i + 1, results.length - 1)) }
              if (event.key === 'ArrowUp') { event.preventDefault(); setActive(i => Math.max(i - 1, 0)) }
              if (event.key === 'Home') { event.preventDefault(); setActive(0) }
              if (event.key === 'End') { event.preventDefault(); setActive(results.length - 1) }
              if (event.key === 'Enter') { event.preventDefault(); go(results[active]) }
            }}
            placeholder={t('Search apps, sections, pages…  /', 'ऐप, सेक्शन, पेज खोजें…  /')}
            aria-label={t('Search', 'खोजें')}
          />
          <button type="button" className="bp-palette__close" onClick={() => setOpen(false)} aria-label={t('Close', 'बंद करें')}>✕</button>
        </div>
        <p className="sr-only" role="status" aria-live="polite">{results.length} {t('results', 'परिणाम')}</p>
        <div className="bp-palette__results" role="listbox" aria-label={t('Results', 'परिणाम')}>
          {results.length === 0 && <p className="bp-palette__empty">{t('No matches. Try “audit”, “status”, or an app name.', 'कोई मेल नहीं। “ऑडिट”, “स्थिति”, या ऐप का नाम आज़माएँ।')}</p>}
          {results.map((rawEntry, index) => {
            const entry = localizeEntry(rawEntry, lang)
            return (
            <button
              key={`${entry.group}-${entry.label}-${entry.href}`}
              type="button"
              role="option"
              aria-selected={index === active}
              ref={element => { itemRefs.current[index] = element }}
              className={`bp-palette__item ${index === active ? 'bp-palette__item--active' : ''}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => go(entry)}
            >
              <span className="bp-palette__group">{lang === 'hi' ? GROUPS_HI[entry.group] ?? entry.group : entry.group}</span>
              <span className="bp-palette__label">{entry.label}</span>
              <span className="bp-palette__hint">{entry.hint}</span>
            </button>
            )
          })}
        </div>
        {!query.trim() && recent.length > 0 && (
          <div className="bp-palette__recent">
            <span>{t('RECENT PAGES STAY ON THIS DEVICE', 'हाल के पेज इसी डिवाइस पर रहते हैं')}</span>
            <button type="button" className="bp-palette__clear" onClick={() => setRecent(clearRecents())}>{t('CLEAR', 'साफ़ करें')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
