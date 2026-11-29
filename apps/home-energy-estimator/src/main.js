import '../../shared/base.css'
import { mountApp } from '../../shared/shell.js'
import { APP_VERSION } from './version.js'
import { enableEgg } from '../../shared/egg.js'

const safeRead = () => { try { return JSON.parse(localStorage.getItem('censoris-energy-data') || 'null') } catch { return null } }
const saved = safeRead() || {}
const safeNumber = (value, fallback = 0) => { const number = Number(value); return Number.isFinite(number) && number >= 0 ? number : fallback }
let appliances = Array.isArray(saved.appliances) ? saved.appliances.filter(item => item && typeof item === 'object').map(item => ({ name: typeof item.name === 'string' ? item.name : '', watts: safeNumber(item.watts), hours: Math.min(24, safeNumber(item.hours)), quantity: Math.max(1, safeNumber(item.quantity, 1)) })) : []
let days = Math.min(62, Math.max(1, safeNumber(saved.days, 30)))
let tariff = safeNumber(saved.tariff, 8)
let fixed = safeNumber(saved.fixed, 0)

mountApp({
  appId: 'home-energy-estimator',
  version: APP_VERSION,
  eyebrow: 'HOUSEHOLD · ENERGY ESTIMATOR',
  title: 'Know what each appliance costs.',
  description: 'Estimate monthly electricity use from appliance wattage, hours, and your local tariff. All calculations and entries stay on this device.',
  content: `<div class="content-grid"><section class="panel"><p class="eyebrow">YOUR BILL ASSUMPTIONS</p><h2>Set your billing details</h2><div class="field-grid three"><div class="field"><label for="days">Days in billing period</label><input id="days" type="number" min="1" max="62" value="${days}"></div><div class="field"><label for="tariff">Rate per kWh (₹)</label><input id="tariff" type="number" min="0" step=".01" value="${tariff}"></div><div class="field"><label for="fixed">Fixed charges (₹)</label><input id="fixed" type="number" min="0" step="1" value="${fixed}"></div></div><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:28px"><div><p class="eyebrow" style="margin-bottom:4px">APPLIANCE LIST</p><h2 style="margin:0">Add what you use</h2></div><div class="actions" style="flex-wrap:wrap"><button class="btn btn--outline" id="add">+ Add appliance</button><select id="preset" aria-label="Add a common appliance"><option value="">Common appliance…</option><option value="fan">Ceiling fan · 75 W · 8 h</option><option value="ac">1.5 ton AC · 1500 W · 6 h</option><option value="fridge">Refrigerator · 150 W · 24 h</option><option value="geyser">Geyser · 2000 W · 1 h</option><option value="tv">TV · 100 W · 4 h</option><option value="washer">Washing machine · 500 W · 1 h</option><option value="cooler">Air cooler · 200 W · 8 h</option><option value="bulb">LED bulb · 9 W · 5 h</option></select></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Appliance</th><th>Watts</th><th>Hours/day</th><th>Quantity</th><th>Est. cost</th><th></th></tr></thead><tbody id="rows"></tbody></table></div><div class="empty" id="empty" hidden>Add an appliance to estimate your monthly use.</div></section><aside class="result-card"><span class="metric-label">ESTIMATED MONTHLY BILL</span><div class="metric" id="bill">₹0</div><div class="metric-list"><div class="metric-row"><span>Energy use per day</span><strong id="daily">0 kWh</strong></div><div class="metric-row"><span>Energy use per billing period</span><strong id="period">0 kWh</strong></div><div class="metric-row"><span>Energy charges</span><strong id="energy-charge">₹0</strong></div><div class="metric-row"><span>Fixed charges</span><strong id="fixed-charge">₹0</strong></div></div><p class="notice">Estimate excludes slab pricing, fuel adjustments, taxes, rebates, and time-of-use rates. Enter your effective average rate for a closer estimate.</p></aside></div>`,
})

// A hidden historical note, unlocked by the Konami code.
enableEgg({
  appId: "home-energy-estimator",
  facts: [
  { year: "1882", text: "Edison's Pearl Street station in lower Manhattan began supplying customers in September 1882 — the first commercial central power plant, wiring offices that had been lit by gas." },
  { year: "1891", text: "A 175 km line from Lauffen to Frankfurt ran at 25 kV in 1891 and showed that alternating current could move power a distance worth caring about." },
  { year: "1973", text: "Appliance efficiency labels are a souvenir of the 1973 oil embargo, after which governments turned the previously invisible running cost of a fridge into a number on the door." },
]
})

const $ = (id) => document.getElementById(id)
const money = (value) => `₹${Math.round(Number.isFinite(Number(value)) ? Number(value) : 0).toLocaleString('en-IN')}`
const number = (value, decimals = 1) => Number(value.toFixed(decimals)).toLocaleString('en-IN')
function save() { try { localStorage.setItem('censoris-energy-data', JSON.stringify({ appliances, days, tariff, fixed })) } catch {} }
function calculate() {
  days = Math.max(1, Math.min(62, Number($('days').value) || 30))
  tariff = Math.max(0, Number($('tariff').value) || 0)
  fixed = Math.max(0, Number($('fixed').value) || 0)
  const daily = appliances.reduce((sum, item) => sum + safeNumber(item.watts) * Math.min(24, safeNumber(item.hours)) * Math.max(1, safeNumber(item.quantity, 1)) / 1000, 0)
  const period = daily * days
  const charge = period * tariff
  $('daily').textContent = `${number(daily)} kWh`
  $('period').textContent = `${number(period)} kWh`
  $('energy-charge').textContent = money(charge)
  $('fixed-charge').textContent = money(fixed)
  $('bill').textContent = money(charge + fixed)
  $('empty').hidden = appliances.length > 0
  $('rows').querySelectorAll('[data-cost]').forEach(cell => { const item = appliances[Number(cell.dataset.cost)]; const cost = item ? safeNumber(item.watts) * Math.min(24, safeNumber(item.hours)) * Math.max(1, safeNumber(item.quantity, 1)) / 1000 * days * tariff : 0; cell.textContent = money(cost) })
  save()
}
function renderRows() {
  $('rows').innerHTML = appliances.map((item, index) => `<tr><td><input aria-label="Appliance name" data-field="name" data-index="${index}" value="${escapeHtml(item.name)}" placeholder="e.g. Ceiling fan"></td><td><input aria-label="Watts" type="number" min="0" data-field="watts" data-index="${index}" value="${item.watts}"></td><td><input aria-label="Hours per day" type="number" min="0" max="24" step=".25" data-field="hours" data-index="${index}" value="${item.hours}"></td><td><input aria-label="Quantity" type="number" min="1" data-field="quantity" data-index="${index}" value="${item.quantity}"></td><td class="appliance-cost" data-cost="${index}">₹0</td><td><button class="btn btn--quiet" data-remove="${index}" aria-label="Remove ${escapeHtml(item.name)}">×</button></td></tr>`).join('')
  document.querySelectorAll('[data-field]').forEach(input => input.addEventListener('input', event => { const index = Number(event.currentTarget.dataset.index), field = event.currentTarget.dataset.field; const minimum = field === 'quantity' ? 1 : 0, maximum = field === 'hours' ? 24 : Infinity; appliances[index][field] = field === 'name' ? event.currentTarget.value : Math.min(maximum, Math.max(minimum, Number(event.currentTarget.value) || 0)); calculate() }))
  document.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', event => { appliances.splice(Number(event.currentTarget.dataset.remove), 1); renderRows(); calculate() }))
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]) }
const presets = { fan: ['Ceiling fan', 75, 8], ac: ['1.5 ton AC', 1500, 6], fridge: ['Refrigerator', 150, 24], geyser: ['Geyser', 2000, 1], tv: ['Television', 100, 4], washer: ['Washing machine', 500, 1], cooler: ['Air cooler', 200, 8], bulb: ['LED bulb', 9, 5] }
$('preset').addEventListener('change', event => { const preset = presets[event.currentTarget.value]; if (!preset) return; appliances.push({ name: preset[0], watts: preset[1], hours: preset[2], quantity: 1 }); event.currentTarget.value = ''; renderRows(); calculate() })
$('add').addEventListener('click', () => { appliances.push({ name: '', watts: 0, hours: 0, quantity: 1 }); renderRows(); calculate(); const inputs = document.querySelectorAll('[data-field="name"]'); inputs[inputs.length - 1]?.focus() })
;['days','tariff','fixed'].forEach(id => $(id).addEventListener('input', calculate))
;['days','tariff','fixed'].forEach(id => $(id).addEventListener('change', () => { $(id).value = String(id === 'days' ? days : id === 'tariff' ? tariff : fixed) }))
renderRows(); calculate()
