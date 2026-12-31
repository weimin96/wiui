export type ColorFormat = 'hex' | 'rgb' | 'hsl'

export type HsvaColor = {
  h: number // 0..360
  s: number // 0..100
  v: number // 0..100
  a: number // 0..1
}

export type RgbaColor = {
  r: number // 0..255
  g: number // 0..255
  b: number // 0..255
  a: number // 0..1
}

const HEX6_RE = /^#([0-9a-fA-F]{6})$/
const HEX8_RE = /^#([0-9a-fA-F]{8})$/

export function isValidHexColor(input: string, allowAlpha = false): boolean {
  if (HEX6_RE.test(input)) return true
  if (allowAlpha && HEX8_RE.test(input)) return true
  return false
}

export function hexToRgba(hex: string): RgbaColor | null {
  const m6 = HEX6_RE.exec(hex.trim())
  if (m6) {
    const raw = m6[1]!
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
      a: 1,
    }
  }
  const m8 = HEX8_RE.exec(hex.trim())
  if (m8) {
    const raw = m8[1]!
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
      a: Math.round((parseInt(raw.slice(6, 8), 16) / 255) * 100) / 100,
    }
  }
  return null
}

function byteToHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
}

export function rgbaToHex({ r, g, b, a }: RgbaColor, includeAlpha = false): string {
  const base = `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`
  if (!includeAlpha || a >= 1) return base
  return `${base}${byteToHex(a * 255)}`
}

export function rgbaToHsva({ r, g, b, a }: RgbaColor): HsvaColor {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min

  let h = 0
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  const s = max === 0 ? 0 : (d / max) * 100
  const v = max * 100
  return { h: Math.round(h), s: Math.round(s), v: Math.round(v), a }
}

export function hsvaToRgba({ h, s, v, a }: HsvaColor): RgbaColor {
  const sn = Math.max(0, Math.min(100, s)) / 100
  const vn = Math.max(0, Math.min(100, v)) / 100
  const c = vn * sn
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = vn - c
  let r1: number
  let g1: number
  let b1: number
  const hh = ((h % 360) + 360) % 360
  if (hh < 60) [r1, g1, b1] = [c, x, 0]
  else if (hh < 120) [r1, g1, b1] = [x, c, 0]
  else if (hh < 180) [r1, g1, b1] = [0, c, x]
  else if (hh < 240) [r1, g1, b1] = [0, x, c]
  else if (hh < 300) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
    a: Math.max(0, Math.min(1, a)),
  }
}

export function rgbaToHsla({ r, g, b, a }: RgbaColor): { h: number; s: number; l: number; a: number } {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100), a }
}

export function formatColorDisplay(rgba: RgbaColor, format: ColorFormat, showAlpha = false): string {
  if (format === 'hex') return rgbaToHex(rgba, showAlpha)
  if (format === 'rgb') {
    return showAlpha && rgba.a < 1
      ? `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${rgba.a})`
      : `rgb(${rgba.r}, ${rgba.g}, ${rgba.b})`
  }
  const hsl = rgbaToHsla(rgba)
  return showAlpha && hsl.a < 1
    ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${hsl.a})`
    : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
}
