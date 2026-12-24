/* The house you can open, shown the way four of the references show a building: a drawing going up, a live home, a power map, a night watch.
   One real 3D house does all four. Scrolling moves from look to look, every dial and switch acts on the model. */
import { $, $$, clamp, mix, span, smooth, out3, calm, svg, Spring, near, icon } from './lib.js'
import { ruled } from './sheet.js'

const LOOKS = [
  { hour: 11.2, top: [0.945, 0.945, 0.957], low: [0.955, 0.95, 0.95], foot: [1, 0.62, 0.24, 0.95], shade: [0.36, 0.2, 0.1], ink: [0.16, 0.15, 0.16], line: 0.8, build: 0.46, open: 1, grow: 0, az: 142, el: 33, sw: 33, sh: 24, ty: 3.7, clay: 0, mono: 0, expo: 1.05, lamps: 0, glow: 1, grid: 0, l1: 0, l2: 0, l3: 0 },
  { hour: 10.4, top: [0.8, 0.83, 0.93], low: [0.905, 0.9, 0.97], foot: [0.93, 0.92, 0.99, 0], shade: [0.24, 0.18, 0.46], ink: [0.42, 0.32, 0.86], line: 0.25, build: 1, open: 1, grow: 0, az: 148, el: 40, sw: 32, sh: 24, ty: 2.2, clay: 0, mono: 0, expo: 1, lamps: 0.3, glow: 1, grid: 0, l1: 0, l2: 0, l3: 0 },
  { hour: 14.5, top: [0.5, 0.45, 0.43], low: [0.7, 0.64, 0.61], foot: [0.7, 0.6, 0.55, 0], shade: [0.17, 0.11, 0.09], ink: [0.4, 0.3, 0.3], line: 0, build: 1, open: 0, grow: 1, az: 156, el: 38, sw: 46, sh: 33, ty: 1.6, clay: 0.8, mono: 0.55, expo: 1, lamps: 0.25, glow: 1, grid: 0, l1: 0, l2: 0, l3: 0 },
  { hour: 9.2, top: [0.035, 0.045, 0.07], low: [0.1, 0.125, 0.16], foot: [0.1, 0.12, 0.16, 0], shade: [0.01, 0.012, 0.02], ink: [0.4, 0.4, 0.45], line: 0, build: 1, open: 0, grow: 1, az: 214, el: 30, sw: 32, sh: 24, ty: 4, clay: 1, mono: 1, expo: 0.54, lamps: 0.7, glow: 0.5, grid: 0.8, l1: 0, l2: 0, l3: 0 },
]
const TALL = [{ sw: 29, ty: 3.6 }, { sw: 28.5, ty: 2.9 }, { sw: 47, ty: 1 }, { sw: 30, ty: 3.4 }]
const EDGE = [0.55, 1.25, 1.65, 2.45, 2.85, 3.65, 4.05, 4.94, 5.2]          // in screens of scroll: when each look is reached and left
const ROOMS = [
  ['Living', 0, -4.75, 1.2, 3.55, 0, 480], ['Hall', 0, -4.4, 1.2, -2.75, -1, 510], ['Kitchen', 0, 2.6, 1.7, -4.4, 1, 640], ['Library', 1, -5, 4.4, 3.1, 0, 450], ['Music', 1, -4.1, 4.6, -3, 0, 520], ['Studio', 1, 3.3, 4.7, -4.75, -1, 610],
  ['Bedroom', 2, -6, 7.4, 1, -2, 430], ['Bath', 2, -6.6, 7.3, -3.2, 2, 560], ['Small bedroom', 2, 0.6, 7.4, -5, -1, 470],
]
const PART = ['ground', 'first', 'second']
const TRADES = [['Ground works', 1, 10], ['Walls and floors', 6, 24], ['Roof', 19, 29], ['Wires and pipes', 21, 35], ['Kitchen and stairs', 30, 43]]
// the power look works on the ground in steps to the right and towards the viewer, seen from its own corner
const C = [0.7, 0.9], RT = [0.913, -0.407], TO = [0.407, 0.913], G = (a, b, y = -2.2) => [C[0] + RT[0] * a + TO[0] * b, y, C[1] + RT[1] * a + TO[1] * b]
const THINGS = [
  { id: 'tank', up: 1, name: 'Hot water', at: [-18, -10.5], wire: [[-14.1, -5], [-18, -5], [-18, -8.2]] }, { id: 'battery', name: 'Battery', at: [-18.5, 8], wire: [[-14.6, 3], [-18.5, 3], [-18.5, 6]] },
  { id: 'street', up: 1, name: 'Street', at: [17.5, -11.5], wire: [[13.4, -6.6], [17.5, -6.6], [17.5, -10]] }, { id: 'pump', name: 'Heat pump', at: [20.5, 0], wire: [[15.1, 0], [18.2, 0]] }, { id: 'car', name: 'Car', at: [16.5, 11.5], wire: [[12.6, 8.2], [16.5, 8.2], [16.5, 9.6]] },
]

/* one spring day of sun, use, battery, car and street, stepped through every quarter of an hour */
const DAY = (() => {
  const out = []; let bat = 2.4, car = 31
  for (let h = 6; h <= 22.01; h += 0.25) {
    const sun = 7.4 * Math.max(0, Math.sin((Math.PI * (h - 6.6)) / 12.7)) ** 1.25 * (h > 6.6 && h < 19.3 ? 1 : 0), use = 0.55 + 1.1 * Math.exp(-(((h - 7.6) / 1) ** 2)) + 0.55 * Math.exp(-(((h - 12.8) / 1.6) ** 2)) + 2.1 * Math.exp(-(((h - 19.2) / 1.7) ** 2))
    let left = sun - use, toBat = 0, toCar = 0, street = 0
    if (left > 0) { toBat = Math.min(left, 3.3, (10 - bat) / 0.25); left -= toBat; toCar = car < 48 ? Math.min(left, 3.6) : 0; left -= toCar; street = left } else { toBat = -Math.min(-left, 3.3, (bat - 1) / 0.25); left -= toBat; street = left }
    bat += toBat * 0.25; car += toCar * 0.25; out.push({ h, sun, use, toBat, toCar, street, bat: bat * 10, car: (car / 60) * 100 })
  }
  return out
})()
const at = (h) => DAY[clamp(Math.round((h - 6) * 4), 0, DAY.length - 1)]
const clock = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`

export function createInside({ scrollTo }) {
  const root = $('#inside'), stick = $('.stick', root), canvas = $('.model', root), flows = $('.flows', root), pinBox = $('.pins', root), kitBox = $('.kitlist', root), dock = $('.dock', root), black = $('.blackout', root), q = (s) => $(s, root)
  const small = matchMedia('(max-width:1023px),(orientation:portrait)'), low = matchMedia('(max-height:500px) and (orientation:landscape)')
  let VW = 1, VH = 1, stage = null, S = null, started = false, on = false, pos = 0, look = -2, t0 = 0, dead = false, shown = -9
  const u = { week: 20, view: 'corner', zoom: 1, floor: 1, dim: 64, lamps: true, touched: 0, temp: 21, kind: 'air', hour: 14.5, open: true, night: 17, nightLamps: false }
  const sp = { az: new Spring(0, 60, 13), el: new Spring(0, 60, 13), zoom: new Spring(1, 90, 16), l1: new Spring(2.6, 34, 10.5), l2: new Spring(40, 34, 10.5), l3: new Spring(60, 34, 10.5), build: new Spring(0.46, 50, 13), hour: new Spring(14.5, 60, 15), mark: new Spring(1, 60, 14), dusk: new Spring(0, 40, 12), spin: new Spring(0, 26, 9) }

  // ---- first look: the weeks ----
  const bars = q('.bars'), NB = 44, barEls = Array.from({ length: NB }, (_, i) => { const b = document.createElement('i'), t = (i + 1) / NB; b.style.setProperty('--h', `${(10 + 90 * (0.5 * t + 0.5 * (1 - Math.cos(Math.PI * t)) / 2)).toFixed(1)}%`); b.style.setProperty('--c', t < 0.55 ? `color-mix(in oklab,#ffc53d ${(100 - t * 60).toFixed(0)}%,#ff9a2b)` : `color-mix(in oklab,#ff9a2b ${(100 - (t - 0.55) * 200).toFixed(0)}%,#ff5a1f)`); bars.append(b); return b })
  const tradeEls = TRADES.map(([n]) => { const l = document.createElement('li'); l.innerHTML = `<span>${n}</span><b></b><i><u></u></i>`; q('.trades').append(l); return l })
  function week(w, quick) {
    u.week = w = clamp(Math.round(w), 1, NB); const t = w / NB, done = (0.5 * t + 0.5 * (1 - Math.cos(Math.PI * t)) / 2) * 100
    barEls.forEach((b, i) => b.classList.toggle('on', i < w)); bars.style.setProperty('--now', `${((w - 0.5) / NB) * 100}%`); bars.setAttribute('aria-valuenow', w); bars.setAttribute('aria-valuetext', `Week ${w}, ${Math.round(done)} per cent built`)
    q('.flag.now b').textContent = w === NB ? 'Keys' : `Week ${w}`; bars.classList.toggle('late', w > 33); bars.classList.toggle('early', w < 9); q('.wk').textContent = `Week ${w}`; q('.pc').textContent = Math.floor(done); q('.pd').textContent = `.${Math.floor((done % 1) * 10)}`; q('.togo').textContent = NB - w
    q('.left').style.setProperty('--w', `${t * 100}%`)
    tradeEls.forEach((l, i) => { const v = Math.round(span(w, TRADES[i][1] - 1, TRADES[i][2]) * 100); $('b', l).textContent = v ? `${v}%` : ''; $('u', l).style.width = `${v}%`; l.classList.toggle('done', v === 100) })
    sp.build.to = w / NB * 1.012; if (quick) sp.build.jump(sp.build.to)
  }
  /* a strip you can drag, or move with the arrow keys */
  function slider(el, get, set, step, axis = (e, r) => (e.clientX - r.left) / r.width) {
    const move = (e) => set(axis(e, el.getBoundingClientRect()))
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); el.classList.add('held'); move(e); e.preventDefault(); el.focus({ preventScroll: true }) })
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) move(e) }); el.addEventListener('pointerup', () => el.classList.remove('held')); el.addEventListener('pointercancel', () => el.classList.remove('held'))
    el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { get(d * step); e.preventDefault() } })
  }
  slider(bars, (d) => week(u.week + d), (f) => week(f * NB + 0.5), 1); week(20, true)
  $$('.views button', root).forEach((b) => b.addEventListener('click', () => { u.view = b.dataset.view; $$('.views button', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); sp.spin.to = 0 }))
  $$('.zoom button', root).forEach((b) => b.addEventListener('click', () => { u.zoom = clamp(u.zoom * (b.dataset.zoom > 0 ? 0.84 : 1.19), 0.5, 1.3) }))

  // ---- second look: the live home ----
  $$('.floors button', root).forEach((b) => b.addEventListener('click', () => floor(+b.dataset.floor)))
  function floor(n) { u.floor = n; $$('.floors button', root).forEach((x) => x.setAttribute('aria-pressed', +x.dataset.floor === n)); sp.l1.to = [40, 2.6, 0, 0][n]; sp.l2.to = [62, 40, 0, 0][n]; sp.l3.to = [84, 60, 40, 0][n]; livePins() }
  $$('.tabs button', root).forEach((b) => b.addEventListener('click', () => { u.kind = b.dataset.kind; $$('.tabs button', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); livePins() }))
  $$('.sw', root).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); b.closest('.pn')?.classList.toggle('sleep', !v && !!b.closest('.live') && !b.closest('.doors')); const n = b.getAttribute('aria-label'); if (n === 'Lamps') { u.lamps = v; u.touched = 1; livePins() } if (n === 'Lamps at night') u.nightLamps = v; if (b.closest('.status')) using(); if (n === 'Fresh air') b.parentElement.querySelector('small').textContent = v ? 'Slow' : 'Off'; if (n.startsWith('Slats')) fins() }))
  const finBox = q('.fins'); for (let i = 0; i < 9; i++) finBox.append(document.createElement('i')); let sunAt = 35
  function fins() { const v = q('.slats .sw').getAttribute('aria-checked') === 'true'; sunAt = v ? 35 : 90; finBox.style.setProperty('--r', `${sunAt}deg`); q('.deg').textContent = v ? '35°' : 'Shut'; q('.slats .row span').textContent = v ? 'Follow the sun' : 'Closed' } fins()
  const LAMPS = ['dome', 'cone', 'globe']; let lampN = 0
  $$('.pend button', root).forEach((b, i) => b.addEventListener('click', () => { lampN = (lampN + (i ? 1 : 2)) % 3; const [a, z] = $$('.pend img', root); $('.pend span', root).animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-60%)', opacity: 0 }], { duration: 180, easing: 'ease-in' }).onfinish = () => { a.src = `./lamps/${LAMPS[lampN]}-off.webp`; z.src = `./lamps/${LAMPS[lampN]}-on.webp`; $('.pend span', root).animate([{ transform: 'translateY(-70%) rotate(-5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3,1.5,.5,1)' }) } }))
  const dimEl = q('.dim'); function dim(v, touch = true) { u.dim = clamp(Math.round(v), 0, 100); if (touch) { u.touched = 1; if (!u.lamps) { u.lamps = true; q('.lampy .sw').setAttribute('aria-checked', true); q('.lampy').classList.remove('sleep') } } dimEl.style.setProperty('--n', u.dim / 100); dimEl.setAttribute('aria-valuenow', u.dim); $('b', dimEl).textContent = `${u.dim}%`; q('.pend').style.setProperty('--lit', u.dim / 100); if (u.kind === 'lamp') livePins() }
  slider(dimEl, (d) => dim(u.dim + d), (f) => dim(f * 100), 5); dim(64, false)
  const dial = q('.dial'), ds = $('svg', dial), ticks = []
  for (let i = 0; i <= 60; i++) { const a = Math.PI * (1 - i / 60), x = Math.cos(a), y = -Math.sin(a); ticks.push(svg('path', { d: `M${100 + x * 78} ${104 + y * 78}L${100 + x * 88} ${104 + y * 88}` }, ds)) } const hand = svg('path', { d: 'M100 104m0-94v18', class: 'hand' }, ds)
  function temp(v) { u.temp = clamp(Math.round(v * 2) / 2, 10, 30); const f = (u.temp - 10) / 20; ticks.forEach((t, i) => t.classList.toggle('on', i / 60 <= f + 0.001)); hand.setAttribute('transform', `rotate(${(-90 + f * 180).toFixed(1)} 100 104)`); $('b', dial).textContent = `${u.temp}°`; dial.setAttribute('aria-valuenow', u.temp); if (u.kind === 'heat') livePins() }
  slider(dial, (d) => temp(u.temp + d), (f) => temp(10 + f * 20), 0.5, (e, r) => clamp(1 - Math.atan2(Math.max(0, r.top + r.height * 0.94 - e.clientY), e.clientX - r.left - r.width / 2) / Math.PI)); temp(21)
  q('.door').addEventListener('click', (e) => { const b = e.currentTarget, v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); $('i', b).innerHTML = icon(v ? 'lock' : 'open'); $('small', b).textContent = v ? 'Locked' : 'Open' })

  // ---- third look: power ----
  const cv = q('.curve'), cs = $('svg', cv), X = (h) => ((h - 6) / 16) * 260, Y = (v) => 92 - v * 11.4
  { const g = svg('linearGradient', { id: 'sun-fill', x1: 0, y1: 0, x2: 0, y2: 1 }, svg('defs', {}, cs)); svg('stop', { offset: 0, 'stop-color': '#ffb24a', 'stop-opacity': 0.95 }, g); svg('stop', { offset: 1, 'stop-color': '#ff7a3a', 'stop-opacity': 0.08 }, g); svg('path', { d: `M0 96L${DAY.map((d) => `${X(d.h).toFixed(1)} ${Y(d.sun).toFixed(1)}`).join('L')}L260 96Z`, fill: 'url(#sun-fill)' }, cs); svg('path', { d: `M${DAY.map((d) => `${X(d.h).toFixed(1)} ${Y(d.use).toFixed(1)}`).join('L')}`, class: 'use' }, cs) }
  const ga = $('svg', q('.arc')), gt = Array.from({ length: 45 }, (_, i) => { const a = Math.PI * (1.08 - (i / 44) * 1.16), x = Math.cos(a), y = -Math.sin(a); return svg('path', { d: `M${100 + x * 70} ${98 + y * 70}L${100 + x * 92} ${98 + y * 92}` }, ga) })
  function hour(h) {
    u.hour = h = clamp(Math.round(h * 4) / 4, 6, 22); sp.hour.to = h; const d = at(h); cv.style.setProperty('--h', `${((h - 6) / 16) * 100}%`); cv.setAttribute('aria-valuenow', Math.round(h)); cv.setAttribute('aria-valuetext', clock(h))
    q('.when').textContent = clock(h); q('.kw').textContent = d.sun.toFixed(1); gt.forEach((t, i) => t.classList.toggle('on', i / 44 < d.sun / 7.6)); q('.nb').textContent = Math.round(d.bat); q('.nu').textContent = d.use.toFixed(1); q('.nc').textContent = Math.round(d.car); q('.ng').textContent = Math.abs(d.street).toFixed(1); q('.gl').textContent = d.street < -0.05 ? 'Bought' : 'Sold'
    const f = { tank: d.use * 0.25, pump: d.use * 0.35, battery: d.toBat, car: d.toCar, street: d.street }, night = d.sun < 0.15
    THINGS.forEach((g) => { const v = f[g.id]; g.flow = Math.abs(v) < 0.05 ? 0 : Math.sign(v) * clamp(0.35 + Math.abs(v) * 0.3, 0.35, 1.5); g.col = g.id === 'street' ? '#ff6f61' : g.id === 'battery' && v < 0 ? '#9be3bd' : night ? (d.street < -0.05 ? '#ff6f61' : '#9be3bd') : '#ffb24a'; if (g.val) g.val.textContent = g.id === 'tank' ? `${Math.round(44 + d.sun * 1.9)}°` : g.id === 'battery' ? `${Math.round(d.bat)}%` : `${Math.abs(v).toFixed(1)} kW` })
    ringCol = night ? (d.street < -0.05 ? '#ff6f61' : '#9be3bd') : '#ffb24a'
  }
  let ringCol = '#ffb24a'
  const ringP = [svg('path', { class: 'g1' }, flows), svg('path', { class: 'g2' }, flows), svg('path', { class: 'g3' }, flows)]
  THINGS.forEach((g) => { g.p = [svg('path', { class: 'g1' }, flows), svg('path', { class: 'g2' }, flows), svg('path', { class: 'g4' }, flows)]; g.box = svg('rect', { class: 'node', width: 13, height: 13, rx: 3.5 }, flows); g.im = document.createElement('img'); g.im.alt = ''; g.im.dataset.src = `./inside/${g.id}.webp`; kitBox.append(g.im); g.tag = document.createElement('p'); g.tag.className = 'thing'; g.tag.innerHTML = `${g.name} <b></b>`; kitBox.append(g.tag); g.val = g.tag.lastChild; g.off = 0 })
  slider(cv, (d) => hour(u.hour + d), (f) => hour(6 + f * 16), 0.5); hour(14.5)

  // ---- fourth look: night watch ----
  const comb = q('.comb'), cells = Array.from({ length: 18 }, (_, i) => { const b = document.createElement('i'), r = Math.floor(i / 6); b.style.setProperty('--x', (i % 6) + (r % 2 ? 0.5 : 0)); b.style.setProperty('--y', r); if (i === 8) b.className = 'red'; comb.append(b); return b })
  const nd = $('.using svg', root), beads = [0, 1, 2].flatMap((r) => Array.from({ length: 26 + r * 5 }, (_, i) => { const n = 26 + r * 5, a = Math.PI * (1.2 - (i / (n - 1)) * 1.4), z = 46 + r * 9; return svg('circle', { cx: (100 + Math.cos(a) * z).toFixed(1), cy: (78 - Math.sin(a) * z).toFixed(1), r: 2.3 - r * 0.35, 'data-f': (i / (n - 1) + r * 0.07).toFixed(3) }, nd) }))
  function using() { const on = (n) => q(`.status [aria-label="${n}"]`).getAttribute('aria-checked') === 'true', v = 0.12 + (on('Alarm') ? 0.02 : 0) + (on('Path lights') ? 0.06 : 0) + (on('Lamps at night') ? 0.34 : 0) + Math.max(0, u.night - 12) * 0.02; $('.using b', root).textContent = v.toFixed(2); beads.forEach((c) => c.classList.toggle('on', +c.dataset.f < v / 0.72)) }
  const alarm = q('.alarm'), alBtn = $('button', alarm)
  alBtn.addEventListener('click', () => { u.open = !u.open; sp.mark.to = u.open ? 1 : 0; alarm.classList.toggle('fine', !u.open); $('b', alarm).innerHTML = u.open ? 'Window open,<br> top bedroom' : 'All shut.<br> Good night'; $('i', alarm).innerHTML = icon(u.open ? 'warn' : 'check'); alBtn.textContent = u.open ? 'Close it' : 'Open it again'; cells[8].className = u.open ? 'red' : 'was'; q('.wd').textContent = u.open ? '17 of 18' : '18 of 18' })
  $$('.two button', root).forEach((b, i) => b.addEventListener('click', () => { $$('.two button', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); night(i ? 14 : 17) }))
  const sl = q('.slide'); function night(v) { u.night = clamp(Math.round(v * 2) / 2, 12, 21); sl.style.setProperty('--n', (u.night - 12) / 9); $('b', sl).textContent = `${u.night}°`; sl.setAttribute('aria-valuenow', u.night); $$('.data dd', root)[3].textContent = `${u.night}°`; using() } slider(sl, (d) => night(u.night + d), (f) => night(12 + f * 9), 0.5); night(17)

  // ---- pins ----
  const pin = (html, cls, pos3, part) => { const e = document.createElement('div'); e.className = `p3 ${cls}`; e.innerHTML = html; pinBox.append(e); return { e, pos3, part, o: {} } }
  const planPins = [pin(`<div class="kitch"><p>Kitchen fitting<small>week 30 to 43</small></p><b class="kp"></b></div><u></u>`, 'noted', [2.6, 1.2, -4.4], 'ground'), pin('<s></s><span>Library</span>', 'dot', [-5, 4.4, 3.1], 'first'), pin('<s></s><span>Pool</span>', 'dot', [6.5, -0.4, 9.5], 'site'), pin('<s></s><span>Courtyard</span>', 'dot', [3.2, 0.4, 3.2], 'ground')]
  const rooms = ROOMS.map((r) => ({ ...pin(`<i></i><p><b></b>${r[0]}</p>`, 'drop', [r[2], r[3], r[4]], PART[r[1]]), r }))
  function livePins() { rooms.forEach((p) => { const [, f, , , , warm, air] = p.r, k = u.kind; p.show = f === Math.min(u.floor, 2) && u.floor < 3; $('i', p.e).innerHTML = icon(k === 'lamp' ? 'lamp' : k); $('b', p.e).textContent = k === 'air' ? (air > 600 ? 'Stuffy' : 'Fresh') : k === 'heat' ? `${u.temp + warm}°` : u.lamps ? `${clamp(u.dim + (air % 9) * 2 - 8, 1, 100)}%` : 'Off'; p.e.classList.toggle('dark', k === 'lamp' && !u.lamps); p.e.classList.toggle('odd', k === 'air' && air > 600) }) }
  floor(1); u.touched = 0

  // ---- the dock on the rim of the turntable ----
  const dockB = $$('button', dock), DS = $('svg', dock), tray = $('.tray', dock), rim = $('.rim', dock), mark = $('.mark', dock); let R = 760, gap = 0.12, DW = 520, DH = 132
  dockB.forEach((b, i) => b.addEventListener('click', () => go(i)))
  function go(i) { const y = root.getBoundingClientRect().top + scrollY; scrollTo(root, { extra: ([0.9, 2.05, 3.25, 4.4][i]) * VH, y }) }
  function dockSize() {
    DW = dock.offsetWidth; DH = dock.offsetHeight; const m = small.matches, T = m ? 50 : 62, n = 3; R = m ? 520 : 820; gap = (DW - (m ? 96 : 150)) / n / R; const cy = DH - (m ? 12 : 16) - R, cx = DW / 2, P = (a, r) => `${(cx + Math.sin(a) * r).toFixed(1)} ${(cy + Math.cos(a) * r).toFixed(1)}`, a = gap * 1.5 + (m ? 38 : 58) / R, r1 = R, r0 = R - T - 8, c = 18
    DS.setAttribute('viewBox', `0 0 ${DW} ${DH}`); tray.setAttribute('d', `M${P(-a + c / R, r1)}A${R} ${R} 0 0 0 ${P(a - c / R, r1)}Q${P(a, r1)} ${P(a, r1 - c)}L${P(a, r0 + c)}Q${P(a, r0)} ${P(a - c / R, r0)}A${r0} ${r0} 0 0 1 ${P(-a + c / R, r0)}Q${P(-a, r0)} ${P(-a, r0 + c)}L${P(-a, r1 - c)}Q${P(-a, r1)} ${P(-a + c / R, r1)}Z`)
    const e = a + 0.09, rr = r0 - (m ? 28 : 34); rim.setAttribute('d', `M${P(-e, rr)}A${rr} ${rr} 0 0 0 ${P(e, rr)}`)
    dockB.forEach((b, i) => { const g = (i - 1.5) * gap, r = R - T / 2 - 4; b.style.transform = `translate(${(cx + Math.sin(g) * r).toFixed(1)}px,${(cy + Math.cos(g) * r).toFixed(1)}px) rotate(${(-g * 57.3).toFixed(2)}deg)` }); dock.dataset.rr = rr; dock.dataset.cy = cy
  }

  // ---- turning it by hand ----
  let drag = null, vel = 0
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, a: sp.spin.v, id: e.pointerId, go: e.pointerType === 'mouse', t: e.timeStamp }; vel = 0; if (drag.go) canvas.setPointerCapture(e.pointerId) })
  canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x; if (!drag.go && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) { drag.go = true; canvas.setPointerCapture(e.pointerId) } if (drag.go) { const v = drag.a - dx * (small.matches ? 0.42 : 0.26), d = Math.max(1, e.timeStamp - drag.t); vel = (v - sp.spin.v) / d; drag.t = e.timeStamp; sp.spin.jump(v); root.classList.add('turned') } })
  const drop = () => { if (drag?.go) { sp.spin.to = sp.spin.v + clamp(vel * 260, -70, 70) } drag = null }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop)

  // ---- loading ----
  const perf = { px: 1, max: 1, sum: 0, n: 0, wait: 40 }
  async function start() {
    if (started) return; started = true
    $$('img[data-src]', root).forEach((im) => { im.src = im.dataset.src })
    try {
      const { createStage, S: s } = await import('../stage/stage.js'), touch = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory || 8, tier = touch || small.matches ? (mem <= 3 ? 'low' : 'mid') : mem <= 4 ? 'mid' : 'high'
      const st = createStage(canvas, { tier }); S = s; perf.budget = tier === 'high' ? 3.4e6 : 1.4e6; perf.cap = tier === 'low' ? 1.4 : 2
      Object.assign(S, { skin: 1, rim: 0, r0: 0, r1: 0, r2: 0, r3: 0, wx: 0, wy: 0, haze: 0, tilt: 0, fish: 0, dim: 0, letters: 0, blow: 0, wind: calm.matches ? 0 : 1, floor: 1, decl: 6, tx: 0.6, tz: 0.6, mark: [-6, 7.4, 1], markSize: [2.6, 1.7, 2.8], draw: 0, build: 0 })
      stage = st; resize(); await st.load('./model/', { size: tier === 'high' && !navigator.connection?.saveData ? '' : '-s' }); root.classList.add('real'); t0 = 0
    } catch (e) { dead = true; stage = null; root.classList.add('flat'); shot(Math.max(0, look)); if (import.meta.env.DEV) console.warn('3D house not shown', e) }
  }
  const still = q('.still'), shot = (i) => { const f = `./inside/${['plan', 'live', 'power', 'watch'][i]}-${small.matches && !low.matches ? 'p' : 'l'}.webp`; if (still.getAttribute('src') !== f) still.src = f }      // shown while the model loads, and where 3D is not possible
  near(root, start, '260% 0px')
  let laid = 0
  const sheet = ruled(stick, $('.flows', root)); let ghost = -1
  function resize() {
    VW = stick.clientWidth; VH = stick.clientHeight; sheet.draw(VW, VH); THINGS.forEach((g) => { g.w = 0 }); flows.setAttribute('viewBox', `0 0 ${VW} ${VH}`); dockSize(); shown = -9; laid++
    if (stage) { perf.max = Math.min(devicePixelRatio || 1, perf.cap, Math.sqrt(perf.budget / (VW * VH))); perf.px = Math.min(perf.px === 1 ? perf.max : perf.px, perf.max); stage.resize(VW, VH, perf.px); S.ww = VW; S.wh = VH }
  }

  const pose = {}
  function blend(p) {
    const a = Math.floor(clamp(p, 0, 3)), b = Math.min(3, a + 1), f = p - a, A = LOOKS[a], B = LOOKS[b], m = small.matches && !low.matches
    for (const k in A) pose[k] = Array.isArray(A[k]) ? A[k].map((v, i) => mix(v, B[k][i], f)) : mix(m && k in TALL[a] ? TALL[a][k] : A[k], m && k in TALL[b] ? TALL[b][k] : B[k], f)
    return pose
  }
  const put = (p, show) => { if (!show) { if (p.vis !== 0) { p.vis = 0; p.e.classList.remove('on') } return } const y = p.part && p.part !== 'site' ? { ground: 0, first: S.l1, second: S.l2 }[p.part] : 0; stage.project(p.pos3[0], p.pos3[1] + y, p.pos3[2], p.o); p.e.style.transform = `translate(${p.o.x.toFixed(1)}px,${p.o.y.toFixed(1)}px)`; if (p.vis !== 1) { p.vis = 1; p.e.classList.add('on') } }
  const line3 = (pts) => { const o = pts.map(([a, b]) => { const g = stage.project(...G(a, b)); return [g.x, g.y] }); if (o.length === 2) return `M${o[0].map((v) => v.toFixed(1))}L${o[1].map((v) => v.toFixed(1))}`; let d = `M${o[0].map((v) => v.toFixed(1))}`; for (let i = 1; i < o.length - 1; i++) { const [p0, p1, p2] = [o[i - 1], o[i], o[i + 1]], l0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), r = Math.min(14, l0 / 2, l2 / 2); d += `L${(p1[0] - ((p1[0] - p0[0]) / l0) * r).toFixed(1)} ${(p1[1] - ((p1[1] - p0[1]) / l0) * r).toFixed(1)}Q${p1.map((v) => v.toFixed(1))} ${(p1[0] + ((p2[0] - p1[0]) / l2) * r).toFixed(1)} ${(p1[1] + ((p2[1] - p1[1]) / l2) * r).toFixed(1)}` } return `${d}L${o[o.length - 1].map((v) => v.toFixed(1))}` }

  return {
    resize, start, go, u, sp, get stage() { return stage }, get pos() { return pos },
    frame(now, dt) {
      const r = root.getBoundingClientRect(), vis = r.top <= 0.5 && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('on', on); if (!on) look = -2 } if (!on) return
      const y = -r.top / VH, seg = (i) => smooth(span(y, EDGE[i], EDGE[i + 1])); pos = seg(1) + seg(3) + seg(5)
      const intro = span(y, 0, EDGE[0]), gone = smooth(span(y, EDGE[7], EDGE[8])), near3 = Math.round(pos), sure = Math.abs(pos - near3) < 0.3 && y > 0.34 && gone < 0.3, nl = sure ? near3 : -1
      if (nl !== look) { look = nl; stick.dataset.look = nl; root.classList.toggle('now-dark', pos > 2.5); if (nl > 0 && nl !== 0) sp.spin.to = 0; dockB.forEach((b, i) => b.setAttribute('aria-pressed', i === near3)); }
      if (y > 0.3 && !root.classList.contains('real')) shot(near3)
      dock.classList.toggle('in', y > 0.42 && gone < 0.25); black.style.opacity = gone
      if (Math.abs(pos - shown) > 0.0004) { shown = pos; const g = (pos - 1.5) * gap, rr = +dock.dataset.rr, cx = DW / 2, cy = +dock.dataset.cy; mark.setAttribute('transform', `translate(${(cx + Math.sin(g) * rr).toFixed(1)} ${(cy + Math.cos(g) * rr).toFixed(1)}) rotate(${(-g * 57.3).toFixed(2)})`) }
      const gh = 1 - smooth(span(y, 0.12, 0.33)); if (gh !== ghost) { ghost = gh; sheet.svg.style.opacity = gh; sheet.svg.style.visibility = gh ? '' : 'hidden' }          // the empty sheet makes room for the house
      if (!stage) return
      t0 += dt; const w = LOOKS.map((_, i) => clamp(1 - Math.abs(pos - i))), P = blend(pos), m = small.matches && !low.matches
      sp.az.to = { corner: 0, front: 38, top: 38 }[u.view]; sp.el.to = { corner: 0, front: -24, top: 53 }[u.view]; sp.zoom.to = u.zoom; sp.dusk.to = u.touched && u.lamps ? 1 : 0
      for (const k in sp) sp[k].step(dt)
      for (const k of ['line', 'open', 'grow', 'ty', 'clay', 'mono', 'expo', 'lamps', 'glow', 'grid', 'top', 'low', 'shade', 'ink']) S[k] = P[k]
      const z = mix(1, sp.zoom.v * (1 + 0.24 * clamp(sp.el.v / 53)), w[0]) * mix(1.12, 1, out3(intro)); S.sw = P.sw * z; S.sh = P.sh * z
      S.az = P.az + sp.az.v * w[0] + sp.spin.v + (calm.matches ? 0 : Math.sin(t0 * 0.22) * 2.2) + (1 - out3(intro)) * -26; S.el = clamp(P.el + sp.el.v * w[0], 4, 88)
      if (low.matches) Object.assign(S, { rx: mix(0.28, 0.188, w[2]), ry: 0.12, rw: mix(0.44, 0.42, w[2]), rh: 0.7 }); else if (m) Object.assign(S, { rx: 0.02, ry: 0.15, rw: 0.96, rh: clamp(0.85 - 392 / VH, VH < 700 ? mix(0.385, 0.34, w[2]) : 0.385, 0.5) }); else Object.assign(S, { rx: mix(0.25, 0.3, w[2]), ry: 0.085, rw: mix(0.52, 0.62, w[2]), rh: 0.72 })
      S.draw = calm.matches ? 1 : span(y, -0.012, 0.5); S.foot = [P.foot[0], P.foot[1], P.foot[2], P.foot[3] * smooth(span(y, 0.18, 0.6))]; S.floor = smooth(span(y, 0.12, 0.5))
      S.build = mix(sp.build.v * smooth(span(y, 0.2, 0.62)), 1, smooth(clamp(pos * 1.6))); S.grow = P.grow * (pos > 1 ? smooth(span(pos, 1.2, 2)) : 0)
      const off = smooth(span(pos, 0.25, 1)) * (1 - smooth(span(pos, 1, 1.8))); S.l1 = sp.l1.v * off; S.l2 = sp.l2.v * off; S.l3 = sp.l3.v * off
      S.hour = P.hour + (sp.hour.v - 14.5) * w[2] + 8.1 * sp.dusk.v * w[1]; if (w[1] > 0) S.lamps = mix(P.lamps, u.lamps ? 0.15 + u.dim / 100 * 1.1 : 0, w[1]); if (w[2] > 0) S.lamps = Math.max(S.lamps, span(at(u.hour).sun, 1.4, 0) * w[2]); S.markOn = clamp(sp.mark.v) * w[3] * (0.86 + 0.14 * Math.sin(t0 * 4)); if (w[3] > 0.01) S.glow = u.nightLamps ? 1 : P.glow
      const nt = span(at(u.hour).sun, 1.2, 0) * w[2], dk = clamp(sp.dusk.v) * w[1]; if (dk > 0) { S.top = S.top.map((v, i) => mix(v, [0.6, 0.6, 0.82][i], dk)); S.low = S.low.map((v, i) => mix(v, [0.84, 0.77, 0.9][i], dk)) } if (nt > 0) { S.mono = mix(S.mono, 0.94, nt); S.top = S.top.map((v, i) => mix(v, [0.13, 0.11, 0.15][i], nt * 0.86)); S.low = S.low.map((v, i) => mix(v, [0.3, 0.25, 0.27][i], nt * 0.86)) } kitBox.style.setProperty('--dark', (1 - nt * 0.55).toFixed(2))
      const td = performance.now(); if (perf.next) { perf.px = perf.next; perf.next = 0; stage.resize(VW, VH, perf.px) }; stage.render(dt)          // a new size wipes the picture, so it changes right before drawing
      // slow phones get fewer pixels, not fewer frames
      perf.sum += dt; if (++perf.n >= perf.wait) { const f = perf.sum / perf.n; perf.sum = perf.n = 0; if (f > 0.026 && perf.px > 0.7) { perf.next = Math.max(0.7, perf.px * 0.84); perf.wait = 60 } }
      // pins follow the model
      const real = root.classList.contains('real'); planPins.forEach((p) => put(p, real && look === 0)); rooms.forEach((p) => put(p, real && look === 1 && p.show)); if (look === 0) $('.kp', planPins[0].e).textContent = u.week < 30 ? 'soon' : `${Math.round(span(u.week, 29, 43) * 100)}%`
      if (look === 3 && real) { const o = stage.project(-6, 9.6, 1); if (!m && !low.matches) alarm.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; else alarm.style.transform = '' }
      // the power map
      const pw = smooth(span(w[2], 0.55, 1)); flows.style.opacity = pw; kitBox.style.opacity = pw; kitBox.classList.toggle('on', pw > 0.5)
      if (pw > 0) {
        let d = ''; for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, o = stage.project(...G(Math.cos(a) * 15.3, Math.sin(a) * 15.3)); d += `${i ? 'L' : 'M'}${o.x.toFixed(1)} ${o.y.toFixed(1)}` } ringP.forEach((e) => { e.setAttribute('d', `${d}Z`); e.style.stroke = ringCol }); ringP[2].style.strokeDashoffset = -t0 * 26
        const c0 = stage.project(...G(0, 0)), ax = c0.x, c1 = stage.project(...G(1, 0)), unit = c1.x - ax
        THINGS.forEach((g) => { const p = line3(g.wire), f = g.flow; g.p.forEach((e) => e.setAttribute('d', p)); g.off -= f * dt * 46; g.p[2].style.strokeDashoffset = g.off; g.p.forEach((e) => { e.style.stroke = g.col }); g.p[0].style.opacity = f ? 0.34 : 0; g.p[1].style.opacity = f ? 1 : 0.35; g.p[2].style.opacity = f ? 1 : 0; const n = stage.project(...G(...g.wire[g.wire.length > 2 ? 1 : 0])); g.box.setAttribute('x', n.x - 6.5); g.box.setAttribute('y', n.y - 6.5); const o = stage.project(...G(...g.at)), s = unit * 7.4 * (m ? 1.25 : 1.12); g.im.style.width = `${s.toFixed(1)}px`; g.im.style.transform = `translate(${(o.x - s / 2).toFixed(1)}px,${(o.y - s * 0.60).toFixed(1)}px)`; const half = (g.w ||= g.tag.offsetWidth) / 2 + 8; g.tag.style.transform = `translate(${clamp(o.x + (g.up ? s * -0.06 : 0), half, VW - half).toFixed(1)}px,${(o.y + s * (g.up ? -0.52 : 0.2)).toFixed(1)}px) translate(-50%,${g.up ? -100 : 0}%)` })
      }
    },
  }
}
