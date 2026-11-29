export interface OperatorSkin {
  id: string
  name: string
  callsign: string
  role: string
  base: number
  cloth: number
  accent: number
  glow: number
  baseHex: string
  accentHex: string
}

export const OPERATOR_SKINS = [
  { id: 'ghostline', name: 'GHOSTLINE', callsign: 'K-04', role: 'Low-signature scout', base: 0x35423d, cloth: 0x18211f, accent: 0xc7f36b, glow: 0xd9ff82, baseHex: '#35423d', accentHex: '#c7f36b' },
  { id: 'ash-relay', name: 'ASH RELAY', callsign: 'R-12', role: 'Breach technician', base: 0x494746, cloth: 0x25282a, accent: 0xf29a52, glow: 0xffbb74, baseHex: '#494746', accentHex: '#f29a52' },
  { id: 'polar-signal', name: 'POLAR SIGNAL', callsign: 'S-08', role: 'Signal keeper', base: 0x9baaa3, cloth: 0x354849, accent: 0x64d9ce, glow: 0x9affee, baseHex: '#9baaa3', accentHex: '#64d9ce' },
  { id: 'emberward', name: 'EMBERWARD', callsign: 'M-21', role: 'Frontline guard', base: 0x633b3b, cloth: 0x281f22, accent: 0xffb44d, glow: 0xffd477, baseHex: '#633b3b', accentHex: '#ffb44d' },
  { id: 'deep-current', name: 'DEEP CURRENT', callsign: 'D-16', role: 'Harbor diver', base: 0x244d5d, cloth: 0x172a34, accent: 0x60c9ef, glow: 0xa2e8ff, baseHex: '#244d5d', accentHex: '#60c9ef' },
  { id: 'salt-iron', name: 'SALT IRON', callsign: 'H-03', role: 'Port sentinel', base: 0x857e60, cloth: 0x302e27, accent: 0xc8d2ad, glow: 0xe7f2c7, baseHex: '#857e60', accentHex: '#c8d2ad' },
] as const satisfies readonly OperatorSkin[]

export type SkinId = (typeof OPERATOR_SKINS)[number]['id']
export const DEFAULT_SKIN_ID: SkinId = 'ghostline'
const SKIN_STORAGE_KEY = 'censoris.breachline.operator.v1'

export function isSkinId(value: string): value is SkinId {
  return OPERATOR_SKINS.some((skin) => skin.id === value)
}

export function getSkin(id: SkinId): OperatorSkin {
  return OPERATOR_SKINS.find((skin) => skin.id === id) ?? OPERATOR_SKINS[0]
}

export function loadEquippedSkin(): SkinId {
  try {
    const saved = globalThis.localStorage?.getItem(SKIN_STORAGE_KEY)
    return saved && isSkinId(saved) ? saved : DEFAULT_SKIN_ID
  } catch {
    return DEFAULT_SKIN_ID
  }
}

export function saveEquippedSkin(id: SkinId): boolean {
  try {
    globalThis.localStorage?.setItem(SKIN_STORAGE_KEY, id)
    return true
  } catch {
    return false
  }
}
