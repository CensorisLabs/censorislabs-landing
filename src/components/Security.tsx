export default function Security() {
  return (
    <section className="section suite-page" aria-labelledby="security-title">
      <div className="container">
        <a className="suite-back" href="#top">← Home</a>
        <p className="eyebrow">SECURITY · PRIVACY THREAT MODEL</p>
        <h1 className="suite-page-title" id="security-title">What the network can see.</h1>
        <p className="suite-lede">A plain description of the data this site and the apps handle, where it lives, and what can be verified without trusting a badge.</p>

        <div className="bp-doc">
          <h2>The site</h2>
          <ul>
            <li>No analytics, advertising, session recording or third-party scripts.</li>
            <li>Fonts are self-hosted. There is no Google Fonts or CDN request.</li>
            <li>No cookies are set by this site. Preferences are stored in <code>localStorage</code>.</li>
            <li>Release metadata is read from the public GitHub API. That request exposes your IP to GitHub, as any GitHub link would.</li>
          </ul>

          <h2>Local data</h2>
          <ul>
            <li>Theme, low-end mode, language, arcade high score, stack audit and roadmap votes are stored in this browser only.</li>
            <li>Clearing site data removes them. There is no server-side copy and no account to delete.</li>
            <li>App data lives in the app’s own storage or database. The site cannot read it.</li>
          </ul>

          <h2>Threat model</h2>
          <ul>
            <li><b>Protected against:</b> passive analytics, cross-site tracking, vendor account bans, server shutdowns, and silent cloud-side edits to local records.</li>
            <li><b>Not protected against:</b> a compromised device, malware with filesystem access, physical access to an unlocked device, or an attacker who can modify the app binary before you install it.</li>
            <li><b>Installer authenticity:</b> direct downloads are not a substitute for code signing. Verify the file hash shown on the app page against the release asset before running it.</li>
            <li><b>Backups:</b> local-first means you are the backup operator. Keep an encrypted copy somewhere you control.</li>
          </ul>

          <h2>How to verify</h2>
          <ol>
            <li>Open DevTools → Network and load a page. Only same-origin assets and the GitHub release API should appear.</li>
            <li>Open Application → Local Storage. You will see only preference keys, not browsing history or app content.</li>
            <li>Disconnect the network after the first visit. The cached shell should still load.</li>
          </ol>

          <p className="suite-checkout-note">This page is a description of current behavior, not an independent audit or a security certification.</p>
        </div>
      </div>
    </section>
  )
}
