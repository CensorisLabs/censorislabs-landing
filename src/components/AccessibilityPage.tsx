const SHORTCUTS = [
  ['Ctrl / ⌘ + K', 'Open site search'],
  ['Esc', 'Close search or menu'],
  ['Tab / Shift + Tab', 'Move focus forward or back'],
  ['Enter / Space', 'Activate the focused control'],
  ['Arrow keys', 'Move between blueprint zones or the arcade'],
  ['W A S D', 'Move in Packet Snake when the game is focused'],
]

export default function AccessibilityPage() {
  return (
    <section className="section suite-page" aria-labelledby="a11y-title">
      <div className="container">
        <a className="suite-back" href="#top">← Home</a>
        <p className="eyebrow">ACCESSIBILITY · STATEMENT</p>
        <h1 className="suite-page-title" id="a11y-title">Built to be used, not just viewed.</h1>
        <p className="suite-lede">This site aims to meet WCAG 2.2 AA for the pages and interactive sections it ships. It has not been independently audited.</p>

        <div className="bp-doc">
          <h2>What is in place</h2>
          <ul>
            <li>A skip link, landmark structure, and a visible focus ring on every interactive element.</li>
            <li>Keyboard support for the blueprint zones, command palette, history tabs, what-if scenarios, stack audit, and Packet Snake.</li>
            <li>Reduced-motion handling: animated packets, shimmer loading, meter transitions and the caret stop when the OS asks for less motion.</li>
            <li>Form controls with labels; tables with captions; decorative SVG marked as such.</li>
            <li>Color is not the only signal: status text and labels accompany every meter and state.</li>
          </ul>

          <h2>Known gaps</h2>
          <ul>
            <li>The blueprint is a spatial diagram; the zone list and callout text are the accessible equivalent, but the spatial relationship is not fully conveyed.</li>
            <li>The arcade grid is a visual game. It has keyboard controls and a text status, but no audio or alternative non-spatial mode.</li>
            <li>Long-form Hindi translation is partial: navigation, headings and app descriptions are translated; body copy remains English.</li>
          </ul>

          <h2>Keyboard shortcuts</h2>
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label="Keyboard shortcuts">
              <thead><tr><th>KEYS</th><th>ACTION</th></tr></thead>
              <tbody>{SHORTCUTS.map(([keys, action]) => <tr key={keys}><td className="bp-table__name">{keys}</td><td>{action}</td></tr>)}</tbody>
            </table>
          </div>

          <p className="suite-checkout-note">If something is unusable with a keyboard or screen reader, the contact link in the footer is the right place to report it.</p>
        </div>
      </div>
    </section>
  )
}
