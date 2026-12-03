export type Note = {
  slug: string
  title: string
  date: string
  summary: string
  body: string[]
}

export const NOTES: Note[] = [
  {
    slug: 'why-free',
    title: 'Why every feature became free',
    date: '2026-11-28',
    summary: 'A Pro tier made the pricing page look serious. It also made the product worse.',
    body: [
      'We tried the usual shape: a free tier that proves the concept, then a Pro tier that unlocks the parts people actually need. It looked like a business. It felt like a hostage negotiation.',
      'The worst part was not the revenue. It was the design pressure. Every feature had to answer a question that had nothing to do with whether it helped the user: which side of the paywall does this belong on?',
      'So we removed the wall. Every feature is free, there is no upgrade button, and the apps do not ask for a card. The trade is simple: we build fewer things, and we do not pretend a subscription is the only way to keep a tool alive.',
    ],
  },
  {
    slug: 'what-local-first-means',
    title: 'What “local-first” actually means here',
    date: '2026-11-18',
    summary: 'Not “we have an offline mode.” The network is optional by architecture, not by feature flag.',
    body: [
      'Local-first is often used to mean “syncs eventually.” That is not the claim here. The claim is that the primary copy of your data lives on your device, and the app’s core loop never needs a server.',
      'That changes small things. A search runs against a local index. A chart is computed from a local database. A backup is a file you can copy. It also changes hard things: collaboration, multi-device sync, and recovery are your responsibility unless you choose a sync layer.',
      'We think that trade is worth it for money, health, reading and notes. We also think it is dishonest to hide the cost. That is why the comparison pages name where cloud apps are genuinely better.',
    ],
  },
  {
    slug: 'installers-without-a-store',
    title: 'Shipping installers without an app store',
    date: '2026-11-06',
    summary: 'Direct downloads trigger scary warnings. The answer is verifiable files, not a bigger banner.',
    body: [
      'Windows SmartScreen and Android Play Protect warn about installers they have not seen before. For a new publisher, every direct download starts with a yellow or blue warning screen.',
      'We could hide that behind “coming soon,” or we could explain it. The app pages now explain exactly which warning appears, why it appears, and how to continue. The release pipeline publishes versioned assets, and the download page only shows files that exist.',
      'The next step is checksums and release notes on every version, so “unknown publisher” can be checked against a file hash instead of trusted on faith. That work is in progress.',
    ],
  },
]
