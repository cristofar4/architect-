/* The sun, computed. Everything on the site that has a colour asks this file what time it is.
   Clock time is solar time plus one hour, the site sits at 41° north. */
const RAD = Math.PI / 180
const LAT = 41 * RAD
export const SEASONS = { june: 23.4, spring: 6, december: -23.4 }

export function solar(hour, decl = SEASONS.spring) {
  const d = decl * RAD
  const H = (hour - 13) * 15 * RAD
  const sinAlt = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H)
  const alt = Math.asin(sinAlt)
  const cosAz = (Math.sin(d) - sinAlt * Math.sin(LAT)) / (Math.cos(alt) * Math.cos(LAT))
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)))
  if (Math.sin(H) > 0) az = 2 * Math.PI - az
  // three.js axes: x east, y up, z south
  return { alt: alt / RAD, az: az / RAD, dir: [Math.sin(az) * Math.cos(alt), sinAlt, -Math.cos(az) * Math.cos(alt)] }
}
export function daylight(decl = SEASONS.spring) {
  const c = -Math.tan(LAT) * Math.tan(decl * RAD)
  const h = Math.acos(Math.max(-1, Math.min(1, c))) / RAD / 15
  return { rise: 13 - h, set: 13 + h }
}
export function clock(hour) {
  const m = Math.round((((hour % 24) + 24) % 24) * 60) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const lin = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))

/* key looks by altitude of the sun. top/low: backdrop, amb: skylight, sun: sunlight, lamp: how far the lamps are up */
const K = (alt, top, low, amb, ambK, sun, sunK, lamp) => ({ alt, top: hex(top), low: hex(low), amb: lin(hex(amb)).map((v) => v * ambK), sun: lin(hex(sun)).map((v) => v * sunK), lamp })
const MORNING = [
  K(-16, '#1c1738', '#2b2152', '#7a6cd8', 0.2, '#8fa0ff', 0.0, 1),
  K(-6, '#372d6c', '#7d5a94', '#9a8be8', 0.42, '#ff9a80', 0.0, 0.85),
  K(-1, '#7f74b8', '#eda79f', '#c3b2ec', 0.72, '#ff8a63', 0.5, 0.45),
  K(5, '#b5aed8', '#f9cdbd', '#d8cdf2', 0.86, '#ffab7a', 2.3, 0.12),
  K(16, '#d2cfe6', '#f4e2dd', '#e3def5', 0.92, '#ffd2a8', 3.0, 0),
  K(34, '#dad8e9', '#edebf3', '#e9e8f8', 0.94, '#fff0dc', 3.1, 0),
  K(60, '#dcdeec', '#f0eff5', '#ebedfb', 0.98, '#fff6ea', 3.2, 0),
]
const EVENING = [
  K(-16, '#1a1535', '#2a1f4e', '#7a6cd8', 0.18, '#8fa0ff', 0.0, 1),
  K(-6, '#33285f', '#6d4a83', '#9180e0', 0.4, '#ff8a60', 0.0, 1),
  K(-1, '#6f5f9f', '#dd8f86', '#b7a2e2', 0.66, '#ff7442', 0.5, 0.85),
  K(5, '#ab9ccb', '#f7bd9d', '#cfc0ec', 0.8, '#ff9250', 2.4, 0.4),
  K(16, '#cdc5df', '#f5dac5', '#ded6f0', 0.88, '#ffc288', 3.1, 0.05),
  K(34, '#d8d5e7', '#eeebf1', '#e8e6f7', 0.93, '#ffedd4', 3.1, 0),
  K(60, '#dcdeec', '#f0eff5', '#ebedfb', 0.98, '#fff6ea', 3.2, 0),
]
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t)
function ramp(keys, alt) {
  if (alt <= keys[0].alt) return keys[0]
  for (let i = 1; i < keys.length; i++) {
    if (alt <= keys[i].alt) {
      const a = keys[i - 1], b = keys[i], t = (alt - a.alt) / (b.alt - a.alt), o = {}
      for (const k in a) o[k] = mix(a[k], b[k], t)
      return o
    }
  }
  return keys[keys.length - 1]
}
export function sky(hour, decl) {
  const s = solar(hour, decl), t = Math.max(0, Math.min(1, (hour - 11.5) / 3))
  const m = ramp(MORNING, s.alt), e = ramp(EVENING, s.alt), o = { ...s }
  for (const k of ['top', 'low', 'amb', 'sun', 'lamp']) o[k] = mix(m[k], e[k], t)
  // moonlight keeps shapes readable once the sun is gone
  o.night = Math.max(0, Math.min(1, (-s.alt - 2) / 6))
  return o
}
export const css = (c, a = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')}${a < 1 ? ` / ${a}` : ''})`
