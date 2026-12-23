/* Scroll position in, scene out. Each key says how the world should look at one point of the page. */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)
const BASE = { tx: 0.6, ty: 2.6, tz: 0.6, sw: 34, sh: 26, az: 142, el: 29, fov: 21.5, rx: 0, ry: 0, rw: 1, rh: 1, l1: 0, l2: 0, l3: 0, open: 0, letters: 0, blow: 0, house: 1, tilt: 0, focus: 0.5, haze: 1, grid: 0.5, iris: 0, hour: 7.4, thread: 0, cards: 0, arc: 0, dim: 0 }
const LINEAR = new Set(['hour', 'blow', 'thread', 'cards', 'house'])

export function createDirector(layout) {
  const ids = ['home', 'house', 'work', 'light', 'studio', 'contact']
  const sec = Object.fromEntries(ids.map((id) => [id, { el: document.getElementById(id), top: 0, len: 1 }]))
  let keys = [], end = 1

  function build() {
    const { H, CH, phone, short } = layout, y0 = window.scrollY
    for (const id of ids) { const s = sec[id], r = s.el.getBoundingClientRect(); s.top = r.top + y0; s.h = r.height; s.len = Math.max(1, r.height - H) }
    end = document.documentElement.scrollHeight - H
    keys = []
    let last = { ...BASE }
    const at = (id, p, o) => { last = { ...last, ...o }; keys.push({ y: sec[id].top + p * sec[id].len, s: { ...last } }) }
    // a region is given in fractions of the visible window and stored in fractions of the canvas
    const s = short ? 0.05 : 0, R = (x, y, w, h) => ({ rx: x, ry: ((y + s) * H) / CH, rw: w, rh: ((h - s) * H) / CH })   // on a low screen the navbar takes a bigger share
    const f = (wide, tall) => (phone ? tall : wide)
    const side = f(R(0.31, 0.09, 0.68, 0.88), R(0.02, 0.075, 0.96, 0.46))

    at('home', 0, { ...f({ ...R(0.03, 0.1, 0.94, 0.86), sw: 58, sh: 33, ty: 4.4, el: 23 }, { ...R(0, 0.07, 1, 0.55), sw: 31, sh: 36, ty: 8.6, el: 21 }), letters: 1, hour: 7.5, tilt: 0.55, focus: f(0.42, 0.56) })
    at('home', 0.55, { hour: 7.7, az: 146 })
    at('home', 1, { ...side, sw: 32, sh: 25, ty: 3.6, el: 28, az: 152, letters: 0, hour: 7.9, tilt: 0.3 })
    at('house', 0.03, { hour: 8, az: 154 })
    at('house', 0.17, { az: 160, hour: 8.15 })
    at('house', 0.27, { l1: 12.5, l2: 19, l3: 25, open: 1, ty: 1.2, sw: f(23, 22), sh: f(15, 13), el: 38, az: 150, hour: 8.3, tilt: 0, thread: 0.04, focus: 0.55, grid: 0.35 })
    at('house', 0.44, { az: 138, hour: 8.9, thread: 0.33 })
    at('house', 0.53, { l1: 7.5, l2: 18, l3: 25, ty: 12, az: 150, hour: 10.1, thread: 0.45 })
    at('house', 0.68, { az: 164, hour: 11.2, thread: 0.7 })
    at('house', 0.77, { l1: 6, l2: 12.5, l3: 23.5, ty: 20.2, az: 138, el: 40, hour: 13.1, thread: 0.82 })
    at('house', 0.93, { az: 124, hour: 14.2, thread: 1 })
    at('house', 1, { l1: 5.2, l2: 11, l3: 16.4, ty: 11, sw: 34, sh: 34, el: 30, az: 136, hour: 14.8, thread: 0 })
    // everything settles, then the tree lets go of its leaves
    at('work', 0.012, { ...f(R(0.24, 0.1, 0.74, 0.86), R(0, 0.06, 1, 0.5)), l1: 0, l2: 0, l3: 0, open: 0, ty: 5.2, sw: 31, sh: 25, el: 21, az: 150, hour: 16, tilt: 0.5, focus: 0.5, grid: 0.5 })
    at('work', 0.075, { ty: 6.2, sw: 24, sh: 19, el: 16, hour: 16.3, blow: 0, cards: 0 })
    at('work', 0.12, { ty: 9, blow: 0.55, hour: 16.5, cards: 0.04 })
    at('work', 0.165, { ty: 27, el: 7, blow: 1, hour: 16.7, cards: 0.12, tilt: 0 })
    at('work', 0.19, { ty: 38, el: 4, house: 0, cards: 0.16 })
    at('work', 0.955, { hour: 17.1, cards: 1 })
    at('work', 0.96, { house: 1 })
    at('work', 1, { ty: 26, el: 8, hour: 17.2, blow: 0.95, cards: 1.03 })
    at('light', 0.05, { ...f(R(0.31, 0.13, 0.67, 0.82), R(0.02, 0.09, 0.96, 0.46)), ty: 3.4, sw: 42, sh: 31, el: 26, az: 168, blow: 0, hour: 17.3, tilt: 0.35, focus: 0.5, arc: 1, cards: 1.08 })
    at('light', 0.48, { hour: 18.5, az: 176, tilt: 0.35 })
    at('light', 0.56, { ...f(R(0.1, 0.4, 0.8, 0.58), R(0, 0.5, 1, 0.42)), hour: 19.7, arc: 0, sw: f(42, 38), sh: f(27, 24), ty: 3.6, el: 18, az: 158, tilt: 0.3, focus: 0.7 })
    at('light', 0.63, { ...f(R(0.1, 0.6, 0.8, 0.42), R(0, 0.56, 1, 0.38)), hour: 20.9, dim: 0.2 })
    at('light', 0.94, { hour: 21.9, az: 146 })
    at('light', 1, { hour: 22.1, iris: 0.25 })
    keys.push({ y: sec.light.top + sec.light.len + H * 0.62, s: { ...last, iris: 1, hour: 22.4, sw: 14, sh: 9, ty: 5 } })
    last = { ...keys[keys.length - 1].s }
    keys.push({ y: sec.contact.top - H * 0.3, s: { ...last, hour: 23 } })
    keys.push({ y: Math.max(end, sec.contact.top + 1), s: { ...last, hour: 23.6 } })
    return keys
  }
  function sample(y, out) {
    let i = 0
    while (i < keys.length - 1 && keys[i + 1].y <= y) i++
    const a = keys[i], b = keys[i + 1] || a, t = b === a ? 0 : clamp((y - a.y) / (b.y - a.y)), e = smooth(t)
    for (const k in a.s) out[k] = a.s[k] + (b.s[k] - a.s[k]) * (LINEAR.has(k) ? t : e)
    out.house = a.s.house && b.s.house ? 1 : 0
    return out
  }
  const progress = (id, y) => (y - sec[id].top) / sec[id].len
  /* which room of the plan we are in, and how far through it */
  function room(y) {
    const { H } = layout, st = ids.map((id, i) => (i ? sec[id].top - (id === 'studio' || id === 'contact' ? H * 0.42 : 2) : 0))
    for (let i = 5; i >= 0; i--) if (y >= st[i]) return i + clamp((y - st[i]) / Math.max(1, (i < 5 ? st[i + 1] : Math.max(end, st[i] + 1)) - st[i]), 0, 0.999)
    return 0
  }
  /* where a link to a section should land; at the door the wall line has just left the top of the screen */
  const landing = (id) => { const s = sec[id], p = { home: 0, house: 0.09, work: 0.05, light: 0.16 }[id]; return p === undefined ? s.top + (id === 'contact' ? (layout.phone ? layout.H * -0.03 : 124) : layout.H * 0.06) : s.top + p * s.len }
  return { build, sample, progress, room, landing, sec, BASE, get keys() { return keys }, get end() { return end } }
}
