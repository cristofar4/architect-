/* A sun you can hold. Its path is the real one for the site, drawn over the house; after sunset the lamps come down. */
import { gsap } from 'gsap'
import { solar, daylight, clock, sky, css, SEASONS } from '../stage/sky.js'
const NS = 'http://www.w3.org/2000/svg', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t
const NAMES = { june: 'June', spring: 'April', december: 'December' }, O = [0.7, 0, 0.9], R = 16.4, TREE = 10
const el = (n, c, p) => { const e = document.createElementNS(NS, n); if (c) e.setAttribute('class', c); p?.append(e); return e }

export function createLight(ctx) {
  const { stage, overlay, layout, sun, S, reduce } = ctx
  const handle = document.getElementById('sun'), range = document.getElementById('sun-hour'), read = document.getElementById('sun-read'), seasons = document.querySelector('.seasons'), box = document.querySelector('.lamps'), words = box.querySelector('.lamp-text')
  sun.decl = SEASONS.spring; sun.k = 0
  const st = { touched: false, t: 0, on: false, text: '', span: daylight(SEASONS.spring), since: 0 }

  // ---- the path ----
  const g = el('g', 'sunpath', overlay); g.setAttribute('clip-path', 'url(#win)')
  const ring = el('path', 'sun-ring', g), high = el('path', 'sun-arc far', g), low = el('path', 'sun-arc far', g), done = el('path', 'sun-done', g), arc = el('path', 'sun-arc', g), beam = el('path', 'sun-beam', g)
  const marks = [6, 9, 12, 15, 18].map((h) => { const q = el('g', 'sun-mark', g); el('circle', '', q).setAttribute('r', 3); const t = el('text', 'sun-tick', q); t.textContent = h; return { h, q, t } })
  const winds = [['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([n, a]) => { const t = el('text', 'sun-wind', g); t.textContent = n; return { t, a: (a * Math.PI) / 180 } })
  const P = {}, at = (h, d, r = R) => { const v = solar(h, d).dir; return stage.project(O[0] + v[0] * r, O[1] + v[1] * r, O[2] + v[2] * r, P) }
  const line = (d, a, b, n = 64) => { let s = ''; for (let i = 0; i <= n; i++) { const p = at(a + ((b - a) * i) / n, d); s += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}` } return s }

  function set(h, d = sun.decl) { const { rise, set: dn } = st.span; sun.hour = clamp(h, rise + 0.08, dn - 0.08) }
  const touch = () => { st.touched = true; gsap.killTweensOf(sun, 'hour,k'); sun.k = 1 }
  // ---- by hand ----
  handle.addEventListener('pointerdown', (e) => { touch(); sun.held = true; handle.setPointerCapture(e.pointerId); set(S.hour); e.preventDefault() })
  handle.addEventListener('pointermove', (e) => {
    if (!sun.held || !stage) return
    let best = 1e9, bh = sun.hour
    for (let h = Math.max(st.span.rise, sun.hour - 2.6); h <= Math.min(st.span.set, sun.hour + 2.6); h += 0.04) { const p = at(h, sun.decl), d = (p.x - e.clientX) ** 2 + (p.y - e.clientY) ** 2; if (d < best) { best = d; bh = h } }
    set(bh)
  })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(n, () => { sun.held = false })
  range.addEventListener('input', () => { touch(); set(+range.value) })
  range.addEventListener('pointerdown', () => { st.sliding = true }); addEventListener('pointerup', () => { st.sliding = false })

  // ---- seasons ----
  seasons.innerHTML = Object.keys(NAMES).map((k) => `<button type="button" role="radio" data-s="${k}" aria-checked="${k === 'spring'}" tabindex="${k === 'spring' ? 0 : -1}">${NAMES[k]}</button>`).join('')
  const picks = [...seasons.children]
  function season(k, focus) {
    picks.forEach((b) => { const on = b.dataset.s === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus() })
    if (!st.touched) sun.hour = S.hour
    touch(); sun.season = k; st.span = daylight(SEASONS[k]); strip()
    gsap.to(sun, { decl: SEASONS[k], hour: clamp(sun.hour, st.span.rise + 0.5, st.span.set - 0.5), duration: reduce ? 0.01 : 1.5, ease: 'power3.inOut', overwrite: true })
  }
  seasons.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) season(b.dataset.s) })
  seasons.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = picks.findIndex((b) => b.tabIndex === 0); season(picks[(i + d + 3) % 3].dataset.s, true) })
  function strip() { // the slider is a strip of that day's sky
    const { rise, set: dn } = st.span; range.min = (rise + 0.08).toFixed(2); range.max = (dn - 0.08).toFixed(2)
    range.style.setProperty('--day', `linear-gradient(90deg,${Array.from({ length: 13 }, (_, i) => css(sky(rise + ((dn - rise) * i) / 12, SEASONS[sun.season]).low)).join()})`)
  }
  strip()

  function tell(light) {
    const a = Math.round(light.alt), m = TREE / Math.tan((Math.max(light.alt, 0.5) * Math.PI) / 180)
    const t = a < 1 ? 'The sun is on the horizon.' : a < 5 ? `The sun is <b>${a}° up</b>. The shadow of the tree runs off the edge of the site.` : `The sun is <b>${a}° up</b>. A ten metre tree throws a shadow <b>${m < 10 ? m.toFixed(1) : Math.round(m)}&nbsp;m</b> long.`
    if (t !== st.text) { st.text = t; read.innerHTML = t }
  }

  function path(k, light) {
    g.style.opacity = k
    const { rise, set: dn } = st.span, h = clamp(S.hour, rise, dn), r1 = mixSpan(sun.decl)
    const j = daylight(SEASONS.june), d = daylight(SEASONS.december)
    let s = ''; for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2; stage.project(O[0] + Math.sin(a) * R, 0, O[2] - Math.cos(a) * R, P); s += `${i ? 'L' : 'M'}${P.x.toFixed(1)} ${P.y.toFixed(1)}` } ring.setAttribute('d', s + 'Z')
    high.setAttribute('d', line(SEASONS.june, j.rise, j.set)); low.setAttribute('d', line(SEASONS.december, d.rise, d.set)); arc.setAttribute('d', line(sun.decl, r1.rise, r1.set, 80)); done.setAttribute('d', line(sun.decl, r1.rise, clamp(h, r1.rise, r1.set), 50))
    for (const m of marks) { const on = m.h > r1.rise + 0.2 && m.h < r1.set - 0.2; m.q.style.opacity = on && Math.abs(m.h - S.hour) > 0.75 ? 1 : 0; if (on) { const p = at(m.h, sun.decl), x = p.x, y = p.y, q = at(m.h, sun.decl, R * 1.09); m.q.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); m.t.setAttribute('x', (q.x - x).toFixed(1)); m.t.setAttribute('y', (Math.min(q.y - y, -12) + 1).toFixed(1)) } }
    for (const w of winds) { stage.project(O[0] + Math.sin(w.a) * R * 1.1, 0, O[2] - Math.cos(w.a) * R * 1.1, P); w.t.setAttribute('x', P.x.toFixed(1)); w.t.setAttribute('y', (P.y + 5).toFixed(1)) }
    const p = at(S.hour, S.decl), x = p.x, y = p.y; handle.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
    const c = stage.project(3.2, 8.2, 3.2, {}), f = stage.project(3.2, 0.3, 3.2, {}), nx = -(c.y - y), ny = c.x - x, l = Math.hypot(nx, ny) || 1, wd = Math.hypot(c.x - f.x, c.y - f.y) * 0.3
    beam.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}L${(c.x + (nx / l) * wd).toFixed(1)} ${(c.y + (ny / l) * wd).toFixed(1)}L${(c.x - (nx / l) * wd).toFixed(1)} ${(c.y - (ny / l) * wd).toFixed(1)}Z`); beam.style.opacity = clamp(light.alt / 6) * 0.5
  }
  const mixSpan = (d) => daylight(d)

  // ---- lamps ----
  const WIDE = [['globe', 0.095, 0.4, 0.145], ['dome', 0.29, 0.105, 0.17], ['cone', 0.505, 0.06, 0.165], ['globe', 0.7, 0.155, 0.105], ['dome', 0.9, 0.33, 0.155]], TALL = [['dome', 0.21, 0.19, 0.4], ['cone', 0.58, 0.075, 0.36], ['globe', 0.84, 0.25, 0.25]]
  let lamps = [], built = '', live = false, mx = -9999, my = -9999, lx = 0
  addEventListener('pointermove', (e) => {
    if (live && e.pointerType !== 'touch') for (const l of lamps) if (Math.abs(e.clientX - l.px) < l.s * 0.5 && Math.abs(e.clientY - l.py) < l.s * 0.5) l.w -= clamp((e.clientX - lx) * 0.012, -0.5, 0.5)
    lx = mx = e.clientX; my = e.clientY
  }, { passive: true })
  function build() {
    const mode = layout.phone ? 'tall' : 'wide'; if (built === mode) return; built = mode
    lamps.forEach((l) => l.el.remove())
    lamps = (layout.phone ? TALL : WIDE).map(([kind, x, y, s], i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lamp ' + kind; b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', `${{ dome: 'Red', cone: 'Violet', globe: 'Glass' }[kind]} lamp ${i + 1}`)
      b.innerHTML = `<i class="wire"></i><span class="shade"><i class="halo"></i><img class="off" src="./lamps/${kind}-off.webp" alt="" width="512" height="512"><img class="lit" src="./lamps/${kind}-on.webp" alt="" width="512" height="512"></span>`
      const l = { el: b, wire: b.firstChild, shade: b.lastChild, cap: kind === 'globe' ? 0.14 : 0.325, x, y, sf: s, len: -400, v: 0, a: 0, w: 0, lit: true, k: 0, i }
      b.addEventListener('click', () => { l.lit = !l.lit; b.setAttribute('aria-pressed', l.lit); l.v += 420; l.w += i % 2 ? 0.7 : -0.7 })
      box.append(b); return l
    })
  }
  const ceiling = (x) => { let y = S.wy; for (const n of S.notches) if (n && n.y < 0 && x > n.x - 8 && x < n.x + n.w + 8) y = Math.max(y, n.y + n.h); return y }
  function hang(dt, on, vel) {
    const { W, H, phone, short } = layout, step = Math.min(dt, 0.033)
    if (on !== live) { live = on; if (on) { st.since = st.t; build(); lamps.forEach((l, i) => { l.wait = i * 0.13; l.a = (i % 2 ? 1 : -1) * (0.2 + 0.07 * (i % 3)); l.w = 0 }) } box.classList.toggle('down', on); lamps.forEach((l) => { l.el.tabIndex = on ? 0 : -1 }) }
    if (!lamps.length || (!on && lamps.every((l) => l.len < -l.s))) { box.style.visibility = 'hidden'; return }
    box.style.visibility = 'visible'
    const r = words.getBoundingClientRect(); let bg = ''
    for (const l of lamps) {
      const s = (l.s = phone ? clamp(l.sf * W, 90, 230) : clamp(l.sf * Math.min(W, H * 1.6), 74, 330)), top = ceiling(l.x * W), goal = on && (l.wait -= step) < 0 ? (short ? 18 + l.y * H * 0.9 : l.y * H) - top : -s * 1.4
      if (reduce) { l.len = goal; l.a = l.w = 0 } else {
        l.v += ((goal - l.len) * (on ? 46 : 60) - l.v * (on ? 7.4 : 14)) * step; l.len += l.v * step
        const L = Math.max(140, l.len + s * 0.4); l.w += (-(2500 / L) * Math.sin(l.a) - 0.5 * l.w + vel * 1.1 + Math.sin(st.t * 0.9 + l.i * 1.7) * 0.05) * step; l.a += l.w * step
      }
      l.k += ((l.lit && on && l.wait < -0.35 ? 1 : 0) - l.k) * Math.min(1, step * 9)
      const flick = l.k > 0.05 && l.k < 0.9 ? 0.75 + 0.25 * Math.sin(st.t * 70 + l.i) : 1, k = l.k * flick, d = l.len + s * 0.5
      l.px = l.x * W - Math.sin(l.a) * d; l.py = top + Math.cos(l.a) * d
      l.el.style.transform = `translate(${(l.x * W).toFixed(1)}px,${top.toFixed(1)}px) rotate(${l.a.toFixed(4)}rad)`
      l.el.style.setProperty('--s', s.toFixed(0) + 'px'); l.wire.style.transform = `scaleY(${Math.max(0, (l.len + s * l.cap) / 1000).toFixed(4)})`; l.shade.style.transform = `translate(-50%,${l.len.toFixed(1)}px)`; l.shade.style.setProperty('--k', k.toFixed(3))
      const q = phone ? H * 0.46 : Math.max(W * 0.3, H * 0.44)
      bg += `radial-gradient(circle ${q.toFixed(0)}px at ${(l.px - r.left).toFixed(0)}px ${(l.py - r.top).toFixed(0)}px,rgb(255 236 204/${k.toFixed(3)}) 0,rgb(255 196 128/${(k * 0.92).toFixed(3)}) 42%,rgb(255 140 96/${(k * 0.42).toFixed(3)}) 72%,transparent),`
    }
    const roof = stage ? stage.project(0, 7, 0, {}) : { x: W / 2, y: H * 0.8 }, up = on ? clamp((st.t - st.since) / 1.6) : 0   // the house lights the words from below
    bg += `radial-gradient(ellipse ${(W * (phone ? 0.62 : 0.34)).toFixed(0)}px ${(H * 0.3).toFixed(0)}px at ${(roof.x - r.left).toFixed(0)}px ${(roof.y - r.top).toFixed(0)}px,rgb(255 176 112/${(up * 0.95).toFixed(3)}),rgb(255 140 96/${(up * 0.5).toFixed(3)}) 55%,transparent),`
    const c = on && !layout.phone && mx > -999 ? 0.9 : 0
    words.style.backgroundImage = bg + `radial-gradient(circle 190px at ${(mx - r.left).toFixed(0)}px ${(my - r.top).toFixed(0)}px,rgb(255 214 150/${c}),transparent)`
  }

  let vel = 0, ly = 0
  function update(dt, k, y, light, hour) {
    st.t += dt; vel += (clamp((y - ly) / 900 / Math.max(dt, 0.008), -2.4, 2.4) - vel) * Math.min(1, dt * 7); ly = y
    const p = ctx.director.progress('light', y), on = k > 0.5 && light.alt > -1.2 && !!stage
    if (on !== st.on) { st.on = on; handle.classList.toggle('on', on) }
    if (k > 0.02 && stage) {
      if (!st.touched) { sun.k = reduce ? 0 : 1; sun.hour = clamp(hour + (reduce ? 0 : Math.sin(st.t * 1.15) * 0.8 - 0.4), st.span.rise, st.span.set - 0.2) } // a small nudge along the path until someone takes over
      path(k, light)
    } else if (g.style.opacity !== '0') { g.style.opacity = 0; handle.style.transform = 'translate(-300px,-300px)' }
    if (k > 0.3 || !stage) { if (!st.sliding) range.value = S.hour; range.setAttribute('aria-valuetext', clock(S.hour)); tell(light) }
    hang(dt, p > 0.6 && p < 0.975, vel)
  }
  function preload() { for (const n of ['globe', 'dome', 'cone']) for (const s of ['on', 'off']) new Image().src = `./lamps/${n}-${s}.webp` }
  return { update, resize() { if (live) build(); else built = '' }, preload }
}
