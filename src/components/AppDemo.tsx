import { useState } from 'react'

function CalorieDemo() {
  const [weight, setWeight] = useState(70)
  const [height, setHeight] = useState(172)
  const [age, setAge] = useState(30)
  const [sex, setSex] = useState<'male' | 'female'>('male')
  const [activity, setActivity] = useState(1.4)
  const bmr = Math.round((10 * weight) + (6.25 * height) - (5 * age) + (sex === 'male' ? 5 : -161))
  const tdee = Math.round(bmr * activity)
  return (
    <div className="bp-demo">
      <p className="bp-eyebrow">TRY IT · CALORIE ESTIMATE</p>
      <h2>Estimate your daily energy.</h2>
      <div className="bp-demo__fields">
        <label>Weight (kg)<input type="number" min={30} max={250} value={weight} onChange={e => setWeight(Number(e.target.value))} /></label>
        <label>Height (cm)<input type="number" min={120} max={230} value={height} onChange={e => setHeight(Number(e.target.value))} /></label>
        <label>Age<input type="number" min={14} max={100} value={age} onChange={e => setAge(Number(e.target.value))} /></label>
        <label>Sex<select value={sex} onChange={e => setSex(e.target.value as 'male' | 'female')}><option value="male">Male</option><option value="female">Female</option></select></label>
        <label>Activity<select value={activity} onChange={e => setActivity(Number(e.target.value))}><option value={1.2}>Sedentary</option><option value={1.4}>Light</option><option value={1.6}>Moderate</option><option value={1.8}>Active</option></select></label>
      </div>
      <div className="bp-demo__result"><span>BMR {bmr} kcal</span><span>DAILY {tdee} kcal</span><span className="bp-demo__muted">Rough estimate, not medical advice.</span></div>
    </div>
  )
}

function PcDemo() {
  const [cpu, setCpu] = useState(125)
  const [gpu, setGpu] = useState(250)
  const [psu, setPsu] = useState(650)
  const total = cpu + gpu + 100
  const recommended = Math.ceil((total * 1.3) / 50) * 50
  return (
    <div className="bp-demo">
      <p className="bp-eyebrow">TRY IT · BUILD CHECK</p>
      <h2>Does the power supply fit?</h2>
      <div className="bp-demo__fields">
        <label>CPU<select value={cpu} onChange={e => setCpu(Number(e.target.value))}><option value={65}>65 W class</option><option value={125}>125 W class</option><option value={170}>170 W class</option></select></label>
        <label>GPU<select value={gpu} onChange={e => setGpu(Number(e.target.value))}><option value={150}>150 W class</option><option value={250}>250 W class</option><option value={350}>350 W class</option></select></label>
        <label>PSU<select value={psu} onChange={e => setPsu(Number(e.target.value))}><option value={450}>450 W</option><option value={650}>650 W</option><option value={850}>850 W</option></select></label>
      </div>
      <div className="bp-demo__result">
        <span>EST. DRAW {total} W</span>
        <span>RECOMMENDED {recommended} W</span>
        <span className={psu >= recommended ? 'bp-demo__ok' : 'bp-demo__bad'}>{psu >= recommended ? 'FITS' : 'TOO TIGHT'}</span>
      </div>
    </div>
  )
}

function EnergyDemo() {
  const [ac, setAc] = useState(4)
  const [fan, setFan] = useState(8)
  const [tariff, setTariff] = useState(8)
  const units = (ac * 1.5 + (fan * 75) / 1000) * 30
  const bill = Math.round(units * tariff)
  return (
    <div className="bp-demo">
      <p className="bp-eyebrow">TRY IT · MONTHLY ESTIMATE</p>
      <h2>What does summer cost?</h2>
      <div className="bp-demo__fields">
        <label>AC hours / day<input type="number" min={0} max={24} value={ac} onChange={e => setAc(Number(e.target.value))} /></label>
        <label>Fan hours / day<input type="number" min={0} max={24} value={fan} onChange={e => setFan(Number(e.target.value))} /></label>
        <label>Tariff ₹ / unit<input type="number" min={1} max={30} value={tariff} onChange={e => setTariff(Number(e.target.value))} /></label>
      </div>
      <div className="bp-demo__result">
        <span>{units.toFixed(0)} UNITS</span>
        <span>≈ ₹{bill.toLocaleString('en-IN')} / MONTH</span>
        <span className="bp-demo__muted">Excludes fixed charges and appliance standby.</span>
      </div>
    </div>
  )
}

export default function AppDemo({ appId }: { appId: string }) {
  if (appId === 'calorie-calculator') return <section className="bp-section bp-section--tight" aria-label="Calorie demo"><div className="container"><CalorieDemo /></div></section>
  if (appId === 'pc-part-picker') return <section className="bp-section bp-section--tight" aria-label="PC build demo"><div className="container"><PcDemo /></div></section>
  if (appId === 'home-energy-estimator') return <section className="bp-section bp-section--tight" aria-label="Energy demo"><div className="container"><EnergyDemo /></div></section>
  return null
}
