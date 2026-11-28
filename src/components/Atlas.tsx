import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import * as THREE from 'three'
import { eraForYear } from '../../apps/era-almanac/src/facts.js'
import './Atlas.css'

type Layer = 'All' | 'Civilizations' | 'Routes' | 'Ideas' | 'People' | 'Wars'
type AtlasEvent = { id: string; year: number; title: string; place: string; category: Exclude<Layer, 'All'>; detail: string; lat: number; lon: number }
type GeoPosition = [number, number]
type GeoRing = GeoPosition[]
type GeoPolygon = GeoRing[]
type GeoGeometry = { type: 'Polygon' | 'MultiPolygon'; coordinates: GeoPolygon | GeoPolygon[] }
type CountryProperties = { name: string; sovereign: string; iso: string; formal: string }
type HistoryProperties = { name: string; from: number; to: number; area: number; wiki: string; wikidata: string; memberOf: string }
type AtlasFeature<P> = { type: 'Feature'; properties: P; geometry: GeoGeometry }
type AtlasMapData = { type: 'FeatureCollection'; features: AtlasFeature<CountryProperties>[] }
type AtlasHistoryData = { type: 'FeatureCollection'; features: AtlasFeature<HistoryProperties>[] }
type WarActivity = [year: number, eventCount: number, fatalities: number]
type WarProperties = {
  id: string; source: string; year: number; yearEnd: number; title: string; war: string; place: string; country: string
  sideA: string; sideB: string; participants?: string[]; winner?: string; loser?: string; theatre?: string
  lat: number; lon: number; years?: number[]; activity?: WarActivity[]; eventCount?: number; fatalities?: number
}
type WarFeature = { type: 'Feature'; properties: WarProperties; geometry: { type: 'Point'; coordinates: [number, number] } }
type AtlasWarData = { type: 'FeatureCollection'; features: WarFeature[] }
type MapPoint = { lat: number; lon: number }
type WarRegion = { lat: number; lon: number; count: number; source: string; name: string; representative: WarFeature }
type DatedRuler = { id: string; name: string; role: string; from: number; to: number; polity: string }
type LabelKind = 'country' | 'city' | 'landmark'
type GlobeLabel = { name: string; lat: number; lon: number; href: string; area: number; kind?: LabelKind }
type GazetteerCity = { name: string; lat: number; lon: number; population: number; country: string; geonameid: number }
type GazetteerLandmark = { name: string; lat: number; lon: number; kind: string; wikidata: string; sitelinks: number }
type GazetteerCities = { cities: GazetteerCity[] }
type GazetteerLandmarks = { landmarks: GazetteerLandmark[] }
type WikidataClaim = { rank?: string; references?: unknown[]; mainsnak?: { datavalue?: { value?: { id?: string } } }; qualifiers?: Record<string, Array<{ datavalue?: { value?: { time?: string; precision?: number } } }>> }
type WikidataEntity = { labels?: { en?: { value?: string } }; claims?: Record<string, WikidataClaim[]> }
const EMPTY_COUNTRIES: AtlasFeature<CountryProperties>[] = []
const EMPTY_HISTORY: AtlasFeature<HistoryProperties>[] = []
const EMPTY_WARS: WarFeature[] = []
const CENTURY_YEARS = [...Array.from({ length: 30 }, (_, index) => -3000 + index * 100), 1, ...Array.from({ length: 19 }, (_, index) => 101 + index * 100), 2022]
// Closer than this the camera magnifies a handful of 8K texels across the
// whole screen, which reads as blur rather than detail.
const MIN_GLOBE_DISTANCE = 2.4
const MAX_GLOBE_DISTANCE = 8.4
const DEFAULT_GLOBE_DISTANCE = 5.4
// Opening bearing: tilted slightly toward the north, centred on Europe,
// Africa and western Asia where the historical coverage is densest.
const DEFAULT_TILT = 0.12
const DEFAULT_TURN = -Math.PI / 2
const DOUBLE_TAP_DELAY_MS = 320
const DOUBLE_TAP_DISTANCE_PX = 28
const DOUBLE_TAP_ZOOM_STEP = 1.1
const CLOSE_ZOOM_HINT_KEY = 'censorislabs-atlas-close-zoom-hint'
type ZoomCommand = { nonce: number; kind: 'in' | 'out' | 'reset' }
type RotateCommand = { nonce: number; dx: number; dy: number }
function zoomBandForDistance(distance: number) {
  return distance < 2.85 ? 2 : distance < 4.2 ? 1 : 0
}

function yearAtCenturyStep(index: number) { return CENTURY_YEARS[Math.max(0, Math.min(CENTURY_YEARS.length - 1, index))] }
function centuryStepForYear(year: number) { return CENTURY_YEARS.reduce((nearest, candidate, index) => Math.abs(candidate - year) < Math.abs(CENTURY_YEARS[nearest] - year) ? index : nearest, 0) }
function centuryWindowForStep(step: number): [number, number] {
  const safeStep = Math.max(0, Math.min(CENTURY_YEARS.length - 1, step))
  const year = yearAtCenturyStep(safeStep)
  if (safeStep === CENTURY_YEARS.length - 1) return [2001, 2022]
  return [year, year + 99]
}
function warActiveInWindow(war: WarProperties, from: number, to: number) {
  return war.activity ? war.activity.some(([year]) => year >= from && year <= to) : war.year <= to && war.yearEnd >= from
}
function warStatsInWindow(war: WarProperties, from: number, to: number) {
  if (war.activity) return war.activity.filter(([year]) => year >= from && year <= to)
  return [] as WarActivity[]
}
function groupWarRegions(features: WarFeature[]): WarRegion[] {
  const regions = new Map<string, WarRegion>()
  for (const feature of features) {
    const war = feature.properties
    // The grouped footprints make dense event catalogues readable without
    // suggesting that these sources provide exact battlefield boundaries.
    const latitude = Math.round(war.lat / 2) * 2
    const longitude = Math.round(war.lon / 2) * 2
    const name = war.war || war.title
    const key = `${war.source}:${name}:${latitude}:${longitude}`
    const current = regions.get(key)
    if (current) {
      // Event totals measure intensity at a source location, not how much land
      // the conflict covered. Count mapped places for footprint size instead.
      current.count += 1
      if ((war.eventCount ?? 1) > (current.representative.properties.eventCount ?? 1)) current.representative = feature
    } else regions.set(key, { lat: latitude, lon: longitude, count: 1, source: war.source, name, representative: feature })
  }
  return [...regions.values()]
}
function formatWarPeriod(war: WarProperties, from: number, to: number) {
  const years = warStatsInWindow(war, from, to).map(([year]) => year)
  const start = years.length ? Math.min(...years) : Math.max(from, war.year)
  const end = years.length ? Math.max(...years) : Math.min(to, war.yearEnd)
  return start === end ? formatYear(start) : `${formatYear(start)} — ${formatYear(end)}`
}

type Journey = { id: string; name: string; fromName: string; toName: string; from: [number, number]; to: [number, number]; via?: [number, number][]; start: number; end: number; detail: string }

// Dated trunk routes, not a complete network: each arc stands for a corridor
// that carried goods and people for the stated span, and is hidden outside it.
const JOURNEYS: Journey[] = [
  { id: 'silk-road', name: 'Silk Road oases', fromName: 'Chang’an', toName: 'Samarkand', from: [34.27, 108.9], to: [39.65, 66.96], start: -130, end: 1450, detail: 'Caravans linked Chang’an with Samarkand and the oases between them. The label marks one trunk of a network that shifted with politics and water.' },
  { id: 'roman-grain', name: 'Rome’s grain run', fromName: 'Rome', toName: 'Alexandria', from: [41.9, 12.5], to: [31.2, 29.9], start: -30, end: 400, detail: 'Egyptian grain sailed to Ostia and Rome; the same sea lanes carried oil, wine and people across the Mediterranean.' },
  { id: 'trans-saharan', name: 'Trans-Saharan gold road', fromName: 'Timbuktu', toName: 'Sijilmasa', from: [16.77, -3.0], to: [31.28, -4.24], start: 1000, end: 1600, detail: 'Gold moved north and salt and books moved south through Sijilmasa and the Niger bend; Timbuktu grew as a staging point.' },
  { id: 'monsoon', name: 'Indian Ocean monsoon route', fromName: 'Calicut', toName: 'Muscat', from: [11.25, 75.78], to: [23.6, 58.6], start: 800, end: 1600, detail: 'Sailors timed crossings to the monsoon winds between Malabar, Arabia and the Persian Gulf long before European ships arrived.' },
  { id: 'zheng-he', name: 'Zheng He’s voyages', fromName: 'Nanjing', toName: 'Hormuz', from: [32.06, 118.8], to: [27.1, 56.5], via: [[24.9, 118.6], [2.19, 102.25], [11.25, 75.78]], start: 1405, end: 1433, detail: 'Ming fleets sailed from Nanjing through Southeast Asia to Hormuz and the African coast; the voyages ended with imperial policy.' },
  { id: 'norse-atlantic', name: 'Norse North Atlantic', fromName: 'Bergen', toName: 'L’Anse aux Meadows', from: [60.39, 5.32], to: [51.6, -55.53], via: [[63.5, -19.0], [61.0, -45.0]], start: 870, end: 1050, detail: 'Settlers moved from Norway to Iceland, Greenland and a short-lived camp at L’Anse aux Meadows in Newfoundland.' },
  { id: 'hajj', name: 'Hajj road from Cairo', fromName: 'Cairo', toName: 'Mecca', from: [30.04, 31.24], to: [21.42, 39.83], via: [[29.5, 33.9]], start: 700, end: 1900, detail: 'Pilgrim caravans crossed Sinai and the Hejaz each year; the route also carried trade and scholarship.' },
  { id: 'portuguese-india', name: 'Portuguese sea route to India', fromName: 'Lisbon', toName: 'Calicut', from: [38.71, -9.14], to: [11.25, 75.78], via: [[14.9, -23.5], [-34.36, 18.47], [-15.0, 40.7], [-3.2, 40.1]], start: 1498, end: 1700, detail: 'Vasco da Gama’s fleet rounded the Cape and reached Calicut, opening a direct ocean link between Lisbon and Malabar.' },
  { id: 'spanish-main', name: 'Spanish Atlantic run', fromName: 'Seville', toName: 'Veracruz', from: [37.39, -5.98], to: [19.2, -96.1], via: [[28.1, -15.4]], start: 1520, end: 1700, detail: 'Convoys carried silver and goods between Seville and Veracruz under escort; the crossing tied American mines to European markets.' },
  { id: 'manila-galleon', name: 'Manila galleon', fromName: 'Acapulco', toName: 'Manila', from: [16.85, -99.9], to: [14.6, 120.98], via: [[13.44, 144.79]], start: 1565, end: 1815, detail: 'One or two ships a year crossed the Pacific between Acapulco and Manila, exchanging American silver for Asian goods.' },
  { id: 'grand-trunk', name: 'Grand Trunk Road', fromName: 'Kabul', toName: 'Sonargaon', from: [34.53, 69.17], to: [23.81, 90.41], start: -300, end: 1800, detail: 'The road across northern India from Kabul toward Bengal was rebuilt by successive empires and remained a main artery.' },
  { id: 'cape-route', name: 'Cape route to Batavia', fromName: 'Cape Town', toName: 'Batavia', from: [-33.92, 18.42], to: [-6.2, 106.82], via: [[-38.0, 55.0], [-30.0, 95.0]], start: 1652, end: 1850, detail: 'Dutch ships called at Cape Town for supplies on the long run to Batavia, carrying spices, textiles and people.' },
  { id: 'steam-atlantic', name: 'Steam across the Atlantic', fromName: 'Liverpool', toName: 'New York', from: [53.4, -3.0], to: [40.7, -74.0], start: 1840, end: 1950, detail: 'Regular steam crossings cut the Atlantic passage from weeks to days and moved mail, emigrants and freight on schedule.' },
  { id: 'first-railroad', name: 'First transcontinental railroad', fromName: 'Omaha', toName: 'Sacramento', from: [41.26, -95.93], to: [38.58, -121.49], start: 1869, end: 1960, detail: 'The line joined at Promontory Summit in 1869, linking the Missouri valley to California by rail.' },
]

const EVENTS: AtlasEvent[] = [
  { id: 'ur', year: -3000, title: 'Cities rise beside the Tigris and Euphrates', place: 'Southern Mesopotamia', category: 'Civilizations', detail: 'Early city life took shape in a network of communities between the great rivers.', lat: 31.3, lon: 45.6 },
  { id: 'silk-road', year: -130, title: 'A route opens across Central Asia', place: 'Chang’an to the western oases', category: 'Routes', detail: 'Diplomatic journeys helped connect older regional trade routes across Eurasia.', lat: 39.9, lon: 116.4 },
  { id: 'ashoka', year: -268, title: 'Ashoka becomes Mauryan emperor', place: 'Pataliputra', category: 'Civilizations', detail: 'The Mauryan court at Pataliputra governed a large and diverse South Asian empire.', lat: 25.6, lon: 85.1 },
  { id: 'alexandria', year: -250, title: 'Alexandria gathers scholars and navigators', place: 'Egypt', category: 'Ideas', detail: 'The city became a major center of learning in the Hellenistic Mediterranean.', lat: 31.2, lon: 29.9 },
  { id: 'roman', year: 117, title: 'Rome reaches its greatest territorial extent', place: 'Mediterranean world', category: 'Civilizations', detail: 'At the start of Hadrian’s reign, Roman rule stretched from Britain to the Near East.', lat: 41.9, lon: 12.5 },
  { id: 'baghdad', year: 830, title: 'A center of translation and study flourishes', place: 'Baghdad', category: 'Ideas', detail: 'Scholars in Abbasid Baghdad translated, debated and extended work from many traditions.', lat: 33.3, lon: 44.4 },
  { id: 'angkor', year: 1150, title: 'Angkor’s temple city reaches a high point', place: 'Khmer Empire', category: 'Civilizations', detail: 'A vast urban and water-management landscape supported the Khmer capital region.', lat: 13.4, lon: 103.9 },
  { id: 'timbuktu', year: 1324, title: 'A famous pilgrimage crosses the Sahara', place: 'Mali and the western Sahel', category: 'People', detail: 'Mansa Musa’s pilgrimage brought attention to Mali’s wealth and trans-Saharan connections.', lat: 16.8, lon: -3.0 },
  { id: 'samarkand', year: 1404, title: 'Samarkand becomes a Timurid capital', place: 'Central Asia', category: 'Ideas', detail: 'Craft, architecture and astronomy thrived at a crossroads linking many regions.', lat: 39.7, lon: 66.9 },
  { id: 'cusco', year: 1450, title: 'The Inca build from a highland capital', place: 'Cusco, Andes', category: 'Civilizations', detail: 'A road system and local alliances connected the Inca heartland across the Andes.', lat: -13.5, lon: -71.97 },
  { id: 'printing', year: 1455, title: 'Movable type changes European bookmaking', place: 'Mainz', category: 'Ideas', detail: 'The spread of printing reshaped how texts could be produced and circulated.', lat: 50.0, lon: 8.3 },
  { id: 'magellan', year: 1522, title: 'A circumnavigation is completed', place: 'Indian and Pacific oceans', category: 'Routes', detail: 'The expedition that began with Ferdinand Magellan returned under Juan Sebastián Elcano.', lat: -33.9, lon: 18.4 },
  { id: 'steam', year: 1769, title: 'A new era of steam power begins', place: 'Britain', category: 'Ideas', detail: 'Improved steam engines helped transform industry, transport and urban life.', lat: 53.5, lon: -2.2 },
  { id: 'indus', year: -2600, title: 'Planned cities appear in the Indus valley', place: 'Mohenjo-daro and Harappa', category: 'Civilizations', detail: 'Grid streets, covered drains and standardised bricks show urban planning across a wide region.', lat: 27.33, lon: 68.14 },
  { id: 'anyang', year: -1250, title: 'Shang kings rule from Anyang', place: 'Yellow River valley', category: 'Civilizations', detail: 'Bronze casting and the earliest Chinese writing come from the Shang capital region.', lat: 36.1, lon: 114.3 },
  { id: 'olympia', year: -776, title: 'The first recorded Olympic victors', place: 'Olympia, Greece', category: 'People', detail: 'A victor list begins here, though the sanctuary and its games were already old.', lat: 37.64, lon: 21.63 },
  { id: 'persepolis', year: -518, title: 'Persepolis becomes an Achaemenid capital', place: 'Fars, Iran', category: 'Civilizations', detail: 'Darius I began a palace complex that drew tribute and craftspeople from across the empire.', lat: 29.94, lon: 52.89 },
  { id: 'paper', year: 105, title: 'Papermaking reaches the Han court', place: 'Luoyang', category: 'Ideas', detail: 'Cai Lun is credited with refining a papermaking process; coarser paper already existed.', lat: 34.62, lon: 112.45 },
  { id: 'changan', year: 700, title: 'Chang’an becomes the largest city on earth', place: 'Tang China', category: 'Civilizations', detail: 'A grid of walled wards housed a million people and traders from across Asia.', lat: 34.27, lon: 108.9 },
  { id: 'vinland', year: 1000, title: 'Norse sailors reach North America', place: 'L’Anse aux Meadows', category: 'Routes', detail: 'A short-lived camp in Newfoundland is the only confirmed Norse site outside Greenland.', lat: 51.6, lon: -55.53 },
  { id: 'tenochtitlan', year: 1325, title: 'Tenochtitlan is founded on an island', place: 'Lake Texcoco', category: 'Civilizations', detail: 'Causeways and floating gardens turned a marsh island into the Aztec capital.', lat: 19.43, lon: -99.13 },
  { id: 'zimbabwe', year: 1350, title: 'Great Zimbabwe’s stone walls rise', place: 'Southern Africa', category: 'Civilizations', detail: 'Mortarless granite walls enclosed a royal centre trading gold and ivory to the coast.', lat: -20.27, lon: 30.93 },
  { id: 'principia', year: 1687, title: 'Newton publishes the Principia', place: 'London', category: 'Ideas', detail: 'Edmond Halley paid for the printing of a book that set out laws of motion and gravitation.', lat: 51.51, lon: -0.13 },
  { id: 'underground', year: 1863, title: 'The first underground railway opens', place: 'London', category: 'Routes', detail: 'Steam trains ran in shallow tunnels dug by cut-and-cover beneath the Edgware Road.', lat: 51.52, lon: -0.16 },
  { id: 'kittyhawk', year: 1903, title: 'A powered aeroplane flies at Kitty Hawk', place: 'North Carolina', category: 'Ideas', detail: 'The Wright brothers made four flights that morning; the longest lasted under a minute.', lat: 36.02, lon: -75.67 },
  { id: 'arpanet', year: 1969, title: 'The first ARPANET message is sent', place: 'UCLA to Stanford', category: 'Routes', detail: 'The link dropped after two letters, but the network that became the internet was running.', lat: 34.07, lon: -118.44 },
  { id: 'web', year: 1991, title: 'The first website goes live', place: 'CERN, Geneva', category: 'Ideas', detail: 'Berners-Lee published a page explaining the web from a NeXT computer at CERN.', lat: 46.23, lon: 6.05 },
  { id: 'present', year: 2022, title: 'One connected, changing world', place: 'Earth', category: 'People', detail: 'Explore the eras, journeys and ideas that shape a shared planetary story.', lat: 0, lon: 0 },
]

function polygonsOf(geometry: GeoGeometry): GeoPolygon[] {
  return geometry.type === 'Polygon' ? [geometry.coordinates as GeoPolygon] : geometry.coordinates as GeoPolygon[]
}

function labelPoint(feature: AtlasFeature<CountryProperties | HistoryProperties>): MapPoint {
  const rings = polygonsOf(feature.geometry).map(polygon => unwrapRing(polygon[0] ?? [])).filter(ring => ring.length > 2)
  const largest = rings.sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0]
  if (!largest) return { lat: 0, lon: 0 }
  const area = ringArea(largest)
  if (Math.abs(area) < 1e-8) return { lat: largest.reduce((sum, [, lat]) => sum + lat, 0) / largest.length, lon: largest.reduce((sum, [lon]) => sum + lon, 0) / largest.length }
  let x = 0, y = 0
  for (let i = 0, j = largest.length - 1; i < largest.length; j = i++) {
    const cross = largest[j][0] * largest[i][1] - largest[i][0] * largest[j][1]
    x += (largest[j][0] + largest[i][0]) * cross
    y += (largest[j][1] + largest[i][1]) * cross
  }
  return { lat: y / (6 * area), lon: ((x / (6 * area) + 540) % 360) - 180 }
}
function ringArea(ring: GeoRing) {
  let area = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  return area / 2
}
function labelWidth(name: string, kind: LabelKind, scale: number) {
  const isCountry = kind === 'country'
  const maxWidth = isCountry ? 0.82 : 0.6
  return Math.min(maxWidth, Math.max(0.2, name.length * (isCountry ? 0.018 : 0.016))) * scale
}
// The globe radius is 1.6 world units, so one world unit spans 360 / (2π·1.6)
// degrees of surface.
const DEGREES_PER_WORLD_UNIT = 360 / (2 * Math.PI * 1.6)
function spacedLabels(candidates: GlobeLabel[], maxLabels: number, separationDegrees: number, widthOf?: (label: GlobeLabel) => number) {
  const result: GlobeLabel[] = []
  const halfWidth = (label: GlobeLabel) => widthOf ? widthOf(label) * DEGREES_PER_WORLD_UNIT * 0.4 : 0
  for (const label of candidates.sort((a, b) => b.area - a.area)) {
    const nearby = result.some(other => labelsWithin(label, other, Math.max(separationDegrees, halfWidth(label) + halfWidth(other))))
    if (!nearby) result.push(label)
    if (result.length >= maxLabels) break
  }
  return result
}
function labelsWithin(a: MapPoint, b: MapPoint, separationDegrees: number) {
  const meanLatitude = (a.lat + b.lat) * Math.PI / 360
  const longitudeDelta = ((a.lon - b.lon + 540) % 360) - 180
  const dx = longitudeDelta * Math.cos(meanLatitude)
  return Math.hypot(dx, a.lat - b.lat) < separationDegrees
}

function polityColor(name: string, alpha: number, lightness = 49) {
  let hash = 2166136261
  for (const char of name) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  const value = hash >>> 0
  // Paper and ink: polities differ by tone, never by hue, so the globe reads
  // as one engraved plate instead of a second colour scheme.
  const tone = Math.min(88, Math.max(18, lightness + ((value >>> 8) % 14) - 7))
  return `hsla(0, 0%, ${tone}%, ${alpha})`
}

function unwrapRing(ring: GeoRing, reference?: number) {
  if (!ring.length) return [] as GeoPosition[]
  const result: GeoPosition[] = []
  let previous = ring[0][0]
  let offset = reference === undefined ? 0 : 360 * Math.round((reference - previous) / 360)
  result.push([previous + offset, ring[0][1]])
  for (const [rawLon, lat] of ring.slice(1)) {
    let lon = rawLon + offset
    while (lon - previous > 180) { lon -= 360; offset -= 360 }
    while (lon - previous < -180) { lon += 360; offset += 360 }
    result.push([lon, lat])
    previous = lon
  }
  return result
}

function drawFeature(ctx: CanvasRenderingContext2D, feature: AtlasFeature<unknown>, fill: string, stroke: string, lineWidth: number, width: number, height: number) {
  const xy = ([lon, lat]: GeoPosition): [number, number] => [(lon + 180) / 360 * width, (90 - lat) / 180 * height]
  for (const polygon of polygonsOf(feature.geometry)) {
    if (!polygon[0]?.length) continue
    const outer = unwrapRing(polygon[0])
    const center = outer.reduce((sum, point) => sum + point[0], 0) / Math.max(1, outer.length)
    const rings = [outer, ...polygon.slice(1).map(ring => unwrapRing(ring, center))]
    const { min, max } = outer.reduce((bounds, point) => ({ min: Math.min(bounds.min, point[0]), max: Math.max(bounds.max, point[0]) }), { min: Infinity, max: -Infinity })
    const shifts = [0, ...(min < -180 ? [360] : []), ...(max > 180 ? [-360] : [])]
    for (const shift of shifts) {
      ctx.beginPath()
      for (const ring of rings) {
        ring.forEach((point, index) => {
          const [x, y] = xy([point[0] + shift, point[1]])
          if (!index) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        })
        ctx.closePath()
      }
      if (fill !== 'transparent') { ctx.fillStyle = fill; ctx.fill('evenodd') }
      if (stroke !== 'transparent' && lineWidth > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke() }
    }
  }
}

function makeEarthTexture(countries: AtlasFeature<CountryProperties>[], historical: AtlasFeature<HistoryProperties>[], selectedCountry: string | undefined, selectedAuthorities: AtlasFeature<HistoryProperties>[], year: number, maxAnisotropy: number, textureWidth: number, lineFactor = 1) {
  const canvas = document.createElement('canvas')
  // 4K keeps coastlines, small polities and border lines readable when the
  // camera moves close to the surface. The texture is rebuilt only when the
  // selected snapshot changes, not on every orbit frame.
  canvas.width = textureWidth
  canvas.height = textureWidth / 2
  // Line widths are painted in texture pixels, so a texture that looks right
  // from space turns into heavy ink when the camera reaches the surface. Close
  // views are rebuilt with thinner strokes instead of trying to serve both.
  const lineScale = canvas.width / 2048 * lineFactor
  const highDetail = textureWidth >= 4096
  const ctx = canvas.getContext('2d')!
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const ocean = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  ocean.addColorStop(0, '#fbf8f1')
  ocean.addColorStop(0.5, '#f5f1e8')
  ocean.addColorStop(1, '#fffdf8')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const xy = ([lon, lat]: [number, number]): [number, number] => [(lon + 180) / 360 * canvas.width, (90 - lat) / 180 * canvas.height]
  ctx.lineWidth = lineScale
  const gridStep = highDetail ? 10 : 15
  for (let lat = -75; lat <= 75; lat += gridStep) {
    ctx.beginPath()
    for (let lon = -180; lon <= 180; lon += 2) {
      const [x, y] = xy([lon, lat])
      if (lon === -180) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = lat === 0 ? 'rgba(23, 19, 15, .2)' : 'rgba(23, 19, 15, .08)'
    ctx.stroke()
  }
  for (let lon = -165; lon <= 180; lon += gridStep) {
    ctx.beginPath()
    for (let lat = -89; lat <= 89; lat += 2) {
      const [x, y] = xy([lon, lat])
      if (lat === -89) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = lon === 0 ? 'rgba(23, 19, 15, .2)' : 'rgba(23, 19, 15, .08)'
    ctx.stroke()
  }

  // Keep present-day land outlines subtle and global; stronger land/ocean
  // contrast makes coasts readable without leaking current borders into past eras.
  // A soft offset shadow gives land a little relief, then a real coastline
  // stroke keeps every small island legible instead of a flat colour wash.
  countries.forEach(feature => drawFeature(ctx, feature, 'rgba(23, 19, 15, .07)', 'transparent', 0, canvas.width, canvas.height))
  countries.forEach(feature => drawFeature(ctx, feature, '#e6dcc6', 'rgba(23, 19, 15, .45)', 0.62 * lineScale, canvas.width, canvas.height))
  // High-detail views keep a faint modern geography reference in unmapped
  // areas. Historical polities are painted over this layer, so their borders
  // remain authoritative wherever the source has coverage.
  if (highDetail && year < 2022) countries.forEach(feature => drawFeature(ctx, feature, 'transparent', 'rgba(23, 19, 15, .28)', .55 * lineScale, canvas.width, canvas.height))
  // The modern snapshot is already fully covered by its own borders, so its
  // states get a light wash; past centuries keep the darker engraved polities.
  const modern = year >= 2022
  historical.forEach(feature => {
    const fill = modern ? polityColor(feature.properties.name, .3, 82) : polityColor(feature.properties.name, .82, 52)
    const stroke = modern ? polityColor(feature.properties.name, .7, 52) : polityColor(feature.properties.name, .95, 30)
    drawFeature(ctx, feature, fill, stroke, (modern ? 0.5 : 0.6) * lineScale, canvas.width, canvas.height)
    if (highDetail) drawFeature(ctx, feature, 'transparent', 'rgba(255, 255, 255, .16)', .55 * lineScale, canvas.width, canvas.height)
  })
  if (year >= 2022) countries.forEach(feature => drawFeature(ctx, feature, 'transparent', 'rgba(23, 19, 15, .6)', .8 * lineScale, canvas.width, canvas.height))
  selectedAuthorities.forEach(feature => drawFeature(ctx, feature, 'rgba(23, 19, 15, .18)', '#17130f', 1.5 * lineScale, canvas.width, canvas.height))
  if (selectedCountry && year >= 2022) {
    const selected = countries.find(feature => feature.properties.name === selectedCountry)
    if (selected) drawFeature(ctx, selected, 'rgba(23, 19, 15, .2)', 'rgba(142, 72, 190, .95)', 2.8 * lineScale, canvas.width, canvas.height)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAnisotropy
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function pointInRing(point: MapPoint, ring: GeoRing) {
  const continuous = unwrapRing(ring, point.lon)
  if (!continuous.length) return false
  const centerLongitude = continuous.reduce((sum, [lon]) => sum + lon, 0) / continuous.length
  const queryLongitude = point.lon + 360 * Math.round((centerLongitude - point.lon) / 360)
  let inside = false
  for (let i = 0, j = continuous.length - 1; i < continuous.length; j = i++) {
    const xi = continuous[i][0]
    const xj = continuous[j][0]
    const yi = continuous[i][1]
    const yj = continuous[j][1]
    const crosses = (yi > point.lat) !== (yj > point.lat) && queryLongitude < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi
    if (crosses) inside = !inside
  }
  return inside
}

function featureContainsPoint(feature: AtlasFeature<unknown>, point: MapPoint) {
  return polygonsOf(feature.geometry).some(polygon => polygon.length > 0 && pointInRing(point, polygon[0]) && !polygon.slice(1).some(hole => pointInRing(point, hole)))
}

function findAuthorities(features: AtlasFeature<HistoryProperties>[], point: MapPoint, year: number) {
  const found = features.filter(feature => feature.properties.from <= year && feature.properties.to >= year && featureContainsPoint(feature, point))
  const unique = [...new Map(found.map(feature => [feature.properties.name, feature])).values()]
  return unique.sort((a, b) => a.properties.area - b.properties.area).slice(0, 4)
}

function latLon(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * Math.PI / 180
  const theta = (lon + 180) * Math.PI / 180
  return new THREE.Vector3(-radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta))
}

function Globe({ events, warMarkers, journeys, selectedJourneyId, labels, lowMotion, isPlaying, countries, historical, selectedCountry, selectedAuthorities, selectedPoint, focusPoint, selectedWarId, selectedWarKey, year, zoomCommand, rotateCommand, initialSpin, spinRef, initialDistance, onKeyboardFocus, onRotation, onSelectLocation, onSelectWar, onGestureLearned, onCloseZoom, onViewDistance }: {
  events: AtlasEvent[]
  warMarkers: WarFeature[]
  journeys: Journey[]
  selectedJourneyId?: string
  labels: boolean
  lowMotion: boolean
  isPlaying: boolean
  countries: AtlasFeature<CountryProperties>[]
  historical: AtlasFeature<HistoryProperties>[]
  selectedCountry?: string
  selectedAuthorities: AtlasFeature<HistoryProperties>[]
  selectedPoint?: MapPoint
  focusPoint?: MapPoint
  selectedWarId?: string
  selectedWarKey?: string
  year: number
  zoomCommand: ZoomCommand | null
  rotateCommand: RotateCommand | null
  onKeyboardFocus: (focused: boolean) => void
  initialSpin: { x: number; y: number }
  spinRef: { current: { x: number; y: number } }
  onRotation: (spin: { x: number; y: number }) => void
  onSelectLocation: (point: MapPoint) => void
  onSelectWar: (war: WarFeature) => void
  onGestureLearned: () => void
  onCloseZoom: () => void
  initialDistance: number
  onViewDistance: (distance: number) => void
}) {
  const world = useRef<THREE.Group>(null)
  const { gl, camera } = useThree()
  const maxAnisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy())
  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  // Playback favours a fast 2K redraw; the paused view uses the largest
  // practical texture the GPU supports, up to 8K, for close-up coastlines and
  // small polity borders. Lower-memory devices stay at 4K.
  // Phones and tablets keep 4K: an 8K canvas plus its mip chain is ~180 MB of
  // GPU memory, which is not worth the detail on a small screen.
  const lowPowerDevice = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700
  // 6144 was the sharpest plate whose repaint stays near a second. The extra
  // pixels of an 8K plate are already upscaled on screen at the closest zoom,
  // so they cost half a second of main thread without adding visible detail.
  const detailTextureWidth = Math.min(6144, gl.capabilities.maxTextureSize, deviceMemory >= 4 && !lowPowerDevice ? 6144 : 4096)
  // Playback changes the map every few hundred milliseconds, so it keeps a
  // mid-resolution texture; a paused view gets the sharpest one the GPU takes.
  useEffect(() => {
    gl.domElement.setAttribute('role', 'img')
    gl.domElement.tabIndex = 0
    gl.domElement.setAttribute('aria-label', `Interactive globe showing the political map for ${formatYear(year)}. Use the year controls or the arrow keys to move through time, hold shift with the arrow keys to turn the globe, and use the journey list to follow a route.`)
  }, [gl, year])

  // Start on Europe, Africa and western Asia, where the historical coverage is
  // densest, instead of hiding most recorded polities around the far side.
  const spin = useRef({ ...initialSpin })
  const drag = useRef<{ id: number; x: number; y: number; startX: number; startY: number; lastTime: number; moved: boolean } | null>(null)
  const rotationVelocity = useRef({ x: 0, y: 0 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ distance: number; zoom: number } | null>(null)
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null)
  const doubleTapPointer = useRef<number | null>(null)
  const suppressClickUntil = useRef(0)
  const distance = useRef(initialDistance)
  const [zoomBand, setZoomBand] = useState(zoomBandForDistance(initialDistance))
  // Repainting the texture costs a second or two, so the close-up line weight
  // is only switched in once the camera has settled at that range. Otherwise a
  // single zoom gesture would stop the main thread twice on the way down.
  const [settledBand, setSettledBand] = useState(zoomBand)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettledBand(zoomBand), 260)
    return () => window.clearTimeout(timer)
  }, [zoomBand])
  const lineFactor = settledBand === 2 ? 0.35 : 1
  // The 8K plate costs about two seconds to paint, so it is only built once the
  // camera is close enough to read individual coastlines. Orbit and year-step
  // views use the 4K plate, which has four times fewer pixels to paint.
  const textureWidth = isPlaying ? 4096 : settledBand === 2 ? detailTextureWidth : 4096
  useEffect(() => {
    gl.domElement.dataset.atlasDistance = initialDistance.toFixed(2)
    gl.domElement.dataset.atlasLongitude = initialSpin.y.toFixed(3)
    gl.domElement.dataset.atlasLineFactor = String(lineFactor)
    gl.domElement.dataset.atlasTextureWidth = String(textureWidth)
    gl.domElement.dataset.atlasDetail = textureWidth >= 4096 ? 'high' : 'playback'
  }, [gl, initialSpin, lineFactor, textureWidth])
  const texture = useMemo(() => makeEarthTexture(countries, historical, selectedCountry, selectedAuthorities, year, maxAnisotropy, textureWidth, lineFactor), [countries, historical, selectedAuthorities, selectedCountry, lineFactor, year, maxAnisotropy, textureWidth])
  // Label density follows the actual camera distance inside the close band, so
  // zooming right in makes room for many more city names.
  const [viewDistance, setViewDistance] = useState(initialDistance)
  const reportedDistance = useRef(initialDistance)
  const [gazetteer, setGazetteer] = useState<{ cities: GazetteerCity[]; landmarks: GazetteerLandmark[] }>({ cities: [], landmarks: [] })
  const [gazetteerLoaded, setGazetteerLoaded] = useState(false)
  // Keep the grouped war footprints during playback, but suspend tens of
  // thousands of individual clickable dots until the viewer pauses.
  const visibleWarMarkers = isPlaying ? EMPTY_WARS : warMarkers
  const warMarkerMesh = useMemo(() => {
    const geometry = new THREE.SphereGeometry(1, 8, 6)
    const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.86, toneMapped: false })
    const mesh = new THREE.InstancedMesh(geometry, material, visibleWarMarkers.length)
    const marker = new THREE.Object3D()
    const color = new THREE.Color()
    visibleWarMarkers.forEach((feature, index) => {
      const war = feature.properties
      marker.position.copy(latLon(war.lat, war.lon, 1.624))
      const isUcdp = war.source.startsWith('UCDP')
      const magnitude = Math.min(isUcdp ? 0.003 : 0.005, Math.log10((war.eventCount ?? 1) + 1) * (isUcdp ? 0.0009 : 0.0014))
      const radius = ((isUcdp ? 0.0065 : 0.014) + magnitude) * (war.id === selectedWarId || `${war.source}:${war.war || war.title}` === selectedWarKey ? 1.6 : 1)
      marker.scale.setScalar(radius * (zoomBand === 2 ? Math.max(0.28, viewDistance / DEFAULT_GLOBE_DISTANCE) : 1))
      marker.updateMatrix()
      mesh.setMatrixAt(index, marker.matrix)
      const markerColor = war.id === selectedWarId ? '#17130f' : `${war.source}:${war.war || war.title}` === selectedWarKey ? '#17130f' : war.source.startsWith('UCDP') ? '#4a443c' : '#7c7367'
      mesh.setColorAt(index, color.set(markerColor))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
    return mesh
  }, [selectedWarId, selectedWarKey, viewDistance, visibleWarMarkers, zoomBand])
  const warRegions = useMemo(() => groupWarRegions(warMarkers), [warMarkers])
  // 0 at the far edge of the close band, 1 at the closest allowed zoom.
  const closeProgress = zoomBand === 2 ? THREE.MathUtils.clamp((2.85 - viewDistance) / (2.85 - MIN_GLOBE_DISTANCE), 0, 1) : 0
  // Sprites are positioned in world space, so shrinking them as the camera
  // approaches keeps names a readable, map-like size instead of billboards.
  const labelScale = zoomBand === 2 ? THREE.MathUtils.clamp(viewDistance / DEFAULT_GLOBE_DISTANCE, 0.45, 1) : zoomBand === 1 ? 0.8 : 1
  // The selected-place dot is world sized, so it would grow into a boulder at
  // close range; keep it roughly constant on screen instead.
  const markerScale = zoomBand === 2 ? THREE.MathUtils.clamp(viewDistance / DEFAULT_GLOBE_DISTANCE, 0.4, 1) : 1
  const labelWidthDegrees = (label: GlobeLabel) => labelWidth(label.name, label.kind === 'city' || label.kind === 'landmark' ? label.kind : 'country', labelScale)
  const globeLabels = useMemo(() => {
    const source: GlobeLabel[] = year >= 2022
      ? countries.map(feature => ({ ...labelPoint(feature), name: feature.properties.name, area: largestFeatureArea(feature), href: `https://en.wikipedia.org/wiki/${encodeURIComponent(feature.properties.name.replaceAll(' ', '_'))}` }))
      : historical.filter(feature => feature.properties.name && !feature.properties.name.startsWith('(')).map(feature => ({ ...labelPoint(feature), name: feature.properties.name, area: feature.properties.area, href: feature.properties.wiki ? `https://en.wikipedia.org/wiki/${encodeURIComponent(feature.properties.wiki.replaceAll(' ', '_'))}` : feature.properties.wikidata ? `https://www.wikidata.org/wiki/${encodeURIComponent(feature.properties.wikidata)}` : '' })).filter(label => label.href)
    const largestByName = new Map<string, GlobeLabel>()
    source.forEach(label => { const current = largestByName.get(label.name); if (!current || label.area > current.area) largestByName.set(label.name, label) })
    // Close views get a denser label field so small countries and polities
    // become readable instead of remaining hidden behind a fixed world-view set.
    // Close zoom hands the surface over to cities, so country names thin out.
    const maxLabels = zoomBand === 2 ? Math.round(170 - closeProgress * 80) : zoomBand === 1 ? (year >= 2022 ? 240 : 200) : (year >= 2022 ? 190 : 130)
    const separation = zoomBand === 2 ? 1.7 + closeProgress * 0.5 : zoomBand === 1 ? 3.2 : 6.4
    return spacedLabels([...largestByName.values()], maxLabels, separation, labelWidthDegrees)
  }, [closeProgress, countries, historical, year, zoomBand, labelWidthDegrees])
  // The gazetteer is intentionally lazy: city and landmark labels only enter
  // the scene once the viewer reaches the closest zoom band.
  useEffect(() => {
    if (zoomBand !== 2 || gazetteerLoaded) return
    const controller = new AbortController()
    Promise.all([
      loadCompressedAtlasData<GazetteerCities>('/atlas/gazetteer-cities.json.gz', controller.signal),
      loadCompressedAtlasData<GazetteerLandmarks>('/atlas/gazetteer-landmarks.json.gz', controller.signal),
    ]).then(([cities, landmarks]) => {
      if (controller.signal.aborted) return
      setGazetteer({ cities: cities.cities, landmarks: landmarks.landmarks })
      setGazetteerLoaded(true)
    }).catch(error => {
      if (error.name !== 'AbortError') console.warn('Close-zoom place labels could not be loaded.', error)
    })
    return () => controller.abort()
  }, [gazetteerLoaded, zoomBand])
  const closeZoomLabels = useMemo(() => {
    if (zoomBand !== 2 || !labels) return { cities: [] as GlobeLabel[], landmarks: [] as GlobeLabel[] }
    const landmarks = spacedLabels(gazetteer.landmarks.map(landmark => ({
      name: landmark.name, lat: landmark.lat, lon: landmark.lon,
      href: `https://www.wikidata.org/wiki/${encodeURIComponent(landmark.wikidata)}`,
      area: landmark.sitelinks, kind: 'landmark' as const,
    })), 60 + Math.round(closeProgress * 30), 0.9, labelWidthDegrees)
    return { cities: [] as GlobeLabel[], landmarks }
  }, [closeProgress, gazetteer.landmarks, labels, labelWidthDegrees, zoomBand])

  // City names are chosen from what is actually on screen, not from a global
  // top-N list: otherwise a close view of one region keeps the names of cities
  // on the far side of the planet.
  const cityPool = useMemo(() => gazetteer.cities.map(city => ({ city, point: latLon(city.lat, city.lon, 1) })), [gazetteer.cities])
  const [cityLabels, setCityLabels] = useState<GlobeLabel[]>([])
  const lastCityLabelAt = useRef(0)
  const cityLabelSignature = useRef('')
  useEffect(() => { gl.domElement.dataset.atlasCityLabels = String(cityLabels.length) }, [cityLabels, gl])
  const warRegionMesh = useMemo(() => {
    const geometry = new THREE.CircleGeometry(1, 28)
    const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    const mesh = new THREE.InstancedMesh(geometry, material, warRegions.length)
    const marker = new THREE.Object3D()
    const color = new THREE.Color()
    warRegions.forEach((region, index) => {
      const normal = latLon(region.lat, region.lon, 1).normalize()
      const selected = `${region.source}:${region.name}` === selectedWarKey
      const size = Math.min(0.075, 0.028 + Math.log2(region.count + 1) * 0.006) * (selected ? 1.25 : 1) * (zoomBand === 2 ? Math.max(0.42, viewDistance / DEFAULT_GLOBE_DISTANCE) : 1)
      marker.position.copy(normal.clone().multiplyScalar(1.608))
      marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal)
      marker.scale.set(size, size * 0.78, 1)
      marker.updateMatrix()
      mesh.setMatrixAt(index, marker.matrix)
      color.set(selected ? '#17130f' : region.source.startsWith('UCDP') ? '#17130f' : '#7c7367')
      mesh.setColorAt(index, color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
    return mesh
  }, [selectedWarKey, viewDistance, warRegions, zoomBand])

  useEffect(() => () => texture.dispose(), [texture])
  useEffect(() => () => {
    warMarkerMesh.geometry.dispose()
    const material = warMarkerMesh.material
    if (Array.isArray(material)) material.forEach(item => item.dispose()); else material.dispose()
  }, [warMarkerMesh])
  useEffect(() => () => {
    warRegionMesh.geometry.dispose()
    const material = warRegionMesh.material
    if (Array.isArray(material)) material.forEach(item => item.dispose()); else material.dispose()
  }, [warRegionMesh])
  useEffect(() => {
    const canvas = gl.domElement
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      try { canvas.setPointerCapture(event.pointerId) } catch { /* Synthetic or already-released pointer. */ }
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (pointers.current.size === 2) {
        const [first, second] = [...pointers.current.values()]
        pinch.current = { distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)), zoom: distance.current }
        lastTap.current = null
        drag.current = null
        rotationVelocity.current = { x: 0, y: 0 }
        suppressClickUntil.current = performance.now() + 400
        return
      }
      if (pointers.current.size > 1 || drag.current) return
      if (event.pointerType !== 'mouse') {
        const now = performance.now()
        const previous = lastTap.current
        if (previous && now - previous.time <= DOUBLE_TAP_DELAY_MS && Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <= DOUBLE_TAP_DISTANCE_PX) {
          lastTap.current = null
          doubleTapPointer.current = event.pointerId
          onGestureLearned()
          distance.current = THREE.MathUtils.clamp(distance.current - DOUBLE_TAP_ZOOM_STEP, MIN_GLOBE_DISTANCE, MAX_GLOBE_DISTANCE)
          setZoomBand(zoomBandForDistance(distance.current))
          // The first tap may select a place; suppress the second tap's click
          // so a zoom gesture does not also move the detail panel.
          suppressClickUntil.current = now + 450
          rotationVelocity.current = { x: 0, y: 0 }
          drag.current = null
          return
        }
      }
      suppressClickUntil.current = 0
      rotationVelocity.current = { x: 0, y: 0 }
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, lastTime: event.timeStamp, moved: false }
    }
    const onMove = (event: PointerEvent) => {
      if (!pointers.current.has(event.pointerId)) return
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (pointers.current.size === 2 && pinch.current) {
        const [first, second] = [...pointers.current.values()]
        const nextDistance = Math.max(1, Math.hypot(first.x - second.x, first.y - second.y))
        if (Math.abs(nextDistance - pinch.current.distance) > 14) onGestureLearned()
        distance.current = THREE.MathUtils.clamp(pinch.current.zoom * pinch.current.distance / nextDistance, MIN_GLOBE_DISTANCE, MAX_GLOBE_DISTANCE)
        setZoomBand(zoomBandForDistance(distance.current))
        suppressClickUntil.current = performance.now() + 400
        return
      }
      if (!drag.current || drag.current.id !== event.pointerId) return
      const dx = event.clientX - drag.current.x
      const dy = event.clientY - drag.current.y
      if (Math.hypot(event.clientX - drag.current.startX, event.clientY - drag.current.startY) > 6) drag.current.moved = true
      const elapsed = Math.max(8, event.timeStamp - drag.current.lastTime)
      rotationVelocity.current.y = THREE.MathUtils.clamp(dx * 0.006 * 1000 / elapsed, -3, 3)
      rotationVelocity.current.x = THREE.MathUtils.clamp(dy * 0.005 * 1000 / elapsed, -2.5, 2.5)
      spin.current.y += dx * 0.006
      spin.current.x = THREE.MathUtils.clamp(spin.current.x + dy * 0.005, -1.0, 1.0)
      drag.current.x = event.clientX
      drag.current.y = event.clientY
      drag.current.lastTime = event.timeStamp
    }
    const onUp = (event: PointerEvent) => {
      const finishedDrag = drag.current?.id === event.pointerId ? drag.current : null
      pointers.current.delete(event.pointerId)
      if (pointers.current.size < 2) pinch.current = null
      if (doubleTapPointer.current === event.pointerId) {
        doubleTapPointer.current = null
        lastTap.current = null
        drag.current = null
        return
      }
      if (finishedDrag) {
        if (finishedDrag.moved) {
          suppressClickUntil.current = performance.now() + 350
          onRotation({ ...spin.current })
        }
        drag.current = null
      }
      if (event.pointerType === 'mouse' || pointers.current.size > 0 || finishedDrag?.moved) {
        if (finishedDrag?.moved) lastTap.current = null
        return
      }
      const now = performance.now()
      if (now < suppressClickUntil.current) {
        lastTap.current = null
        return
      }
      lastTap.current = { time: now, x: event.clientX, y: event.clientY }
    }
    const onWheel = (event: WheelEvent) => {
      distance.current = THREE.MathUtils.clamp(distance.current + event.deltaY * 0.003, MIN_GLOBE_DISTANCE, MAX_GLOBE_DISTANCE)
      setZoomBand(zoomBandForDistance(distance.current))
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
      pointers.current.clear()
      pinch.current = null
      lastTap.current = null
      doubleTapPointer.current = null
    }
  }, [gl, onGestureLearned])

  useEffect(() => {
    // A shared link may start at its own distance; the initial reset command
    // exists only to seed state, so it must not snap the camera back.
    if (!zoomCommand || zoomCommand.nonce === 0) return
    if (zoomCommand.kind === 'reset') {
      distance.current = DEFAULT_GLOBE_DISTANCE
      spin.current = { x: DEFAULT_TILT, y: DEFAULT_TURN }
      rotationVelocity.current = { x: 0, y: 0 }
      onRotation({ ...spin.current })
    } else {
      distance.current = THREE.MathUtils.clamp(distance.current + (zoomCommand.kind === 'in' ? -0.7 : 0.7), MIN_GLOBE_DISTANCE, MAX_GLOBE_DISTANCE)
    }
    setZoomBand(zoomBandForDistance(distance.current))
  }, [zoomCommand])

  useEffect(() => {
    if (!rotateCommand || rotateCommand.nonce === 0) return
    spin.current.y += rotateCommand.dx
    spin.current.x = THREE.MathUtils.clamp(spin.current.x + rotateCommand.dy, -1, 1)
    rotationVelocity.current = { x: 0, y: 0 }
    gl.domElement.dataset.atlasLongitude = spin.current.y.toFixed(3)
    onRotation({ ...spin.current })
  }, [gl, onRotation, rotateCommand])

  useEffect(() => {
    const element = gl.domElement
    const onFocus = () => onKeyboardFocus(true)
    const onBlur = () => onKeyboardFocus(false)
    element.addEventListener('focus', onFocus)
    element.addEventListener('blur', onBlur)
    return () => {
      element.removeEventListener('focus', onFocus)
      element.removeEventListener('blur', onBlur)
    }
  }, [gl, onKeyboardFocus])

  const closeZoomReached = useRef(false)
  useEffect(() => {
    if (zoomBand === 2 && labels && !closeZoomReached.current) {
      closeZoomReached.current = true
      onCloseZoom()
    } else if (zoomBand < 2) {
      closeZoomReached.current = false
    }
  }, [labels, onCloseZoom, zoomBand])

  useEffect(() => {
    const target = focusPoint ?? selectedPoint
    if (!target) return
    rotationVelocity.current = { x: 0, y: 0 }
    const point = latLon(target.lat, target.lon, 1)
    const targetY = Math.atan2(-point.x, point.z)
    const zAfterY = -point.x * Math.sin(targetY) + point.z * Math.cos(targetY)
    spin.current.x = Math.atan2(point.y, zAfterY)
    spin.current.y = targetY
  }, [focusPoint, selectedPoint])

  const routeObjects = useMemo(() => journeys.map(journey => {
    // Each leg is a great circle, so a sea route bends around the land it
    // actually sailed past instead of cutting straight over a continent.
    const stops: [number, number][] = [journey.from, ...(journey.via ?? []), journey.to]
    const legs = stops.length - 1
    const points: THREE.Vector3[] = []
    for (let leg = 0; leg < legs; leg++) {
      const a = latLon(stops[leg][0], stops[leg][1], 1.615)
      const b = latLon(stops[leg + 1][0], stops[leg + 1][1], 1.615)
      const steps = 24
      for (let i = leg === 0 ? 0 : 1; i <= steps; i++) {
        const t = i / steps
        const along = (leg + t) / legs
        const point = a.clone().lerp(b, t).normalize().multiplyScalar(1.61 + Math.sin(Math.PI * along) * 0.1)
        points.push(point)
      }
    }
    const selected = journey.id === selectedJourneyId
    // A THREE.Line is always one device pixel wide, which turns into a hairline
    // on a high-density screen. A thin tube keeps the route readable at any
    // pixel ratio and still tapers with the globe as the camera moves.
    const curve = new THREE.CatmullRomCurve3(points)
    const material = new THREE.MeshBasicMaterial({ color: selected ? '#17130f' : '#7c7367', transparent: true, opacity: selected ? 1 : 0.55 })
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 2), selected ? 0.0058 : 0.0042, 6, false), material)
    line.userData.journeyId = journey.id
    return line
  }), [journeys, selectedJourneyId])
  useEffect(() => () => {
    routeObjects.forEach(line => {
      line.geometry.dispose()
      ;(line.material as THREE.Material).dispose()
    })
  }, [routeObjects])

  useFrame((_, delta) => {
    if (world.current) {
      if (!drag.current) {
        const momentum = Math.hypot(rotationVelocity.current.x, rotationVelocity.current.y)
        if (!lowMotion && momentum > 0.02) {
          spin.current.x = THREE.MathUtils.clamp(spin.current.x + rotationVelocity.current.x * delta, -1.0, 1.0)
          spin.current.y += rotationVelocity.current.y * delta
          const friction = Math.exp(-4.2 * delta)
          rotationVelocity.current.x *= friction
          rotationVelocity.current.y *= friction
        } else {
          rotationVelocity.current = { x: 0, y: 0 }
          // Hold a selected location in view; idle auto-spin resumes after
          // the selection is cleared so users can inspect it without drift.
          if (!lowMotion && !selectedPoint && zoomBand === 0) spin.current.y += delta * 0.035
        }
      }
      spinRef.current.x = spin.current.x
      spinRef.current.y = spin.current.y
      world.current.rotation.x = THREE.MathUtils.damp(world.current.rotation.x, spin.current.x, 6, delta)
      world.current.rotation.y = THREE.MathUtils.damp(world.current.rotation.y, spin.current.y, 6, delta)
    }
    camera.position.z = THREE.MathUtils.damp(camera.position.z, distance.current, 5, delta)
    if (Math.abs(camera.position.z - reportedDistance.current) > 0.04) {
      reportedDistance.current = camera.position.z
      gl.domElement.dataset.atlasDistance = camera.position.z.toFixed(2)
      onViewDistance(camera.position.z)
      if (zoomBand === 2) setViewDistance(camera.position.z)
    }
    camera.lookAt(0, 0, 0)

    // Re-declutter city names against the current view a few times a second.
    // The whole gazetteer is projected onto the globe once; only the part
    // facing the camera is eligible, so panning reveals a new set of names.
    const settled = !drag.current && Math.hypot(rotationVelocity.current.x, rotationVelocity.current.y) < 0.01
    const now = performance.now()
    if (zoomBand === 2 && labels && settled && world.current && cityPool.length && now - lastCityLabelAt.current > 380) {
      lastCityLabelAt.current = now
      const cameraLocal = camera.position.clone().applyQuaternion(world.current.quaternion.clone().invert()).normalize()
      const horizon = 1.6 / Math.max(1.6, camera.position.length()) - 0.04
      const scale = THREE.MathUtils.clamp(camera.position.length() / DEFAULT_GLOBE_DISTANCE, 0.45, 1)
      const visible: GlobeLabel[] = []
      for (const entry of cityPool) {
        if (entry.point.dot(cameraLocal) < horizon) continue
        visible.push({
          name: entry.city.name, lat: entry.city.lat, lon: entry.city.lon,
          href: `https://www.geonames.org/${entry.city.geonameid}`,
          area: entry.city.population, kind: 'city',
        })
      }
      const blocked = [...globeLabels, ...closeZoomLabels.landmarks]
      const next = spacedLabels(visible, 280, 0.25, label => labelWidth(label.name, 'city', scale)).filter(city => {
        const cityHalf = labelWidth(city.name, 'city', scale) * DEGREES_PER_WORLD_UNIT * 0.4
        return !blocked.some(other => labelsWithin(city, other, cityHalf + labelWidth(other.name, other.kind === 'landmark' ? 'landmark' : 'country', labelScale) * DEGREES_PER_WORLD_UNIT * 0.4))
      })
      const signature = next.map(label => `${label.name}@${label.lat.toFixed(2)},${label.lon.toFixed(2)}`).join('|')
      if (signature !== cityLabelSignature.current) {
        cityLabelSignature.current = signature
        setCityLabels(next)
      }
    }
  })

  return <>
    <ambientLight intensity={0.85} />
    <directionalLight position={[-3, 3, 4]} intensity={1.25} color="#ffffff" />
    <pointLight position={[3, -2, -2]} intensity={0.7} color="#17130f" />
    <mesh scale={1.075}><sphereGeometry args={[1.65, 96, 96]} /><meshBasicMaterial color="#17130f" transparent opacity={0.09} side={THREE.BackSide} /></mesh>
    <group ref={world}>
      <mesh onClick={event => {
        if (performance.now() < suppressClickUntil.current) { event.stopPropagation(); return }
        if (!world.current) return
        const localPoint = world.current.worldToLocal(event.point.clone()).normalize()
        const lat = Math.asin(THREE.MathUtils.clamp(localPoint.y, -1, 1)) * 180 / Math.PI
        const rawLon = Math.atan2(localPoint.z, -localPoint.x) * 180 / Math.PI - 180
        onSelectLocation({ lat, lon: ((rawLon + 540) % 360) - 180 })
      }}>
        <sphereGeometry args={[1.6, 256, 192]} />
        <meshStandardMaterial map={texture} roughness={0.91} metalness={0.02} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.68, 0.006, 5, 240]} />
        <meshBasicMaterial color="#17130f" transparent opacity={0.5} />
      </mesh>
      {selectedPoint && <mesh position={latLon(selectedPoint.lat, selectedPoint.lon, 1.635)} scale={markerScale}>
        <sphereGeometry args={[0.028, 16, 12]} />
        <meshBasicMaterial color="#7c7367" />
      </mesh>}
      {zoomBand < 2 && <primitive object={warRegionMesh} onClick={event => {
        if (performance.now() < suppressClickUntil.current) { event.stopPropagation(); return }
        event.stopPropagation()
        const region = typeof event.instanceId === 'number' ? warRegions[event.instanceId] : undefined
        if (region) onSelectWar(region.representative)
      }} />}
      {!isPlaying && <primitive object={warMarkerMesh} onClick={event => {
        if (performance.now() < suppressClickUntil.current) { event.stopPropagation(); return }
        event.stopPropagation()
        const feature = typeof event.instanceId === 'number' ? warMarkers[event.instanceId] : undefined
        if (feature) onSelectWar(feature)
      }} />}
      {labels && zoomBand === 2 && gazetteer.cities.length > 0 && <CityDots cities={gazetteer.cities} />}
      {labels && globeLabels.map(label => <GlobeTextLabel key={`${label.name}-${label.href}`} label={label} scale={labelScale} />)}
      {cityLabels.map(label => <GlobeTextLabel key={`city-${label.href}`} label={label} scale={labelScale} kind="city" />)}
      {closeZoomLabels.landmarks.map(label => <GlobeTextLabel key={`landmark-${label.name}-${label.href}`} label={label} scale={labelScale} kind="landmark" />)}
      {routeObjects.map(line => <primitive object={line} key={line.userData.journeyId} />)}
      {labels && events.filter(event => event.year <= year).map(event => <mesh key={event.id} position={latLon(event.lat, event.lon, 1.625)}>
        <sphereGeometry args={[event.id === 'present' ? 0.026 : 0.018, 12, 10]} />
        <meshBasicMaterial color={event.category === 'Ideas' ? '#5b544a' : '#4a443c'} />
      </mesh>)}
    </group>
    <Stars />
  </>
}

function Stars() {
  const geometry = useMemo(() => {
    const positions = new Float32Array(420 * 3)
    let seed = 91425
    const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
    for (let i = 0; i < 420; i++) {
      const radius = 4.4 + random() * 4
      const a = random() * Math.PI * 2
      const z = random() * 2 - 1
      const s = Math.sqrt(1 - z * z)
      positions[i * 3] = radius * s * Math.cos(a)
      positions[i * 3 + 1] = radius * z
      positions[i * 3 + 2] = radius * s * Math.sin(a)
    }
    const stars = new THREE.BufferGeometry()
    stars.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return stars
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <points geometry={geometry}><pointsMaterial color="#5b544a" size={0.016} transparent opacity={0.67} sizeAttenuation depthWrite={false} /></points>
}

function largestFeatureArea(feature: AtlasFeature<CountryProperties>) {
  return Math.max(0, ...polygonsOf(feature.geometry).map(polygon => Math.abs(ringArea(unwrapRing(polygon[0] ?? [])))))
}

function CityDots({ cities }: { cities: GazetteerCity[] }) {
  const object = useMemo(() => {
    // One dot per gazetteer city, so places whose names lose the collision
    // pass are still visibly there when the camera is close.
    const geometry = new THREE.SphereGeometry(0.0022, 6, 5)
    const material = new THREE.MeshBasicMaterial({ color: '#4a443c', transparent: true, opacity: 0.62, depthWrite: false })
    const mesh = new THREE.InstancedMesh(geometry, material, cities.length)
    const marker = new THREE.Object3D()
    cities.forEach((city, index) => {
      marker.position.copy(latLon(city.lat, city.lon, 1.637))
      marker.updateMatrix()
      mesh.setMatrixAt(index, marker.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    return mesh
  }, [cities])
  useEffect(() => () => { object.geometry.dispose(); (object.material as THREE.Material).dispose() }, [object])
  return <primitive object={object} />
}

function GlobeTextLabel({ label, scale, kind = 'country' }: { label: GlobeLabel; scale: number; kind?: LabelKind }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    const isCountry = kind === 'country'
    canvas.width = isCountry ? 1024 : 640
    canvas.height = isCountry ? 128 : 88
    const context = canvas.getContext('2d')!
    const text = kind === 'landmark' ? `◆ ${label.name}` : label.name
    context.font = isCountry ? '700 66px Inter, Arial, sans-serif' : kind === 'landmark' ? 'italic 600 46px Georgia, serif' : '700 48px Inter, Arial, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineWidth = isCountry ? 7 : 8
    context.strokeStyle = 'rgba(255,255,255,.96)'
    context.strokeText(text, canvas.width / 2, canvas.height / 2, canvas.width - 24)
    context.fillStyle = isCountry ? '#17130f' : kind === 'landmark' ? '#6f6659' : '#3d372f'
    context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 24)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }, [kind, label.name])
  const material = useMemo(() => new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true, depthWrite: false, toneMapped: false }), [texture])
  useEffect(() => () => { texture.dispose(); material.dispose() }, [material, texture])
  const width = labelWidth(label.name, kind, scale)
  return <sprite position={latLon(label.lat, label.lon, kind === 'country' ? 1.635 : 1.64)} scale={[width, (kind === 'country' ? 0.08 : 0.058) * scale, 1]} material={material} onClick={event => { event.stopPropagation(); window.open(label.href, '_blank', 'noopener,noreferrer') }} />
}

function formatYear(year: number) { return year < 0 ? `${Math.abs(year).toLocaleString()} BC` : year === 0 ? '1 BC / 1 AD' : `${year.toLocaleString()} AD` }
function shiftYear(year: number, amount: number) {
  const astronomicalYear = year < 0 ? year + 1 : year
  const next = THREE.MathUtils.clamp(astronomicalYear + amount, -2999, 2022)
  return next <= 0 ? next - 1 : next
}
function wikidataYear(value?: { time?: string; precision?: number }) {
  if (!value?.time || (value.precision ?? 0) < 9) return undefined
  const match = value.time.match(/^([+-])(\d{1,})-/)
  if (!match) return undefined
  const astronomical = Number(match[2]) * (match[1] === '-' ? -1 : 1)
  return astronomical <= 0 ? astronomical - 1 : astronomical
}

type AtlasView = { year: number | null; lat: number | null; lon: number | null; distance: number | null; tilt: number | null; turn: number | null; journey: string | null }

// A shared view carries only what is needed to rebuild it: the year, the
// selected place and the camera distance. Everything else is derived.
function journeyMidpoint(journey: Journey): MapPoint {
  return { lat: (journey.from[0] + journey.to[0]) / 2, lon: (journey.from[1] + journey.to[1]) / 2 }
}

function readAtlasView(): AtlasView {
  const empty: AtlasView = { year: null, lat: null, lon: null, distance: null, tilt: null, turn: null, journey: null }
  if (typeof window === 'undefined') return empty
  const params = new URLSearchParams(window.location.search)
  const read = (key: string, min: number, max: number) => {
    const raw = params.get(key)
    if (raw === null || raw.trim() === '') return null
    const value = Number(raw)
    return Number.isFinite(value) ? THREE.MathUtils.clamp(value, min, max) : null
  }
  return {
    year: read('year', -2999, 2022),
    lat: read('lat', -85, 85),
    lon: read('lon', -180, 180),
    distance: read('z', MIN_GLOBE_DISTANCE, MAX_GLOBE_DISTANCE),
    tilt: read('tilt', -1, 1),
    turn: read('turn', -6.3, 6.3),
    journey: JOURNEYS.some(journey => journey.id === params.get('journey')) ? params.get('journey') : null,
  }
}

async function loadCompressedAtlasData<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal, cache: 'no-cache' })
  if (!response.ok) throw new Error(`Map data request failed (${response.status})`)
  if (response.headers.get('content-type')?.includes('text/html')) throw new Error('Map data file was not found at this URL.')
  const bytes = await response.arrayBuffer()
  const header = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 2))
  const isGzip = header[0] === 0x1f && header[1] === 0x8b
  if (!isGzip) return JSON.parse(new TextDecoder().decode(bytes)) as T
  if (!('DecompressionStream' in window)) throw new Error('This browser cannot open the compressed map layers.')
  const stream = new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip'))
  return await new Response(stream).json() as T
}

export default function Atlas() {
  const initialView = useRef<AtlasView | null>(null)
  if (!initialView.current) initialView.current = readAtlasView()
  const [year, setYear] = useState(initialView.current.year ?? 801)
  // One almanac fact for the selected era, cycled by hand. The index resets
  // whenever the timeline moves into a different era.
  const [almanacStep, setAlmanacStep] = useState(0)
  const almanacEra = useMemo(() => eraForYear(year), [year])
  const almanacFact = almanacEra ? almanacEra.facts[almanacStep % almanacEra.facts.length] : ''
  useEffect(() => { setAlmanacStep(0) }, [almanacEra?.id])
  const [mapYear, setMapYear] = useState(801)
  const [layer, setLayer] = useState<Layer>('All')
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<AtlasEvent>(EVENTS[5])
  const [playing, setPlaying] = useState(false)
  const [routes, setRoutes] = useState(true)
  const [selectedJourney, setSelectedJourney] = useState<string | null>(initialView.current.journey)
  const [journeyFocus, setJourneyFocus] = useState<MapPoint | null>(() => {
    const journey = JOURNEYS.find(item => item.id === initialView.current?.journey)
    return journey ? journeyMidpoint(journey) : null
  })
  const [labels, setLabels] = useState(true)
  const [territories, setTerritories] = useState(true)
  const [showWarMarkers, setShowWarMarkers] = useState(true)
  const [mapData, setMapData] = useState<AtlasMapData | null>(null)
  const [historyData, setHistoryData] = useState<AtlasHistoryData | null>(null)
  const [warData, setWarData] = useState<AtlasWarData | null>(null)
  const [mapError, setMapError] = useState('')
  const [warsError, setWarsError] = useState('')
  const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(() => initialView.current?.lat !== null && initialView.current?.lon !== null ? { lat: initialView.current.lat, lon: initialView.current.lon } : null)
  const activeJourneys = useMemo(() => JOURNEYS.filter(journey => year >= journey.start && year <= journey.end), [year])
  const selectedJourneyDetail = activeJourneys.find(journey => journey.id === selectedJourney)
  useEffect(() => {
    if (selectedJourney && !activeJourneys.some(journey => journey.id === selectedJourney)) {
      setSelectedJourney(null)
      setJourneyFocus(null)
    }
  }, [activeJourneys, selectedJourney])
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const globeDistance = useRef(initialView.current.distance ?? DEFAULT_GLOBE_DISTANCE)
  const globeSpin = useRef({ x: initialView.current.tilt ?? DEFAULT_TILT, y: initialView.current.turn ?? DEFAULT_TURN })
  const viewYear = useRef(year)
  const viewPoint = useRef(selectedPoint)
  const viewJourney = useRef(selectedJourney)
  const journeyState = useRef({ active: activeJourneys, selected: selectedJourney })
  journeyState.current = { active: activeJourneys, selected: selectedJourney }
  const urlTimer = useRef<number | null>(null)
  const [selectedWar, setSelectedWar] = useState<WarFeature | null>(null)
  const [rulers, setRulers] = useState<DatedRuler[]>([])
  const [rulersStatus, setRulersStatus] = useState('')
  const [leftCollapsed, setLeftCollapsed] = useState(true)
  const [rightCollapsed, setRightCollapsed] = useState(() => (initialView.current?.lat === null || initialView.current?.lon === null) && !initialView.current?.journey)
  const [warResultLimit, setWarResultLimit] = useState(5)
  const [warSourceFilter, setWarSourceFilter] = useState<'All' | 'HCED' | 'UCDP'>('All')
  const [conflictFilter, setConflictFilter] = useState('All')
  const [lowMotion, setLowMotion] = useState(() => document.documentElement.dataset.performance === 'low' || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [expanded, setExpanded] = useState(false)
  const [gestureHintLearned, setGestureHintLearned] = useState(false)
  const [closeZoomHintVisible, setCloseZoomHintVisible] = useState(false)
  const [zoomCommand, setZoomCommand] = useState<ZoomCommand>({ nonce: 0, kind: 'reset' })
  const [rotateCommand, setRotateCommand] = useState<RotateCommand>({ nonce: 0, dx: 0, dy: 0 })
  const [keyboardFocus, setKeyboardFocus] = useState(false)
  const dismissGestureHint = useCallback(() => setGestureHintLearned(true), [])
  const writeViewUrl = useCallback(() => {
    const params = new URLSearchParams(window.location.search)
    params.set('year', String(viewYear.current))
    if (viewPoint.current) {
      params.set('lat', viewPoint.current.lat.toFixed(2))
      params.set('lon', viewPoint.current.lon.toFixed(2))
    } else {
      params.delete('lat')
      params.delete('lon')
    }
    if (Math.abs(globeSpin.current.x - DEFAULT_TILT) > 0.01) params.set('tilt', globeSpin.current.x.toFixed(2))
    else params.delete('tilt')
    if (Math.abs(globeSpin.current.y - DEFAULT_TURN) > 0.01) params.set('turn', globeSpin.current.y.toFixed(2))
    else params.delete('turn')
    if (Math.abs(globeDistance.current - DEFAULT_GLOBE_DISTANCE) > 0.02) params.set('z', globeDistance.current.toFixed(2))
    else params.delete('z')
    if (viewJourney.current) params.set('journey', viewJourney.current)
    else params.delete('journey')
    const search = params.toString()
    const url = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
    window.history.replaceState(null, '', url)
  }, [])

  const scheduleUrlWrite = useCallback(() => {
    if (urlTimer.current !== null) window.clearTimeout(urlTimer.current)
    urlTimer.current = window.setTimeout(writeViewUrl, 350)
  }, [writeViewUrl])

  const handleRotation = useCallback((spin: { x: number; y: number }) => {
    globeSpin.current = spin
    scheduleUrlWrite()
  }, [scheduleUrlWrite])

  const copyViewLink = useCallback(() => {
    if (urlTimer.current !== null) window.clearTimeout(urlTimer.current)
    writeViewUrl()
    const url = window.location.href
    const markCopied = () => {
      setShareState('copied')
      window.setTimeout(() => setShareState('idle'), 2200)
    }
    navigator.clipboard?.writeText(url).then(markCopied).catch(() => setShareState('failed'))
  }, [writeViewUrl])

  useEffect(() => {
    viewYear.current = year
    viewPoint.current = selectedPoint
    viewJourney.current = selectedJourney
    scheduleUrlWrite()
  }, [scheduleUrlWrite, selectedJourney, selectedPoint, year])
  useEffect(() => () => { if (urlTimer.current !== null) window.clearTimeout(urlTimer.current) }, [])

  const page = useRef<HTMLElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const rulerCache = useRef(new Map<string, DatedRuler[]>())
  const closeZoomHintSeen = useRef(false)
  const closeZoomHintTimer = useRef<number | null>(null)

  useEffect(() => {
    try { closeZoomHintSeen.current = window.localStorage.getItem(CLOSE_ZOOM_HINT_KEY) === 'seen' } catch { /* Storage can be unavailable in private modes. */ }
    return () => { if (closeZoomHintTimer.current !== null) window.clearTimeout(closeZoomHintTimer.current) }
  }, [])

  const showCloseZoomHint = useCallback(() => {
    if (closeZoomHintSeen.current) return
    closeZoomHintSeen.current = true
    try { window.localStorage.setItem(CLOSE_ZOOM_HINT_KEY, 'seen') } catch { /* Keep the hint working for this visit. */ }
    setGestureHintLearned(true)
    setCloseZoomHintVisible(true)
    if (closeZoomHintTimer.current !== null) window.clearTimeout(closeZoomHintTimer.current)
    closeZoomHintTimer.current = window.setTimeout(() => setCloseZoomHintVisible(false), 5600)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      loadCompressedAtlasData<AtlasMapData>('/atlas/countries-10m.geojson.gz', controller.signal),
      loadCompressedAtlasData<AtlasHistoryData>('/atlas/history-0.2.1.geojson.gz', controller.signal),
    ]).then(([countries, history]) => {
      setMapData(countries)
      setHistoryData(history)
    }).catch(error => {
      if (error.name !== 'AbortError') setMapError(error instanceof Error ? error.message : 'Map data could not be loaded.')
    })
    Promise.allSettled([
      loadCompressedAtlasData<AtlasWarData>('/atlas/wars-hced-v3.geojson.gz', controller.signal),
      loadCompressedAtlasData<AtlasWarData>('/atlas/wars-ucdp-26.1.geojson.gz', controller.signal),
    ]).then(results => {
      if (controller.signal.aborted) return
      const features: WarFeature[] = []
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') features.push(...result.value.features)
        else if (result.reason?.name !== 'AbortError') setWarsError(`${index === 0 ? 'Historical battle' : 'UCDP war'} source could not be loaded: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`)
      })
      setWarData({ type: 'FeatureCollection', features })
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setMapYear(year), 140)
    return () => window.clearTimeout(timer)
  }, [year])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setYear(current => yearAtCenturyStep((centuryStepForYear(current) + 1) % CENTURY_YEARS.length)), 650)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    const onFullscreenChange = () => setExpanded(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInput.current?.focus()
      }
      const target = event.target as HTMLElement | null
      const typing = target?.matches('input, textarea, select, [contenteditable="true"]')
      if (event.key === 'Escape' && !typing) {
        setPlaying(false)
        setSelectedJourney(null)
        setJourneyFocus(null)
        setSelectedPoint(null)
        setSelectedWar(null)
      }
      if (!typing && (event.key === '+' || event.key === '=')) { event.preventDefault(); requestZoom('in') }
      if (!typing && (event.key === '-' || event.key === '_')) { event.preventDefault(); requestZoom('out') }
      if (!typing && event.key === '0') { event.preventDefault(); requestZoom('reset') }
      if (!typing && event.shiftKey && event.key.startsWith('Arrow')) {
        event.preventDefault()
        const step = Math.PI / 18
        requestRotate(
          event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0,
          event.key === 'ArrowUp' ? step / 2 : event.key === 'ArrowDown' ? -step / 2 : 0,
        )
        return
      }
      if (!typing && event.key === 'ArrowLeft') { event.preventDefault(); setYear(current => shiftYear(current, -10)); setPlaying(false) }
      if (!typing && event.key === 'ArrowRight') { event.preventDefault(); setYear(current => shiftYear(current, 10)); setPlaying(false) }
      if (!typing && (event.key === ']' || event.key === '.')) {
        event.preventDefault()
        const { active, selected } = journeyState.current
        if (active.length) {
          const index = active.findIndex(journey => journey.id === selected)
          selectJourney(active[index === -1 ? 0 : (index + 1) % active.length].id)
        }
      }
      if (!typing && (event.key === '[' || event.key === ',')) {
        event.preventDefault()
        const { active, selected } = journeyState.current
        if (active.length) {
          const index = active.findIndex(journey => journey.id === selected)
          selectJourney(active[index === -1 ? active.length - 1 : (index - 1 + active.length) % active.length].id)
        }
      }
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  useEffect(() => {
    const nearest = EVENTS.reduce((best, event) => Math.abs(event.year - year) < Math.abs(best.year - year) ? event : best, EVENTS[0])
    setFocus(nearest)
  }, [year])

  useEffect(() => { setWarResultLimit(5); setConflictFilter('All') }, [layer, mapYear, query])

  const shown = EVENTS.filter(event => (layer === 'All' || (layer !== 'Wars' && event.category === layer)) && `${event.title} ${event.place} ${event.detail}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year)).slice(0, 5)
  const [periodStart, periodEnd] = centuryWindowForStep(centuryStepForYear(mapYear))
  const activeWars = useMemo(() => warData ? warData.features.filter(feature => warActiveInWindow(feature.properties, periodStart, periodEnd)) : EMPTY_WARS, [periodEnd, periodStart, warData])
  const conflictOptions = useMemo(() => [...new Set(activeWars.map(feature => feature.properties.war || feature.properties.title))].sort((a, b) => a.localeCompare(b)), [activeWars])
  const matchingWars = useMemo(() => {
    const search = query.trim().toLowerCase()
    return activeWars.filter(feature => {
      const war = feature.properties
      const sourceMatch = warSourceFilter === 'All' || (warSourceFilter === 'UCDP' ? war.source.startsWith('UCDP') : war.source.startsWith('Historical Conflict'))
      const conflictMatch = conflictFilter === 'All' || (war.war || war.title) === conflictFilter
      return sourceMatch && conflictMatch && (!search || `${war.title} ${war.war} ${war.place} ${war.country} ${war.sideA} ${war.sideB} ${war.winner} ${war.loser} ${(war.participants ?? []).join(' ')}`.toLowerCase().includes(search))
    }).sort((a, b) => {
      const countA = warStatsInWindow(a.properties, periodStart, periodEnd).reduce((sum, [, events]) => sum + events, 0) || 1
      const countB = warStatsInWindow(b.properties, periodStart, periodEnd).reduce((sum, [, events]) => sum + events, 0) || 1
      return countB - countA || a.properties.title.localeCompare(b.properties.title)
    })
  }, [activeWars, conflictFilter, periodEnd, periodStart, query, warSourceFilter])
  const warsShown = matchingWars.slice(0, warResultLimit)
  const selectedCountry = useMemo(() => selectedPoint && mapData ? mapData.features.find(feature => featureContainsPoint(feature, selectedPoint)) ?? null : null, [mapData, selectedPoint])
  const activeHistory = useMemo(() => territories && historyData ? historyData.features.filter(feature => feature.properties.from <= mapYear && feature.properties.to >= mapYear).sort((a, b) => b.properties.area - a.properties.area) : EMPTY_HISTORY, [historyData, mapYear, territories])
  const authorities = useMemo(() => selectedPoint && historyData ? findAuthorities(historyData.features, selectedPoint, mapYear) : [], [historyData, mapYear, selectedPoint])
  // A stable array identity: a fresh slice on every render would repaint the
  // whole map texture on unrelated state changes such as typing a search.
  const selectedAuthorityList = useMemo(() => authorities.slice(0, 1), [authorities])

  const selectionSummary = selectedWar
    ? selectedWar.properties.title || 'a recorded conflict'
    : selectedJourneyDetail
      ? `${selectedJourneyDetail.name} route`
      : selectedPoint
        ? selectedCountry?.properties.name ?? 'a place on the globe'
        : 'no place selected'
  const announcement = `Atlas at ${formatYear(year)}: ${selectionSummary}.`
  useEffect(() => {
    const candidates = authorities.filter(feature => /^Q\d+$/.test(feature.properties.wikidata))
    if (!selectedPoint) {
      setRulers([])
      setRulersStatus('')
      return
    }
    if (!candidates.length) {
      setRulers([])
      setRulersStatus(authorities.length ? 'The mapped polity has no Wikidata identifier for ruler lookup.' : 'No historical polity is mapped here for this year, so the atlas cannot attribute a ruler.')
      return
    }
    const controller = new AbortController()
    const cacheKey = `${mapYear}:${candidates.map(item => item.properties.wikidata).join('|')}`
    const cached = rulerCache.current.get(cacheKey)
    if (cached) {
      setRulers(cached)
      setRulersStatus(cached.length ? 'Cached dated, referenced Wikidata claims. Coverage is incomplete; compare linked records with specialist sources.' : 'No sourced ruler record with dated tenure matches this place and year.')
      return
    }
    setRulers([])
    setRulersStatus('Checking dated ruler records…')
    const api = async (params: URLSearchParams) => {
      const response = await fetch(`https://www.wikidata.org/w/api.php?${params}&origin=*`, { signal: controller.signal })
      if (!response.ok) throw new Error(`Wikidata request failed (${response.status})`)
      return response.json() as Promise<{ entities?: Record<string, WikidataEntity> }>
    }
    void (async () => {
      try {
        const polityParams = new URLSearchParams({ action: 'wbgetentities', ids: candidates.map(item => item.properties.wikidata).join('|'), props: 'claims', format: 'json' })
        const polityResponse = await api(polityParams)
        const matches: Array<{ id: string; role: string; from: number; to: number; polity: string }> = []
        for (const authority of candidates) {
          const entity = polityResponse.entities?.[authority.properties.wikidata]
          for (const [property, role] of [['P35', 'Head of state'], ['P6', 'Head of government']] as const) {
            for (const claim of entity?.claims?.[property] ?? []) {
              const rulerId = claim.mainsnak?.datavalue?.value?.id
              const from = wikidataYear(claim.qualifiers?.P580?.[0]?.datavalue?.value)
              const to = wikidataYear(claim.qualifiers?.P582?.[0]?.datavalue?.value)
              if (claim.rank === 'deprecated' || !claim.references?.length || !rulerId || from === undefined || to === undefined || mapYear < from || mapYear > to) continue
              matches.push({ id: rulerId, role, from, to, polity: authority.properties.name })
            }
          }
        }
        if (controller.signal.aborted) return
        const uniqueIds = [...new Set(matches.map(item => item.id))]
        if (!uniqueIds.length) {
          rulerCache.current.set(cacheKey, [])
          setRulers([])
          setRulersStatus('No sourced ruler record with dated tenure matches this place and year.')
          return
        }
        const peopleParams = new URLSearchParams({ action: 'wbgetentities', ids: uniqueIds.slice(0, 50).join('|'), props: 'labels', languages: 'en', format: 'json' })
        const peopleResponse = await api(peopleParams)
        if (controller.signal.aborted) return
        const rulerResults = matches.slice(0, 20).flatMap(item => {
          const name = peopleResponse.entities?.[item.id]?.labels?.en?.value
          return name ? [{ ...item, name }] : []
        })
        rulerCache.current.set(cacheKey, rulerResults)
        setRulers(rulerResults)
        setRulersStatus('Dated, referenced Wikidata claims only. Coverage is incomplete; multiple roles or co-rulers may be listed.')
      } catch (error) {
        if (!controller.signal.aborted) setRulersStatus(error instanceof Error ? `${error.message}. Ruler lookup is temporarily unavailable.` : 'Ruler lookup is temporarily unavailable.')
      }
    })()
    return () => controller.abort()
  }, [authorities, mapYear, selectedPoint])
  useEffect(() => {
    if (selectedWar && !warActiveInWindow(selectedWar.properties, periodStart, periodEnd)) {
      setSelectedWar(null)
      setSelectedPoint(null)
    }
  }, [periodEnd, periodStart, selectedWar])

  function selectJourney(id: string | null) {
    setSelectedJourney(id)
    const journey = JOURNEYS.find(item => item.id === id)
    setJourneyFocus(journey ? journeyMidpoint(journey) : null)
    if (id) setRightCollapsed(false)
  }

  function stepJourney(offset: number) {
    if (!activeJourneys.length) return
    const index = activeJourneys.findIndex(journey => journey.id === selectedJourney)
    const next = index === -1 ? 0 : (index + offset + activeJourneys.length) % activeJourneys.length
    selectJourney(activeJourneys[next].id)
  }

  useEffect(() => {
    if (!selectedJourney) return
    // Scroll only the list, never the whole panel: scrollIntoView would drag
    // the header out of view on small screens.
    const list = document.querySelector<HTMLElement>('.atlas-journey-list')
    const button = list?.querySelector<HTMLElement>(`[data-journey="${selectedJourney}"]`)
    if (!list || !button) return
    const offset = button.offsetTop - list.offsetTop
    if (offset < list.scrollTop) list.scrollTop = offset
    else if (offset + button.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = offset + button.offsetHeight - list.clientHeight
  }, [selectedJourney])

  function requestRotate(dx: number, dy: number) {
    setRotateCommand(command => ({ nonce: command.nonce + 1, dx, dy }))
  }
  function isPhoneViewport() {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches
  }

  function requestZoom(kind: ZoomCommand['kind']) {
    setZoomCommand(current => ({ nonce: current.nonce + 1, kind }))
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await page.current?.requestFullscreen()
    } catch {
      setExpanded(value => !value)
    }
  }

  const authorityMarkup = authorities.length ? authorities.map(feature => {
    const { name, from, to, wiki, wikidata, memberOf } = feature.properties
    const wikiUrl = wiki ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wiki.replaceAll(' ', '_'))}` : wikidata ? `https://www.wikidata.org/wiki/${encodeURIComponent(wikidata)}` : ''
    return <article className="atlas-authority" key={`${name}-${from}-${to}`}>
      <strong>{name}</strong>
      <small>Mapped period: {formatYear(from)} — {formatYear(to)}</small>
      {memberOf && <small>Associated with {memberOf.replace(/[()]/g, '')}</small>}
      {wikiUrl && <a href={wikiUrl} target="_blank" rel="noreferrer">Read about this polity ↗</a>}
    </article>
  }) : <p className="atlas-no-authority">No matching polity is mapped at this location for {formatYear(year)}.</p>

  return <section className={`atlas-page${expanded ? ' atlas-page--expanded' : ''}`} ref={page} aria-label="Interactive 3D world history atlas">
    <div className="atlas-ambient" aria-hidden="true" />
    <Canvas className="atlas-canvas" dpr={[1, 2]} style={{ touchAction: 'none' }} camera={{ position: [0, 0, initialView.current.distance ?? DEFAULT_GLOBE_DISTANCE], fov: 39 }} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}>
      <Globe events={EVENTS} warMarkers={showWarMarkers ? activeWars : EMPTY_WARS} journeys={routes ? activeJourneys : []} selectedJourneyId={selectedJourney ?? undefined} labels={labels} lowMotion={lowMotion} isPlaying={playing} countries={mapData?.features ?? EMPTY_COUNTRIES} historical={activeHistory} selectedCountry={selectedCountry?.properties.name} selectedAuthorities={selectedAuthorityList} selectedPoint={selectedPoint ?? undefined} focusPoint={journeyFocus ?? undefined} selectedWarId={selectedWar?.properties.id} selectedWarKey={selectedWar ? `${selectedWar.properties.source}:${selectedWar.properties.war || selectedWar.properties.title}` : undefined} year={mapYear} zoomCommand={zoomCommand} rotateCommand={rotateCommand} initialSpin={globeSpin.current} spinRef={globeSpin} onKeyboardFocus={setKeyboardFocus} onRotation={handleRotation} onSelectLocation={point => { setSelectedWar(null); setSelectedJourney(null); setJourneyFocus(null); setSelectedPoint(point); setLeftCollapsed(true); setRightCollapsed(false) }} onSelectWar={war => { setSelectedWar(war); setSelectedJourney(null); setJourneyFocus(null); setSelectedPoint({ lat: war.properties.lat, lon: war.properties.lon }); setLeftCollapsed(true); setRightCollapsed(false) }} onGestureLearned={dismissGestureHint} onCloseZoom={showCloseZoomHint} initialDistance={initialView.current.distance ?? DEFAULT_GLOBE_DISTANCE} onViewDistance={distance => { globeDistance.current = distance; scheduleUrlWrite() }} />
    </Canvas>

    <div className={`atlas-gesture-hint${gestureHintLearned ? ' is-dismissed' : ''}`} role="status" aria-hidden={gestureHintLearned}>
      <span aria-hidden="true">◎</span>
      <span><b>Pinch or double-tap</b><small>to zoom the globe</small></span>
    </div>

    <div className={`atlas-keyboard-hint${keyboardFocus ? '' : ' is-dismissed'}`} role="status" aria-hidden={!keyboardFocus}>
      <span aria-hidden="true">⌨</span>
      <span><b>Keyboard</b><small>shift + arrows turn · + / − zoom · arrows step years</small></span>
    </div>

    <div className={`atlas-close-zoom-hint${closeZoomHintVisible ? '' : ' is-dismissed'}`} role="status" aria-hidden={!closeZoomHintVisible}>
      <span aria-hidden="true">⌖</span>
      <span><b>City + landmark labels</b><small>now visible at this close zoom</small></span>
    </div>

    <header className="atlas-topbar">
      <a href="#top" className="atlas-brand" aria-label="Back to CensorisLabs home"><span>◈</span><b>CENSORISLABS</b></a>
      <h1 className="atlas-title"><span>THE LIVING ATLAS</span><small>TIME · PLACE · PEOPLE</small></h1>
      <div className="atlas-top-actions"><span className="atlas-live"><i /> HIGH-DETAIL GLOBE</span><button className="atlas-icon-button" onClick={() => setLowMotion(value => !value)} aria-pressed={lowMotion} title="Toggle gentle motion">{lowMotion ? '◌' : '✧'}<span>Motion</span></button><button className="atlas-fullscreen" onClick={toggleFullscreen}><span aria-hidden="true">{expanded ? '⤢' : '⛶'}</span>{expanded ? 'Exit full screen' : 'Full screen'}</button></div>
    </header>

    <aside className={`atlas-panel atlas-panel--left${leftCollapsed ? ' is-collapsed' : ''}`}>
      <button className="atlas-collapse" onClick={() => {
        const opening = leftCollapsed
        setLeftCollapsed(!opening)
        if (opening && isPhoneViewport()) setRightCollapsed(true)
      }} aria-expanded={!leftCollapsed} aria-label={leftCollapsed ? 'Open stories and wars panel' : 'Collapse story panel'}>{leftCollapsed ? 'STORIES + WARS ＋' : '−'}</button>
      {!leftCollapsed && <div className="atlas-panel__body">
        <div className="atlas-kicker">A WORLD IN MOTION <span>STORIES + WARS</span></div>
        <h2 className="atlas-panel-title">History has<br /><em>many centers.</em></h2>
        <p className="atlas-intro">Travel across centuries, follow old routes and meet the people who connected the world.</p>
        <label className="atlas-search"><span aria-hidden="true">⌕</span><input ref={searchInput} value={query} onChange={event => setQuery(event.target.value)} placeholder={layer === 'Wars' ? 'Search a war, side or place' : 'Search a place or story'} aria-label="Search atlas events" /><kbd>Ctrl K</kbd></label>
        <div className="atlas-filter-label">EXPLORE BY LENS</div>
        <div className="atlas-filters">{(['All', 'Civilizations', 'Routes', 'Ideas', 'People', 'Wars'] as const).map(item => <button className={layer === item ? 'active' : ''} key={item} onClick={() => setLayer(item)}>{item === 'All' ? '✦' : item === 'Routes' ? '⌁' : item === 'Ideas' ? '◉' : item === 'People' ? '♙' : item === 'Wars' ? '⚔' : '⬡'}<span>{item === 'Wars' ? 'Wars + battles' : item}</span></button>)}</div>
        {layer === 'Wars' && <div className="atlas-war-filters"><label>DATA SOURCE<select aria-label="Filter wars by source" value={warSourceFilter} onChange={event => setWarSourceFilter(event.target.value as 'All' | 'HCED' | 'UCDP')}><option value="All">All sources</option><option value="HCED">Historical battles</option><option value="UCDP">UCDP wars</option></select></label><label>CONFLICT<select aria-label="Filter by conflict" value={conflictFilter} onChange={event => setConflictFilter(event.target.value)}><option value="All">All conflicts</option>{conflictOptions.map(name => <option key={name} value={name}>{name}</option>)}</select></label></div>}
        <div className="atlas-results-label"><span>{layer === 'Wars' ? 'WARS IN THIS CENTURY' : 'NEAR THIS MOMENT'}</span><span>{layer === 'Wars' ? `${matchingWars.length.toLocaleString()} LOCATIONS` : `${shown.length.toString().padStart(2, '0')} STORIES`}</span></div>
        <div className="atlas-story-list">{layer === 'Wars' ? warsShown.length ? warsShown.map(feature => {
          const war = feature.properties
          return <button className={`atlas-story atlas-story--war${selectedWar?.properties.id === war.id ? ' selected' : ''}`} key={war.id} onClick={() => { setSelectedWar(feature); setSelectedPoint({ lat: war.lat, lon: war.lon }); setLeftCollapsed(true); setRightCollapsed(false) }}><span className="atlas-story-date">{formatWarPeriod(war, periodStart, periodEnd)}</span><b>{war.title}</b><small><i />{war.place}{war.country ? ` · ${war.country}` : ''}</small></button>
        }) : <p className="atlas-no-results">{query ? 'No documented war locations match this search in this century.' : mapYear < -1468 ? 'The sourced battle catalogue begins in 1468 BC. No earlier markers are available here.' : 'No matching war or battle records in this century. That is a source coverage gap, not proof that no wars occurred.'}</p> : shown.length ? shown.map(event => <button className={`atlas-story${focus.id === event.id ? ' selected' : ''}`} key={event.id} onClick={() => { setFocus(event); setSelectedWar(null); setSelectedPoint(null); setLeftCollapsed(true); setRightCollapsed(false); setYear(yearAtCenturyStep(centuryStepForYear(event.year))) }}><span className="atlas-story-date">{formatYear(event.year)}</span><b>{event.title}</b><small><i />{event.place}</small></button>) : <p className="atlas-no-results">No stories match this search. Try another place or lens.</p>}</div>
        {layer === 'Wars' && matchingWars.length > warResultLimit && <button className="atlas-load-more" onClick={() => setWarResultLimit(count => count + 10)}>Show 10 more war locations <span>{matchingWars.length - warResultLimit} left</span></button>}
        <div className="atlas-source-note"><i>✳</i><span>Natural Earth (public domain); Seshat Cliopatria polities (CC BY 4.0); Historical Conflict Event Dataset (CC0); UCDP GED (CC BY 4.0). Historical battle records through 1988; UCDP state-war events for 1989–2022, limited to conflict-years coded as war (1,000+ battle deaths). Coverage is incomplete; blank periods do not mean no wars.
          <div className="atlas-source-legend"><span><i className="layer-dot layer-dot--battle" /> Historical battle zones</span><span><i className="layer-dot layer-dot--war" /> UCDP conflict zones</span><small>Soft footprints group nearby recorded events; edges are approximate.</small></div>
          <div className="atlas-source-links"><a href="https://dataverse.harvard.edu/dataset.xhtml?persistentId=doi:10.7910/DVN/6ZFC0V" target="_blank" rel="noreferrer">Harvard dataset ↗</a><a href="https://doi.org/10.1177/00220027221119085" target="_blank" rel="noreferrer">HCED research paper ↗</a><a href="https://ucdp.uu.se/downloads/ged/ged261.pdf" target="_blank" rel="noreferrer">UCDP GED codebook ↗</a><a href="https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-261.pdf" target="_blank" rel="noreferrer">UCDP/PRIO conflict codebook ↗</a></div>
        </span></div>
      </div>}
    </aside>

    <aside className={`atlas-panel atlas-panel--right${rightCollapsed ? ' is-collapsed' : ''}`}>
      <button className="atlas-collapse" onClick={() => {
        const opening = rightCollapsed
        setRightCollapsed(!opening)
        if (opening && isPhoneViewport()) setLeftCollapsed(true)
      }} aria-expanded={!rightCollapsed} aria-label={rightCollapsed ? 'Open details panel' : 'Collapse details panel'}>{rightCollapsed ? (selectedWar ? `WAR · ${selectedWar.properties.title.slice(0, 14)}` : selectedCountry?.properties.name ?? 'DETAILS') + ' ＋' : '−'}</button>
      {!rightCollapsed && <div className="atlas-panel__body">
        <div className="atlas-era"><span>TIME LENS</span><strong>{formatYear(year)}</strong><small>{year < -1000 ? 'EARLY CIVILIZATIONS' : year < 500 ? 'ANCIENT WORLD' : year < 1450 ? 'CONNECTED WORLDS' : year < 1800 ? 'EARLY MODERN' : 'MODERN ERA'}</small></div>
        {selectedWar ? <div className="atlas-country-detail atlas-war-detail">
          <div className="atlas-detail-tag"><span>WAR LOCATION</span><span>◦ &nbsp;{selectedWar.properties.lat.toFixed(2)}°, {selectedWar.properties.lon.toFixed(2)}°</span></div>
          <h2>{selectedWar.properties.title || selectedWar.properties.war || 'Recorded conflict'}</h2>
          <p className="atlas-place">⌖ &nbsp;{selectedWar.properties.place}{selectedWar.properties.country ? ` · ${selectedWar.properties.country}` : ''}</p>
          {selectedWar.properties.war && selectedWar.properties.war !== selectedWar.properties.title && <p className="atlas-war-name">Conflict: {selectedWar.properties.war}</p>}
          <p className="atlas-war-period">Recorded period: {formatWarPeriod(selectedWar.properties, selectedWar.properties.year, selectedWar.properties.yearEnd)}</p>
          <div className="atlas-authorities-label">WHO FOUGHT HERE?</div>
          {selectedWar.properties.participants?.length ? <p className="atlas-war-participants">{selectedWar.properties.participants.join(' · ')}</p> : <div className="atlas-war-sides"><p><small>Side A</small><b>{selectedWar.properties.sideA || 'Not named in source'}</b></p><p><small>Side B</small><b>{selectedWar.properties.sideB || 'Not named in source'}</b></p></div>}
          {(selectedWar.properties.winner || selectedWar.properties.loser) && <p className="atlas-war-result">{selectedWar.properties.winner ? `Recorded winner: ${selectedWar.properties.winner}. ` : ''}{selectedWar.properties.loser ? `Recorded loser: ${selectedWar.properties.loser}.` : ''}</p>}
          {selectedWar.properties.source.startsWith('UCDP') && <p className="atlas-war-count">{selectedWar.properties.eventCount?.toLocaleString()} georeferenced lethal events at this place across the recorded conflict years; best-estimate deaths total {selectedWar.properties.fatalities?.toLocaleString() ?? 'not reported'}.</p>}
          {selectedWar.properties.theatre && <p className="atlas-war-period">Theatre: {selectedWar.properties.theatre}</p>}
          <p className="atlas-data-note">Source: {selectedWar.properties.source}. These are documented locations, not a complete map of every battle or front. UCDP points use the most specific place named in the source; older event coverage is uneven.</p>
          <a className="atlas-war-source-link" href={selectedWar.properties.source.startsWith('UCDP') ? 'https://ucdp.uu.se/downloads/' : 'https://dataverse.harvard.edu/dataset.xhtml?persistentId=doi:10.7910/DVN/6ZFC0V'} target="_blank" rel="noreferrer">Open source data + methods ↗</a>
        </div> : selectedJourneyDetail ? <div className="atlas-detail atlas-journey-card"><div className="atlas-detail-tag"><span>JOURNEY</span><span>◦ &nbsp;{formatYear(selectedJourneyDetail.start)} — {formatYear(selectedJourneyDetail.end)}</span></div><h2>{selectedJourneyDetail.name}</h2><p className="atlas-place">⌖ &nbsp;{selectedJourneyDetail.fromName} → {selectedJourneyDetail.toName}</p><p className="atlas-detail-copy">{selectedJourneyDetail.detail}</p><p className="atlas-data-note">{selectedJourneyDetail.via?.length ? 'A dated corridor, not a surveyed track: the arc bends through the main ports on the way and stands for the route as a whole.' : 'A dated corridor, not a surveyed track: the arc joins the two endpoints and stands for the route as a whole.'}</p><button className="atlas-follow" onClick={() => selectJourney(null)}>Clear route <span>×</span></button></div> : selectedPoint ? <div className="atlas-country-detail">
          <div className="atlas-detail-tag"><span>PLACE SELECTED</span><span>◦ &nbsp;{selectedPoint.lat.toFixed(1)}°, {selectedPoint.lon.toFixed(1)}°</span></div>
          <h2>{selectedCountry?.properties.name ?? (mapData ? 'Open water' : 'Finding country…')}</h2>
          {selectedCountry && <p className="atlas-place">On today’s map{selectedCountry.properties.sovereign !== selectedCountry.properties.name ? ` · ${selectedCountry.properties.sovereign}` : ''}</p>}
          <div className="atlas-authorities-label">WHO HELD THIS LAND?</div>
          <div className="atlas-authority-list">{authorityMarkup}</div>
          <div className="atlas-authorities-label">RULERS RECORDED FOR {formatYear(year).toUpperCase()}</div>
          {rulers.length > 0 && <div className="atlas-authority-list">{rulers.map((ruler, index) => <article className="atlas-authority" key={`${ruler.id}-${ruler.role}-${ruler.polity}-${index}`}><strong>{ruler.name}</strong><small>{ruler.role} · {ruler.polity}</small><small>Recorded tenure: {formatYear(ruler.from)} — {formatYear(ruler.to)}</small><a href={`https://www.wikidata.org/wiki/${encodeURIComponent(ruler.id)}`} target="_blank" rel="noreferrer">View sourced Wikidata record ↗</a></article>)}</div>}
          <p className="atlas-data-note">{rulersStatus || 'The border source identifies polities, not rulers. Only dated and referenced leader claims are listed; missing names are a source-coverage gap, not a claim that no ruler existed.'} Wikidata records can be incomplete or disputed; compare the linked record with specialist sources.</p>
        </div> : <div className="atlas-detail"><div className="atlas-detail-tag"><span>{focus.category.toUpperCase()}</span><span>◦  STORY</span></div><h2>{focus.title}</h2><p className="atlas-place">⌖ &nbsp;{focus.place}</p><p className="atlas-detail-copy">{focus.detail}</p><button className="atlas-follow" onClick={() => setYear(focus.year)}>Explore this moment <span>↗</span></button></div>}
        {routes && <div className="atlas-journeys"><div className="atlas-journeys-head"><span className="atlas-filter-label">JOURNEYS ON THIS MAP</span>
          {activeJourneys.length > 1 && <div className="atlas-journey-step"><button type="button" aria-label="Previous journey" title="Previous journey" onClick={() => stepJourney(-1)}>‹</button><button type="button" aria-label="Next journey" title="Next journey" onClick={() => stepJourney(1)}>›</button></div>}
        </div>
          {activeJourneys.length ? <div className="atlas-journey-list">{activeJourneys.map(journey => <button type="button" key={journey.id} data-journey={journey.id} className={journey.id === selectedJourney ? 'is-selected' : ''} aria-pressed={journey.id === selectedJourney} onClick={() => selectJourney(journey.id === selectedJourney ? null : journey.id)}><strong>{journey.name}</strong><small>{formatYear(journey.start)} — {formatYear(journey.end)}</small></button>)}</div> : <p className="atlas-journey-empty">No recorded journey in this year. Move the timeline to bring routes back.</p>}
        </div>}
        <div className="atlas-map-layers"><span className="atlas-filter-label">MAP LAYERS</span><label><span><i className="layer-dot layer-dot--gold" />Historic polities</span><input type="checkbox" checked={territories} onChange={event => setTerritories(event.target.checked)} /></label><label><span><i className="layer-dot layer-dot--war" />Major wars + battles</span><input type="checkbox" checked={showWarMarkers} onChange={event => setShowWarMarkers(event.target.checked)} /></label><label><span><i className="layer-dot layer-dot--gold" />Journey lines</span><input type="checkbox" checked={routes} onChange={event => setRoutes(event.target.checked)} /></label><label><span><i className="layer-dot layer-dot--mint" />Place labels</span><input type="checkbox" checked={labels} onChange={event => setLabels(event.target.checked)} /></label><div className="atlas-close-zoom"><span><i className="layer-dot layer-dot--city" />Cities</span><span><i className="layer-dot layer-dot--landmark" />Landmarks</span><small>Close zoom · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> + <a href="https://www.wikidata.org/" target="_blank" rel="noreferrer">Wikidata</a></small></div></div>
        <div className="atlas-instructions"><span>DRAG TO ROTATE</span><span>SCROLL, PINCH OR DOUBLE-TAP TO ZOOM · TAP A PLACE</span><span>ARROW KEYS STEP YEARS · SHIFT + ARROWS TURN THE GLOBE · [ AND ] STEP ROUTES · ESC CLEARS</span></div>
      </div>}
    </aside>

    <div className="atlas-globe-caption"><span>HIGH-DETAIL COASTLINES WHEN PAUSED · 10° GRATICULE · RECORDED POLITIES COLOURED · UNMAPPED LAND NEUTRAL</span><span>{selectedWar?.properties.title ?? selectedCountry?.properties.name ?? 'TIME · PLACE · PEOPLE'}</span></div>
    <div className="atlas-zoom-controls" role="group" aria-label="Map zoom controls">
      <button type="button" onClick={() => requestZoom('out')} aria-label="Zoom out" title="Zoom out">−</button>
      <button type="button" onClick={() => requestZoom('in')} aria-label="Zoom in" title="Zoom in">＋</button>
      <button type="button" className="atlas-zoom-reset" onClick={() => requestZoom('reset')} aria-label="Reset map view" title="Reset map view">RESET</button>
      <button type="button" className="atlas-zoom-share" onClick={copyViewLink} aria-label="Copy a link to this year, place, angle and zoom" title="Copy a link to this view">{shareState === 'copied' ? 'COPIED ✓' : shareState === 'failed' ? 'COPY FAILED' : 'SHARE'}</button>
    </div>
    {mapError ? <div className="atlas-data-status atlas-data-status--error">{mapError}</div> : !mapData || !historyData ? <div className="atlas-data-status">LOADING HISTORICAL BORDERS <i /></div> : !warData ? <div className="atlas-data-status">LOADING WAR RECORDS <i /></div> : null}
    {warsError && <div className="atlas-data-status atlas-data-status--error">{warsError} The historical map remains available.</div>}

    <p className="atlas-announcer" role="status" aria-live="polite">{announcement}</p>

    <footer className="atlas-timeline"><div className="atlas-timeline-head"><div><span className="atlas-filter-label">BORDERS CHANGE BY CENTURY</span><strong>{formatYear(year)}</strong></div><button className={`atlas-play${playing ? ' is-playing' : ''}`} onClick={() => setPlaying(value => !value)} aria-label={playing ? 'Pause timeline' : 'Play timeline'}>{playing ? 'Ⅱ' : '▶'}<span>{playing ? 'Pause' : 'Play timeline'}</span></button><div className="atlas-timeline-actions"><span>51 HISTORICAL SNAPSHOTS</span><button onClick={() => { setYear(-3000); setPlaying(false) }}>Reset to start ↺</button></div></div>{almanacEra && <div className="atlas-almanac"><span className="atlas-almanac__tag">ALMANAC · {almanacEra.name.toUpperCase()}</span><p>{almanacFact}</p><button type="button" onClick={() => setAlmanacStep(step => step + 1)} aria-label={`Show another ${almanacEra.name} fact`}>Next fact ↻</button></div>}<div className="atlas-year-controls" aria-label="Move through years">{[-1000, -100, -10, -1].map(amount => <button key={amount} aria-label={`${Math.abs(amount)} year${Math.abs(amount) === 1 ? '' : 's'} earlier`} onClick={() => { setYear(current => shiftYear(current, amount)); setPlaying(false) }}>−{Math.abs(amount) === 1000 ? '1000' : Math.abs(amount) === 100 ? '100' : Math.abs(amount) === 10 ? '10' : '1'}</button>)}{[1, 10, 100, 1000].map(amount => <button key={amount} aria-label={`${amount} year${amount === 1 ? '' : 's'} later`} onClick={() => { setYear(current => shiftYear(current, amount)); setPlaying(false) }}>+{amount}</button>)}</div><div className="atlas-range-wrap"><div className="atlas-ticks"><span>3000 BC</span><span>1 AD</span><span>1000</span><span>1500</span><span>2022 AD</span></div><input aria-label="Choose a century" aria-valuetext={formatYear(year)} type="range" min="0" max={CENTURY_YEARS.length - 1} step="1" value={centuryStepForYear(year)} onChange={event => { setYear(yearAtCenturyStep(Number(event.target.value))); setPlaying(false) }} style={{ '--range-progress': `${centuryStepForYear(year) / (CENTURY_YEARS.length - 1) * 100}%` } as CSSProperties} /><div className="atlas-event-ticks" aria-hidden="true">{EVENTS.map(event => <i key={event.id} style={{ left: `${centuryStepForYear(event.year) / (CENTURY_YEARS.length - 1) * 100}%` }} />)}</div></div><div className="atlas-timeline-foot"><span>3000 BC</span><span>ONE SNAPSHOT PER CENTURY · POLITY BORDERS ARE APPROXIMATE</span><span>2022 AD</span></div></footer>
  </section>
}
