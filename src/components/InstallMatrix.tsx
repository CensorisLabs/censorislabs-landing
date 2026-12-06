import { useEffect, useState } from 'react'

import { PRODUCTS } from '../data/products'
import { useLanguage } from '../i18n'
import ChecksumVerifier from './ChecksumVerifier'
import { findAsset, getReleases, type Release } from '../lib/releases'

const DEVICE_TESTS = [
  ['Windows 11', 'SmartScreen · EXE launch · uninstall', 'SmartScreen · EXE चलाना · अनइंस्टॉल'],
  ['Windows 10', 'SmartScreen · EXE launch', 'SmartScreen · EXE चलाना'],
  ['Android 15', 'Play Protect · install · launch', 'Play Protect · इंस्टॉल · चलाना'],
  ['Android 13', 'Play Protect · install · launch', 'Play Protect · इंस्टॉल · चलाना'],
]

export default function InstallMatrix() {
  const { lang, t } = useLanguage()
  const [releases, setReleases] = useState<Release[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    getReleases()
      .then(data => { if (alive) setReleases(data) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  return (
    <section className="section suite-page" aria-labelledby="matrix-title">
      <div className="container">
        <a className="suite-back" href="#/status">← {t('Release status', 'रिलीज़ स्थिति')}</a>
        <p className="eyebrow">{t('INSTALL MATRIX · ASSET VERIFICATION', 'इंस्टॉल मैट्रिक्स · एसेट सत्यापन')}</p>
        <h1 className="suite-page-title" id="matrix-title">{t('What is published, and what is tested.', 'क्या प्रकाशित है, और क्या परखा गया है।')}</h1>
        <p className="suite-lede">
          {t('Asset checks are live and automatic: the release exists, the file is under 100 MB, and a SHA-256 digest is attached. Real-device installs are listed separately and are not claimed until someone actually runs them.', 'एसेट जाँच लाइव और स्वचालित है: रिलीज़ मौजूद है, फ़ाइल 100 MB से कम है, और SHA-256 डाइजेस्ट जुड़ा है। असली डिवाइस इंस्टॉल अलग सूची में हैं और तब तक दावा नहीं किए जाते जब तक कोई उन्हें सचमुच चलाए नहीं।')}
        </p>

        {failed && <p className="bp-status__error">{t('The release API is unreachable. Asset checks are unknown.', 'रिलीज़ API उपलब्ध नहीं है। एसेट जाँच अज्ञात हैं।')}</p>}
        {!releases && !failed && <p className="bp-status__loading">{t('Reading release metadata…', 'रिलीज़ मेटाडेटा पढ़ा जा रहा है…')}</p>}

        {releases && (
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label={t('Installer asset verification by app', 'ऐप के अनुसार इंस्टॉलर एसेट सत्यापन')}>
              <thead><tr><th>{t('APP', 'ऐप')}</th><th>WINDOWS</th><th>APK</th><th>{t('EXE HASH', 'EXE हैश')}</th><th>{t('APK HASH', 'APK हैश')}</th><th>{t('ASSET STATUS', 'एसेट स्थिति')}</th></tr></thead>
              <tbody>
                {PRODUCTS.map(product => {
                  const win = findAsset(releases, product.id, 'windows')
                  const apk = findAsset(releases, product.id, 'android')
                  const valid = (asset?: { size: number }) => !!asset && asset.size > 0 && asset.size <= 100 * 1024 * 1024
                  const ready = valid(win?.asset) && valid(apk?.asset)
                  return (
                    <tr key={product.id}>
                      <td className="bp-table__name"><a className="bp-link" href={`#/apps/${product.id}`}>{product.name}</a></td>
                      <td>{win?.release.tag_name ?? '—'}</td>
                      <td>{apk?.release.tag_name ?? '—'}</td>
                      <td>{win?.asset.digest ? 'YES' : 'NO'}</td>
                      <td>{apk?.asset.digest ? 'YES' : 'NO'}</td>
                      <td>{ready ? t('VERIFIED', 'सत्यापित') : win?.asset || apk?.asset ? t('PARTIAL', 'आंशिक') : t('NOT PUBLISHED', 'प्रकाशित नहीं')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <ChecksumVerifier releases={releases ?? []} />

        <div className="bp-doc">
          <h2>{t('Real-device installs', 'असली डिवाइस इंस्टॉल')}</h2>
          <p className="bp-history__lede">{t('These checks require a person on a real device. They are deliberately marked pending rather than inferred from an uploaded file.', 'ये जाँच किसी व्यक्ति के असली डिवाइस पर चलाने की माँग करती हैं। अपलोड फ़ाइल से अनुमान लगाने के बजाय इन्हें जानबूझकर लंबित रखा गया है।')}</p>
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label={t('Real-device install test status', 'असली डिवाइस इंस्टॉल परीक्षण स्थिति')}>
              <thead><tr><th>{t('PLATFORM', 'प्लेटफ़ॉर्म')}</th><th>{t('WHAT TO TEST', 'क्या परखें')}</th><th>{t('STATUS', 'स्थिति')}</th></tr></thead>
              <tbody>{DEVICE_TESTS.map(([platform, test, hindiTest]) => <tr key={platform}><td className="bp-table__name">{platform}</td><td>{lang === 'hi' ? hindiTest : test}</td><td>{t('PENDING', 'लंबित')}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="suite-checkout-note">{t('A published asset is not the same as a successful install. The site never upgrades an asset check into a device-test claim.', 'प्रकाशित एसेट सफल इंस्टॉल के बराबर नहीं है। साइट कभी एसेट जाँच को डिवाइस-परीक्षण का दावा नहीं बनाती।')}</p>
        </div>
      </div>
    </section>
  )
}
