type Row = { criterion: string; local: string; cloud: string; edge?: 'local' | 'cloud' | 'tie' }
type Comparison = {
  slug: string
  title: string
  app: string
  appId: string
  lede: string
  rows: Row[]
  cloudEdge: string
}

const COMPARISONS: Comparison[] = [
  {
    slug: 'money',
    title: 'ArthaSetu vs a cloud budgeting app',
    app: 'ArthaSetu',
    appId: 'arthasetu',
    lede: 'Both track spending. The difference is who holds the ledger, who can read it, and what happens when the service changes its mind.',
    rows: [
      { criterion: 'Where the ledger lives', local: 'Encrypted file on your device', cloud: 'Vendor database', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes, fully', cloud: 'Usually read-only or not at all', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free, every feature', cloud: 'Subscription or feature tiers', edge: 'local' },
      { criterion: 'Export', local: 'JSON backup you control', cloud: 'Usually CSV, sometimes gated', edge: 'local' },
      { criterion: 'Live bank sync', local: 'Manual entry / import', cloud: 'Automatic aggregation', edge: 'cloud' },
      { criterion: 'Shared household budget', local: 'Export and share a file', cloud: 'Real-time multi-user access', edge: 'cloud' },
    ],
    cloudEdge: 'Cloud apps win on live bank aggregation and real-time shared budgets. If those are non-negotiable, use one — and export regularly.',
  },
  {
    slug: 'health',
    title: 'AbsoluteCal vs a cloud fitness app',
    app: 'AbsoluteCal',
    appId: 'calorie-calculator',
    lede: 'Food, movement and sleep are some of the most sensitive logs a person keeps. Local-first changes who can mine them.',
    rows: [
      { criterion: 'Where logs live', local: 'On-device database', cloud: 'Vendor servers', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes, including GPS walks', cloud: 'Limited or none', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free, no Pro tier', cloud: 'Subscription for trends and coaching', edge: 'local' },
      { criterion: 'Health Connect import', local: 'Optional, read-only', cloud: 'Often required and two-way', edge: 'local' },
      { criterion: 'Social challenges', local: 'Not built in', cloud: 'Friends, leaderboards, coaching', edge: 'cloud' },
      { criterion: 'Cross-device sync', local: 'Manual backup and restore', cloud: 'Automatic', edge: 'cloud' },
    ],
    cloudEdge: 'Cloud apps win on social accountability and automatic multi-device sync. Local-first wins on privacy, price and offline use.',
  },
  {
    slug: 'reading',
    title: 'Reading Tracker vs a cloud reading app',
    app: 'Reading Tracker',
    appId: 'reading-tracker',
    lede: 'A reading history reveals interests, routines and attention. Keeping it local is a quiet but meaningful choice.',
    rows: [
      { criterion: 'Where the library lives', local: 'Browser or device storage', cloud: 'Vendor account', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes, installable', cloud: 'Usually cached only', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free, every feature', cloud: 'Subscription or ads', edge: 'local' },
      { criterion: 'Backups', local: 'Encrypted export you control', cloud: 'Managed, vendor-held', edge: 'tie' },
      { criterion: 'Recommendations', local: 'None', cloud: 'Personalised discovery', edge: 'cloud' },
      { criterion: 'Cross-device sync', local: 'Manual transfer', cloud: 'Automatic', edge: 'cloud' },
    ],
    cloudEdge: 'Cloud reading apps win on recommendations and automatic sync. Local-first wins on ownership, offline reading and no account.',
  },
  {
    slug: 'notes',
    title: 'A local notes stack vs SaaS notes',
    app: 'CensorisLabs stack',
    appId: 'reading-tracker',
    lede: 'Notes are where thinking happens. A local stack is less convenient to set up, but it does not disappear when a vendor pivots.',
    rows: [
      { criterion: 'Where notes live', local: 'Markdown or SQLite on disk', cloud: 'Vendor workspace', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes', cloud: 'Often partial', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free or one-time', cloud: 'Per-seat subscription', edge: 'local' },
      { criterion: 'Real-time collaboration', local: 'Git or file sync', cloud: 'Live multiplayer editing', edge: 'cloud' },
      { criterion: 'Managed backups', local: 'You run them', cloud: 'Vendor runs them', edge: 'cloud' },
      { criterion: 'Long-term readability', local: 'Plain files, decades of tools', cloud: 'Depends on export quality', edge: 'local' },
    ],
    cloudEdge: 'SaaS notes win on real-time collaboration and managed backups. Local-first wins on permanence, price and offline access.',
  },
]

function ComparisonPage({ comparison }: { comparison: Comparison }) {
  return (
    <section className="section suite-page" aria-labelledby="compare-title">
      <div className="container">
        <a className="suite-back" href="#/compare">← All comparisons</a>
        <p className="eyebrow">HONEST COMPARISON · NO STRAW MEN</p>
        <h1 className="suite-page-title" id="compare-title">{comparison.title}</h1>
        <p className="suite-lede">{comparison.lede}</p>
        <div className="bp-table-wrap">
          <table className="bp-table" aria-label={`${comparison.title} comparison`}>
            <thead><tr><th>CRITERION</th><th>LOCAL-FIRST</th><th>CLOUD APP</th><th>EDGE</th></tr></thead>
            <tbody>
              {comparison.rows.map(row => (
                <tr key={row.criterion}>
                  <td className="bp-table__name">{row.criterion}</td>
                  <td>{row.local}</td>
                  <td>{row.cloud}</td>
                  <td>{row.edge === 'local' ? 'LOCAL' : row.edge === 'cloud' ? 'CLOUD' : 'TIE'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bp-compare__verdict">
          <p className="bp-eyebrow">WHERE THE CLOUD WINS</p>
          <p>{comparison.cloudEdge}</p>
          <a className="bp-btn" href={`#/apps/${comparison.appId}`}>VIEW {comparison.app.toUpperCase()} ↗</a>
        </div>
      </div>
    </section>
  )
}

export default function Compare({ slug }: { slug?: string }) {
  const selected = COMPARISONS.find(item => item.slug === slug)
  if (selected) return <ComparisonPage comparison={selected} />
  return (
    <section className="section suite-directory" aria-labelledby="compare-index-title">
      <div className="container">
        <p className="eyebrow">COMPARISONS · CLOUD VS LOCAL</p>
        <h1 className="suite-page-title" id="compare-index-title">What you gain. What you give up.</h1>
        <p className="suite-lede">Local-first is not automatically better at everything. These pages name the trade-offs, including where a cloud app genuinely wins.</p>
        <div className="suite-grid" style={{ marginTop: 34 }}>
          {COMPARISONS.map(item => (
            <article className="suite-card" key={item.slug}>
              <div className="suite-card__top"><span className="suite-card__kind">{item.app}</span><span className="suite-card__badge">TRADE-OFFS</span></div>
              <h3>{item.title}</h3>
              <p>{item.lede}</p>
              <a className="suite-card__link" href={`#/compare/${item.slug}`}>Read comparison <span aria-hidden="true">↗</span></a>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
