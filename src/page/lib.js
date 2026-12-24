/* Small helpers every part of the page uses. */
export const $ = (s, el = document) => el.querySelector(s)
export const $$ = (s, el = document) => [...el.querySelectorAll(s)]
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t) }
export const span = (v, a, b) => clamp((v - a) / (b - a))          // how far v is between a and b, 0 to 1
export const out3 = (t) => 1 - (1 - clamp(t)) ** 3
export const back = (t, k = 1.7) => { t = clamp(t); return 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2 }
export const calm = matchMedia('(prefers-reduced-motion: reduce)')
export const NS = 'http://www.w3.org/2000/svg'
export const svg = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e }

/* a value that swings to its target like something on a spring */
export class Spring {
  constructor(v = 0, stiff = 170, damp = 18) { this.v = this.to = v; this.s = 0; this.k = stiff; this.d = damp }
  step(dt) { for (let n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; n--;) { this.s += ((this.to - this.v) * this.k - this.s * this.d) * h; this.v += this.s * h } return this.v }
  get still() { return Math.abs(this.to - this.v) < 0.0006 && Math.abs(this.s) < 0.004 }
  jump(v) { this.v = this.to = v; this.s = 0 }
}

/* Outline of a shape made of right angles, every corner rounded by its own radius.
   Inner corners come out hollow, which is what gives the frames their notches. points: [x, y, r] clockwise */
export function outline(points) {
  const p = points.filter((a, i) => { const b = points[(i + 1) % points.length]; return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 0.01 }), n = p.length
  let d = ''
  for (let i = 0; i < n; i++) {
    const [x0, y0] = p[(i + n - 1) % n], [x, y, r = 0] = p[i], [x1, y1] = p[(i + 1) % n], a = Math.hypot(x - x0, y - y0), b = Math.hypot(x1 - x, y1 - y), q = Math.max(0, Math.min(r, a / 2, b / 2))
    const ax = x - ((x - x0) / a) * q, ay = y - ((y - y0) / a) * q, bx = x + ((x1 - x) / b) * q, by = y + ((y1 - y) / b) * q, turn = (x - x0) * (y1 - y) - (y - y0) * (x1 - x) > 0 ? 1 : 0
    d += `${i ? 'L' : 'M'}${ax.toFixed(2)} ${ay.toFixed(2)}A${q.toFixed(2)} ${q.toFixed(2)} 0 0 ${turn} ${bx.toFixed(2)} ${by.toFixed(2)}`
  }
  return `${d}Z`
}

/* mobile connections drop requests: ask again before giving up */
export async function grab(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url)
      if (!r.ok) throw new Error(`${url} ${r.status}`)
      return r
    } catch (e) {
      if (i === tries) throw e
      await new Promise((ok) => setTimeout(ok, 600 * i))
    }
  }
}
/* run once when the element comes close */
export const near = (el, fn, margin = '100% 0px') => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); fn() } }, { rootMargin: margin }); o.observe(el) }
/* call back every time the element enters or leaves */
export const seen = (el, fn, options) => { const o = new IntersectionObserver((e) => fn(e[e.length - 1].isIntersecting), options); o.observe(el); return o }

/* icons, drawn on a 24 grid */
const I = {
  go: '<path d="M7 17 17 7M9 7h8v8"/>', right: '<path d="M4 12h16m-6-6 6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  eye: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>', pencil: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5"/>',
  dots: '<g fill="currentColor" stroke="none"><rect x="5" y="5" width="6" height="6" rx="1.8"/><rect x="13" y="5" width="6" height="6" rx="1.8"/><rect x="5" y="13" width="6" height="6" rx="1.8"/><rect x="13" y="13" width="6" height="6" rx="1.8"/></g>',
  half: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" stroke="none"/>', lamp: '<path d="M12 3v5M5 15a7 7 0 0 1 14 0zM10 18a2 2 0 0 0 4 0"/>', lock: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', open: '<rect x="5.5" y="11" width="13" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 6.8-1.2"/>',
  air: '<path d="M4 9h10a2.5 2.5 0 1 0-2.4-3.2M4 13h14a2.5 2.5 0 1 1-2.4 3.2M4 17h7"/>', heat: '<path d="M10 14.2V5.5a2 2 0 0 1 4 0v8.7a4 4 0 1 1-4 0z"/><path d="M12 9v8"/>', door: '<path d="M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M4 20h16M14.5 12.5v.5"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  home: '<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/>', cube: '<path d="m12 3.5 7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7zM4.5 7.7 12 12l7.5-4.3M12 12v8.5"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', mail: '<rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="m4.5 8 7.5 5.5L19.5 8"/>', calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>', minus: '<path d="M5 12h14"/>', swap: '<path d="M8 4v15m0 0-3.5-3.5M8 19l3.5-3.5M16 20V5m0 0-3.5 3.5M16 5l3.5 3.5"/>', plug: '<path d="M9 4v5M15 4v5M6.5 9h11v2.5a5.5 5.5 0 0 1-11 0zM12 17v4"/>', drop: '<path d="M12 3.5c3.5 4.2 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2-5.8 5.5-10z"/>', warn: '<path d="M12 4.5 21 19.5H3zM12 10v4.5M12 17v.2"/>', ruler: '<path d="m4 16.5 12.5-12.5L20 7.5 7.5 20zM8 12.5l1.5 1.5M10.5 10l2 2M13 7.5l1.5 1.5"/>', roof: '<path d="M3.5 13 12 6l8.5 7M6 18.5h12"/>',
}
export const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[name]}</svg>`
export const fillIcons = (root = document) => $$('[data-i]', root).forEach((e) => { e.insertAdjacentHTML(e.dataset.at === 'end' ? 'beforeend' : 'afterbegin', icon(e.dataset.i)); e.removeAttribute('data-i') })
// the small hole one scene closes to and the next one opens from: light.js writes it, studio.js reads it
export const iris = { x: 0, y: 0, r: 0 }
export const pinhole = (w, h) => Math.max(28, Math.min(w, h) * 0.05)
