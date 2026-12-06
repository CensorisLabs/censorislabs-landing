import { useState } from 'react'

import { useLanguage } from '../i18n'

function CalorieDemo() {
  const { t } = useLanguage()
  const [weight, setWeight] = useState(70)
  const [height, setHeight] = useState(172)
  const [age, setAge] = useState(30)
  const [sex, setSex] = useState<'male' | 'female'>('male')
  const [activity, setActivity] = useState(1.4)
  const bmr = Math.round((10 * weight) + (6.25 * height) - (5 * age) + (sex === 'male' ? 5 : -161))
  const tdee = Math.round(bmr * activity)
  return (
    <div className="bp-demo">
      <p className="bp-eyebrow">{t('TRY IT · CALORIE ESTIMATE', 'आज़माएँ · कैलोरी अनुमान')}</p>
      <h2>{t('Estimate your daily energy.', 'अपनी रोज़ की ऊर्जा का अनुमान लगाएँ।')}</h2>
      <div className="bp-demo__fields">
        <label>{t('Weight (kg)', 'वज़न (किग्रा)')}<input type="number" min={30} max={250} value={weight} onChange={e => setWeight(Number(e.target.value))} /></label>
        <label>{t('Height (cm)', 'लंबाई (सेमी)')}<input type="number" min={120} max={230} value={height} onChange={e => setHeight(Number(e.target.value))} /></label>
        <label>{t('Age', 'उम्र')}<input type="number" min={14} max={100} value={age} onChange={e => setAge(Number(e.target.value))} /></label>
        <label>{t('Sex', 'लिंग')}<select value={sex} onChange={e => setSex(e.target.value as 'male' | 'female')}><option value="male">{t('Male', 'पुरुष')}</option><option value="female">{t('Female', 'महिला')}</option></select></label>
        <label>{t('Activity', 'गतिविधि')}<select value={activity} onChange={e => setActivity(Number(e.target.value))}><option value={1.2}>{t('Sedentary', 'बैठकर काम')}</option><option value={1.4}>{t('Light', 'हल्की')}</option><option value={1.6}>{t('Moderate', 'मध्यम')}</option><option value={1.8}>{t('Active', 'सक्रिय')}</option></select></label>
      </div>
      <div className="bp-demo__result"><span>BMR {bmr} kcal</span><span>{t('DAILY', 'रोज़ाना')} {tdee} kcal</span><span className="bp-demo__muted">{t('Rough estimate, not medical advice.', 'मोटा अनुमान, चिकित्सकीय सलाह नहीं।')}</span></div>
    </div>
  )
}

function PcDemo() {
  const { t } = useLanguage()
  const [cpu, setCpu] = useState(125)
  const [gpu, setGpu] = useState(250)
  const [psu, setPsu] = useState(650)
  const total = cpu + gpu + 100
  const recommended = Math.ceil((total * 1.3) / 50) * 50
  return (
    <div className="bp-demo">
      <p className="bp-eyebrow">{t('TRY IT · BUILD CHECK', 'आज़माएँ · बिल्ड जाँच')}</p>
      <h2>{t('Does the power supply fit?', 'क्या पावर सप्लाई काफ़ी है?')}</h2>
      <div className="bp-demo__fields">
        <label>CPU<select value={cpu} onChange={e => setCpu(Number(e.target.value))}><option value={65}>65 W {t('class', 'क्लास')}</option><option value={125}>125 W {t('class', 'क्लास')}</option><option value={170}>170 W {t('class', 'क्लास')}</option></select></label>
        <label>GPU<select value={gpu} onChange={e => setGpu(Number(e.target.value))}><option value={150}>150 W {t('class', 'क्लास')}</option><option value={250}>250 W {t('class', 'क्लास')}</option><option value={350}>350 W {t('class', 'क्लास')}</option></select></label>
        <label>PSU<select value={psu} onChange={e => setPsu(Number(e.target.value))}><option value={450}>450 W</option><option value={650}>650 W</option><option value={850}>850 W</option></select></label>
      </div>
      <div className="bp-demo__result">
        <span>{t('EST. DRAW', 'अनुमानित खपत')} {total} W</span>
        <span>{t('RECOMMENDED', 'सुझाया गया')} {recommended} W</span>
        <span className={psu >= recommended ? 'bp-demo__ok' : 'bp-demo__bad'}>{psu >= recommended ? t('FITS', 'ठीक है') : t('TOO TIGHT', 'कम पड़ेगी')}</span>
      </div>
    </div>
  )
}

function EnergyDemo() {
  const { t } = useLanguage()
  const [ac, setAc] = useState(4)
  const [fan, setFan] = useState(8)
  const [tariff, setTariff] = useState(8)
  const units = (ac * 1.5 + (fan * 75) / 1000) * 30
  const bill = Math.round(units * tariff)
  return (
    <div className="bp-demo">
      <p className="bp-eyebrow">{t('TRY IT · MONTHLY ESTIMATE', 'आज़माएँ · मासिक अनुमान')}</p>
      <h2>{t('What does summer cost?', 'गर्मियों में कितना खर्च?')}</h2>
      <div className="bp-demo__fields">
        <label>{t('AC hours / day', 'AC घंटे / दिन')}<input type="number" min={0} max={24} value={ac} onChange={e => setAc(Number(e.target.value))} /></label>
        <label>{t('Fan hours / day', 'पंखा घंटे / दिन')}<input type="number" min={0} max={24} value={fan} onChange={e => setFan(Number(e.target.value))} /></label>
        <label>{t('Tariff ₹ / unit', 'टैरिफ ₹ / यूनिट')}<input type="number" min={1} max={30} value={tariff} onChange={e => setTariff(Number(e.target.value))} /></label>
      </div>
      <div className="bp-demo__result">
        <span>{units.toFixed(0)} {t('UNITS', 'यूनिट')}</span>
        <span>≈ ₹{bill.toLocaleString('en-IN')} / {t('MONTH', 'माह')}</span>
        <span className="bp-demo__muted">{t('Excludes fixed charges and appliance standby.', 'फिक्स्ड चार्ज और उपकरण स्टैंडबाय शामिल नहीं।')}</span>
      </div>
    </div>
  )
}

export default function AppDemo({ appId }: { appId: string }) {
  const { t } = useLanguage()
  if (appId === 'calorie-calculator') return <section className="bp-section bp-section--tight" aria-label={t('Calorie demo', 'कैलोरी डेमो')}><div className="container"><CalorieDemo /></div></section>
  if (appId === 'pc-part-picker') return <section className="bp-section bp-section--tight" aria-label={t('PC build demo', 'PC बिल्ड डेमो')}><div className="container"><PcDemo /></div></section>
  if (appId === 'home-energy-estimator') return <section className="bp-section bp-section--tight" aria-label={t('Energy demo', 'ऊर्जा डेमो')}><div className="container"><EnergyDemo /></div></section>
  return null
}
