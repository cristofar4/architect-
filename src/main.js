import { gsap } from 'gsap'
import Lenis from 'lenis'
import { createStage, S } from './stage/stage.js'
import { sky, clock, css, SEASONS } from './stage/sky.js'
import { loadCast } from './stage/cast.js'
import { createDirector } from './director.js'
import { createPlan } from './plan.js'
import { createCarver } from './carve.js'
import { createCord } from './cord.js'
import { splitWords, fixLines } from './text.js'
import { createHouse } from './sections/house.js'
import { createWork } from './sections/work.js'
import { createLight } from './sections/light.js'
import { createStudio } from './sections/studio.js'
import { createContact } from './sections/contact.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches
const root = document.documentElement, canvas = $('#stage'), overlay = $('#overlay')
root.classList.toggle('touch', touch); root.classList.toggle('calm', reduce)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// --- layout -------------------------------------------------------------------------------------------------------------
const layout = { W: innerWidth, H: innerHeight, CH: innerHeight, phone: false, short: false, m: 14, r: 28, sat: 0, sal: 0 }
function measure() {
  layout.W = root.clientWidth; layout.H = innerHeight; layout.CH = Math.max(canvas.clientHeight, innerHeight)
  layout.short = matchMedia('(min-width:560px) and (max-height:500px)').matches   // a phone held sideways: the wide layout, made small
  layout.phone = !layout.short && matchMedia('(max-width:900px),(orientation:portrait) and (max-width:1024px)').matches
  const cs = getComputedStyle(root), px = (n) => parseFloat(cs.getPropertyValue(n)) || 0; layout.sat = px('--sat'); layout.sal = px('--sal')   // room taken by a camera cut-out or an app's own bar
  const small = layout.phone || layout.short; layout.m = small ? 8 : 14; layout.r = small ? 22 : 28
}
measure()

const mem = navigator.deviceMemory || 8, tier = touch || layout.phone ? (mem <= 3 ? 'low' : 'mid') : mem <= 4 ? 'mid' : 'high'
let stage = null, plain = false
try { plain = sessionStorage.getItem('storey-plain') === '1'; sessionStorage.removeItem('storey-plain') } catch { /* private mode */ }
try { if (!plain) stage = createStage(canvas, { tier }) } catch { /* no webgl here */ }
if (!stage) root.classList.add('flat')

overlay.innerHTML = '<defs><clipPath id="win"><path clip-rule="evenodd"/></clipPath></defs>'
const win = overlay.querySelector('#win path')
const plan = createPlan($('#plan'), reduce), carver = createCarver(S, layout, reduce), director = createDirector(layout)
splitWords(document, '.step h2,.step h3,.step .big,.studio-copy h2,.process h3')
$$('h1 .line').forEach((l, i) => { const w = document.createElement('span'); w.className = 'wi'; w.textContent = l.textContent; const o = document.createElement('span'); o.className = 'w'; o.style.setProperty('--w', i * 1.6); o.style.setProperty('--d', '.05s'); o.append(w); l.replaceChildren(o) })
$$('.step,.hero-side').forEach((s) => [...s.children].forEach((c, i) => c.style.setProperty('--i', i)))

// --- scrolling ------------------------------------------------------------------------------------------------------------
const lenis = reduce || touch ? null : new Lenis({ lerp: 0.105, wheelMultiplier: 0.95, autoRaf: false })
const scrollNow = () => (lenis ? lenis.scroll : window.scrollY)
function go(y, { fast } = {}) {
  const d = Math.abs(y - scrollNow()), t = clamp(d / 4200, 0.7, fast ? 1.6 : 2.6)
  if (reduce) return window.scrollTo(0, y)
  if (lenis) return lenis.scrollTo(y, { duration: t, easing: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), force: true })
  const o = { y: window.scrollY }
  gsap.to(o, { y, duration: t, ease: 'power3.inOut', onUpdate: () => window.scrollTo(0, o.y), overwrite: true })
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (!a) return
  const id = a.getAttribute('href').slice(1)
  if (id.startsWith('project-')) { e.preventDefault(); work.open(id.slice(8), a); return }
  if (!director.sec[id]) return
  e.preventDefault(); intro.rush?.(); go(director.landing(id)); history.replaceState(null, '', '#' + id)
})

// --- time -----------------------------------------------------------------------------------------------------------------
const night = { k: 0, on: false }, sun = { hour: 16.6, k: 0, held: false, season: 'spring' }, look = { hour: 12, k: 0 }
const peek = {
  to(h) { gsap.to(look, { hour: look.k < 0.02 ? h : h, k: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true, onStart: () => { if (look.k < 0.02) look.hour = S.hour } }) },
  off() { if (look.k > 0) gsap.to(look, { k: 0, duration: 0.9, ease: 'power2.inOut', overwrite: true }) },
}
function pullCord() {
  night.on = !night.on
  $('#cord').setAttribute('aria-pressed', night.on); $('#cord').setAttribute('aria-label', night.on ? 'Turn the lamps off' : 'Turn the lamps on')
  overlay.classList.toggle('cord-on', night.on)
  if (night.on) { if (night.k >= 1) night.k = 0; gsap.to(night, { k: 1, duration: reduce ? 0.01 : 2.1, ease: 'power2.inOut', overwrite: true }) } else gsap.to(night, { k: 2, duration: reduce ? 0.01 : 2.3, ease: 'power2.inOut', overwrite: true, onComplete: () => { night.k = 0 } })
}
const cord = createCord({ button: $('#cord'), overlay, onPull: pullCord, reduce })

// --- sections -------------------------------------------------------------------------------------------------------------
const ctx = { stage, layout, overlay, peek, carver, reduce, touch, go, director, lenis, sun, S, get light() { return light } }
const house = createHouse(ctx), work = createWork(ctx), lightSec = createLight(ctx), studio = createStudio(ctx), contact = createContact(ctx)
studio.line.onDoor = contact.ready

// --- colours follow the hour --------------------------------------------------------------------------------------------------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), DAY = hex('#e6e3ef'), WARM = hex('#f4e1d9'), DARK = hex('#17122c')
const tone = { k: 1 }
let light = sky(5.7), dark = true, lastBg = ''   // the page opens before sunrise, so it starts dark
function theme() {
  const want = dark ? light.alt < 1 : light.alt < -3.4
  if (want !== dark) { dark = want; root.classList.toggle('dark', dark); gsap.to(tone, { k: dark ? 1 : 0, duration: reduce ? 0 : 0.7, ease: 'power1.inOut', overwrite: true }) }
  const warm = clamp(1 - (light.alt - 1) / 16) * 0.85
  S.bg = DAY.map((v, i) => mix(mix(v, WARM[i], warm), DARK[i], tone.k))
  const c = css(S.bg)
  if (c !== lastBg) { lastBg = c; root.style.setProperty('--bg', c); $('meta[name=theme-color]').content = c }
}

// --- the window -----------------------------------------------------------------------------------------------------------------
function windowShape(iris) {
  const { W, H, m, r } = layout, D = Math.min(W, H) * (layout.phone ? 0.82 : 0.62), cx = W / 2, cy = H * (layout.phone ? 0.4 : 0.47)
  const a = clamp(iris / 0.45), b = clamp((iris - 0.45) / 0.55), d = D * (1 - b) ** 1.2, e = a * a * (3 - 2 * a)
  const w = mix(W - m * 2, d, e), h = mix(H - m * 2, d, e), x = mix(W / 2, cx, e), y = mix(H / 2, cy, e)
  S.wx = x - w / 2; S.wy = y - h / 2; S.ww = w; S.wh = h
  S.r0 = S.r1 = S.r2 = S.r3 = Math.min(mix(r, Math.min(w, h) / 2, sstep(0, 0.6, a)), Math.min(w, h) / 2)
  S.fish = sstep(0.35, 1, a) * 0.95; S.notchR = layout.phone || layout.short ? 17 : 22
  S.fade = iris > 0.997 ? 0 : 1
}

// --- x-ray lens -----------------------------------------------------------------------------------------------------------------
const grip = $('.lens-grip'), lens = { x: 0, y: 0, tx: 0, ty: 0, k: 0, on: false, auto: true, r: 0, t: 0, drag: false }
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return
  lens.auto = false; lens.tx = e.clientX; lens.ty = e.clientY
  lens.on = !e.target.closest?.('[data-carve],#top,a,button:not(.lens-grip),.step')
}, { passive: true })
document.addEventListener('pointerleave', () => { lens.on = false })
grip.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; lens.drag = true; lens.auto = false; grip.setPointerCapture(e.pointerId); grip.classList.add('used') })
grip.addEventListener('pointermove', (e) => { if (lens.drag) { lens.tx = e.clientX; lens.ty = e.clientY - 34 } })
for (const n of ['pointerup', 'pointercancel']) grip.addEventListener(n, () => { lens.drag = false; lens.t = 0 })
grip.addEventListener('focus', () => { if (!grip.matches(':focus-visible')) return; const c = stage?.model ? stage.project(-3.6, 3.6, 3.2, {}) : { x: layout.W / 2, y: layout.H / 2 }; Object.assign(lens, { auto: false, on: true, keys: true, tx: c.x, ty: c.y }) })
grip.addEventListener('blur', () => { if (lens.keys) Object.assign(lens, { keys: false, on: false, auto: true }) })
grip.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); lens.tx = clamp(lens.tx + d[0] * 34, 40, layout.W - 40); lens.ty = clamp(lens.ty + d[1] * 34, 70, layout.H - 60) })
function updateLens(dt, p) {
  const { W, H, phone, short } = layout, active = intro.done && p < (phone ? 0.42 : 0.5) && p > -0.1, R = phone ? 60 : short ? 50 : clamp(W * 0.082, 84, 132)
  lens.t += dt
  const c = active && stage && stage.model ? stage.project(-3.6, 3.6, 3.2, {}) : { x: W / 2, y: H / 2 }
  if (lens.auto || (touch && !lens.drag && !lens.keys && lens.t > 2.4)) { lens.tx = c.x + Math.sin(lens.t * 0.55) * R * (phone ? 0.5 : 1.7) + (phone ? 0 : R * 1.6); if (!phone) lens.tx = Math.min(lens.tx, heroSide.offsetLeft - R - 34); const words = carver.find(heroLines[0]).last, low = phone ? carver.floor : words ? words.top - 10 : H; lens.ty = Math.min(c.y + Math.sin(lens.t * 0.8 + 1) * R * 0.35, low - R - (short ? 12 : 48)) }
  const show = active && (lens.auto || lens.on || touch) && !night.held
  const ease = 1 - Math.exp(-dt * (lens.drag || !lens.auto ? 13 : 5))
  if (lens.k < 0.02 && show) { lens.x = lens.tx; lens.y = lens.ty }
  lens.x += (lens.tx - lens.x) * ease; lens.y += (lens.ty - lens.y) * ease
  lens.k += ((show ? 1 : 0) - lens.k) * (1 - Math.exp(-dt * 7))
  S.lensX = lens.x; S.lensY = lens.y; S.lensR = R * (0.25 + 0.75 * lens.k); S.lens = lens.k < 0.01 ? 0 : lens.k
  if (lens.k > 0.004) { grip.style.setProperty('--lens', R * 2 + 'px'); grip.style.transform = `translate(${lens.x.toFixed(1)}px,${lens.y.toFixed(1)}px)` }
  const live = show && (touch || lens.auto); if (live !== lens.live) { lens.live = live; grip.classList.toggle('live', live) }
}

// --- opening ---------------------------------------------------------------------------------------------------------------------
const intro = { iris: 1, hour: 5.7, k: 0, letters: 0, done: false, tl: null }
function open() {
  root.classList.add('in'); plan.enter(); cord.show(true)
  for (const q of ['.logo', '#plan', '#cord']) carver.set($(q), true)
  const finish = () => { intro.done = true; intro.k = 1; intro.iris = 0; intro.letters = 1; Object.assign(S, { build: 1, draw: 1, grow: 1, line: 0 }) }
  const text = () => { carver.set($('.hero-side'), true); $('.hero-side').classList.add('on') }
  if (reduce || scrollNow() > layout.H * 0.5 || location.hash.length > 1) { finish(); text(); return }
  const tl = (intro.tl = gsap.timeline({ onComplete: finish }))
  tl.to(intro, { iris: 0.45, duration: 1.15, ease: 'power3.out' }, 0)
    .to(S, { line: 0.95, duration: 0.3 }, 0).to(S, { draw: 1, duration: 1.7, ease: 'power1.inOut' }, 0.05)
    .to(S, { build: 1, duration: 2.5, ease: 'power1.inOut' }, 1.05).to(intro, { hour: 7.5, duration: 2.9, ease: 'power1.inOut' }, 0.9)
    .to(S, { grow: 1, duration: 1.7, ease: 'none' }, 2.2).to(S, { line: 0, duration: 1.2 }, 2.7)
    .to(intro, { iris: 0, duration: 1.5, ease: 'power3.inOut' }, 2.0).to(intro, { letters: 1, duration: 1.9, ease: 'power2.out' }, 2.5)
    .add(text, 2.9).to(intro, { k: 1, duration: 0.6 }, 3.6)
  intro.rush = () => { if (!intro.done) tl.timeScale(5) }
}

// --- text blocks come and go with progress -----------------------------------------------------------------------------------------
const steps = $$('[data-on]').map((el) => ({ el, sec: el.closest('section').id, from: +el.dataset.on.split(' ')[0], to: +el.dataset.on.split(' ')[1], on: false }))
const heroLines = $$('h1 .line'), heroSide = $('.hero-side')
let heroOn = null
function text(y) {
  const p = director.progress('home', y), h = p < 0.5
  if (h !== heroOn) { heroOn = h; heroLines.forEach((l) => { l.classList.toggle('on', h); carver.set(l, h) }); if (intro.done || !h) { heroSide.classList.toggle('on', h); carver.set(heroSide, h) } }
  let floor = ''
  for (const s of steps) {
    const q = director.progress(s.sec, y), on = q >= s.from && q < s.to
    if (on !== s.on) { s.on = on; s.el.classList.toggle('on', on); if (s.el.dataset.carve) carver.set(s.el, on) }
    if (on && s.el.dataset.floor) floor = s.el.dataset.floor
  }
  house.show(floor)
}
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); seen.unobserve(e.target) } }), { threshold: 0.22, rootMargin: '0px 0px -8% 0px' })
$$('.process li,.process .shutter,.studio-copy,.porch-copy').forEach((e) => seen.observe(e))

// --- clock -------------------------------------------------------------------------------------------------------------------------
const hh = $('.clock b'), mm = $$('.clock b')[1]
let shown = ''
function showClock(h) { const t = clock(h); if (t === shown) return; shown = t; const [a, b] = t.split(':'); hh.textContent = a; mm.textContent = b }

// --- every frame ---------------------------------------------------------------------------------------------------------------------
const T = { ...director.BASE }, C = { ...director.BASE }, STAGE = ['tx', 'ty', 'tz', 'sw', 'sh', 'az', 'el', 'fov', 'rx', 'ry', 'rw', 'rh', 'l1', 'l2', 'l3', 'open', 'blow', 'house', 'tilt', 'focus', 'haze', 'grid', 'dim']
const RESTS = [['home', 0], ['house', 0.1], ['house', 0.35], ['house', 0.6], ['house', 0.86], ['work', 0.06], ['work', 0.3], ['light', 0.22], ['light', 0.8], ['studio', 0]]
let rest = -1
function hold(y) { // with reduced motion the camera does not fly: it rests at fixed views and fades from one to the next
  let i = 0; const at = (r) => director.sec[r[0]].top + r[1] * director.sec[r[0]].len
  for (let j = 1; j < RESTS.length; j++) if (y >= (at(RESTS[j]) + at(RESTS[j - 1])) / 2 || (RESTS[j][0] !== RESTS[j - 1][0] && y >= director.sec[RESTS[j][0]].top - 2)) i = j
  if (i !== rest) { rest = i; canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }) }
  const cards = T.cards; director.sample(at(RESTS[i]), T); T.cards = cards
}
const still = $('#still')
const perf = { sum: 0, n: 0, px: 1, max: 1, downs: 0 }
let first = true, lastY = 0, vel = 0
function tick(time, deltaMs) {
  const dt = Math.min(deltaMs / 1000, 0.05)
  lenis?.raf(time * 1000)
  const y = scrollNow()
  vel += ((y - lastY) / Math.max(dt, 0.004) - vel) * Math.min(1, dt * 8); lastY = y
  director.sample(y, T)
  if (reduce) hold(y)
  const k = first || reduce ? 1 : 1 - Math.exp(-dt * (lenis ? 14 : 9))
  for (const n in T) C[n] = n === 'house' ? T[n] : C[n] + (T[n] - C[n]) * k
  first = false
  for (const n of STAGE) S[n] = C[n]
  S.letters = C.letters * intro.letters; S.expo = 1.22
  // what time is it
  let h = mix(intro.hour, C.hour, intro.k)
  const w = sun.k * sstep(0.01, 0.06, director.progress('light', y)) * (1 - sstep(0.49, 0.57, director.progress('light', y)))
  h = mix(h, sun.hour, w); h = mix(h, look.hour, look.k)
  if (night.k > 0) h = night.k <= 1 ? mix(h, Math.max(h, 21.7), night.k) : mix(21.7, 24 + h, night.k - 1)
  S.hour = h % 24; S.decl = mix(SEASONS.spring, sun.decl ?? SEASONS.spring, sstep(-0.05, 0.04, director.progress('light', y)) * (1 - sstep(0.6, 0.8, director.progress('light', y))))
  light = sky(S.hour, S.decl); showClock(S.hour); theme()
  const iris = Math.max(C.iris, intro.iris)
  windowShape(iris)
  if (iris > 0.12) S.dim *= 1 - iris
  text(y); carver.update(dt)
  if (layout.phone && C.arc < 0.02 && C.dim < 0.02) { const top = 60 + layout.sat, bottom = carver.floor; S.ry = top / layout.CH; S.rh = Math.max(120, bottom - top - 8) / layout.CH }   // on a phone the house fills whatever the words leave free
  updateLens(dt, director.progress('home', y))
  plan.goTo(director.room(y)); plan.update(dt, light); cord.update(dt, reduce ? 0 : clamp(vel / 900, -1, 1) * -1)
  work.update(dt, C.cards, y); studio.update(dt, y); contact.update(dt, y)
  if (!stage) { const v = C.dim > 0.1 ? 'night' : C.open > 0.5 ? 'open' : 'day'; if (v !== still.dataset.v) still.dataset.v = v; still.style.opacity = S.fade ? 1 - clamp(iris * 1.4) : 0 }
  const blank = S.fade === 0
  if (blank !== tick.blank) { tick.blank = blank; canvas.style.visibility = blank ? 'hidden' : ''; root.classList.toggle('solid', blank) }
  if (stage) { if (!blank) stage.render(dt); if (C.thread > 0.004 || C.arc > 0.01) win.setAttribute('d', carver.outline()); house.update(C.thread) }
  lightSec.update(dt, C.arc, y, light, C.hour)
  // keep it smooth: give up a little sharpness before giving up frames
  if (stage && intro.done && document.visibilityState === 'visible') {
    perf.sum += deltaMs; perf.n++
    if (perf.n === 45) { const avg = perf.sum / perf.n; perf.sum = perf.n = 0; if (avg > 25 && perf.downs < 4 && perf.px > 0.75) { perf.downs++; perf.px = Math.max(0.75, perf.px * 0.82); stage.resize(layout.W, layout.CH, perf.px) } }
  }
}

// --- sizes ---------------------------------------------------------------------------------------------------------------------------
let cast = null, lastW = 0, lastSal = 0, lastKind = null
function resize(force) {
  const oldCH = layout.CH, oldW = layout.W
  measure()
  const { W, H, CH, phone, short } = layout, kind = phone ? 'phone' : short ? 'short' : 'wide'
  if (force === true || W !== lastW || layout.sal !== lastSal || kind !== lastKind) {
    lastW = W; lastSal = layout.sal
    plan.build(phone ? W - 16 : short ? clamp(W - 340 - layout.sal * 2, 300, 560) : Math.min(740, W - 430), phone, short)
    fixLines(document, '.step h2,.step h3,.step .big,.studio-copy h2,.process h3')
    if (kind !== lastKind) { lastKind = kind; cast?.arrange(); cord.setLength({ phone: 44, short: 30, wide: 60 }[kind]) }
  }
  if (phone) root.style.setProperty('--hero-b', Math.round($('.hero-side').offsetHeight + $('h1').offsetHeight + 86 + 22) + 'px')
  if (stage && (force === true || CH !== oldCH || W !== oldW)) {
    const cap = tier === 'high' ? 2 : tier === 'mid' ? 2 : 1.4, budget = tier === 'high' ? 3.6e6 : 1.5e6
    perf.max = Math.min(devicePixelRatio || 1, cap, Math.sqrt(budget / (W * CH))); perf.px = perf.downs ? Math.min(perf.px, perf.max) : perf.max
    stage.resize(W, CH, perf.px)
  }
  director.build(); work.resize(); lightSec.resize(); studio.resize()
}
addEventListener('resize', () => resize())
new ResizeObserver(() => { director.build(); studio.resize() }).observe($('#main'))

// --- start ---------------------------------------------------------------------------------------------------------------------------
async function start() {
  resize(true)
  heroLines.forEach((l) => l.classList.add('on'))
  const p = { v: 0 }, ref = (v) => gsap.to(p, { v, duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: () => plan.draw(p.v) })
  root.classList.add('drafting'); ref(0.25)
  document.fonts?.ready.then(() => resize(true))
  if (location.hash.length > 1) { const id = location.hash.slice(1); requestAnimationFrame(() => { if (director.sec[id]) window.scrollTo(0, director.landing(id)); lenis?.scrollTo(window.scrollY, { immediate: true }) }) }
  gsap.ticker.lagSmoothing(0); gsap.ticker.add(tick)
  if (stage) {
    try {
      const base = new URL('./model/', document.baseURI).href
      const [model, c] = await Promise.all([stage.load(base, { size: tier === 'high' ? '' : '-s', onProgress: (v) => ref(0.25 + v * 0.75) }), loadCast(stage, base + 'cast.json', layout)])
      cast = c; house.init(model); stage.dirty()
      $('#home .pin').addEventListener('click', (e) => { const g = cast.where(); if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 44) cast.kick() })
    } catch (e) { // the model did not arrive: start again with pictures instead
      console.error(e)
      try { sessionStorage.setItem('storey-plain', '1'); location.reload(); return } catch { stage = null; ctx.stage = null }
    }
  }
  if (!stage) { root.classList.add('flat'); canvas.style.display = 'none' }
  ref(1); open(); work.preload?.(); setTimeout(() => lightSec.preload(), 2500)
}
start()
if (import.meta.env.DEV) Object.assign(window, { lightSec, studio, contact, snap: () => { first = true }, lens, S, stage, director, layout, intro, go, night, sun, carver, plan, work, tick, gsap, lenis, C, T, look, perf })
