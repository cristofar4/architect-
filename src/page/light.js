/* Lights on, after the lamp film in the references. A lamp drops into a dark room and flickers on, a two-tone card unrolls on the wall
   behind it, a word writes itself, and small lamps line up to take their turn on the cord. Pull the lamp to switch it, choose what it
   hangs over and the cord finds the right height. */
import { $, $$, clamp, mix, span, smooth, Spring, calm, near, iris, pinhole } from './lib.js'

const LAMPS = [['moss', 'Moss', 'concrete, planted', 1], ['smoke', 'Smoke', 'dark glass', 0], ['block', 'Block', 'oak and plaster', 1], ['amber', 'Amber', 'blown glass', 0], ['night', 'Night', 'enamel, gold inside', 1], ['paper', 'Paper', 'washi on wire', 0]]
// surface: where the furniture's top sits on the screen; top: how far that top is below the upper edge of its picture; cm: lamp above it
const PLACES = [
  { id: 'table', cm: 75, y: 812, phone: 566, top: 270, note: 'Low enough to light the food, high enough to see each other.' },
  { id: 'counter', cm: 80, y: 792, phone: 546, top: 204, note: 'Clear of your head when you lean in to chop.' },
  { id: 'bed', cm: 50, y: 868, phone: 584, top: 359, note: 'Switch it off without sitting up.' },
]
const BULBS = [['255 146 62', '255 190 120'], ['255 196 118', '255 224 176'], ['255 238 210', '255 250 238']]
const BOTTOM = 0.0667, FRAME = 396, PX = 4.4                             // lamp pictures: share below the lamp, side in units, and units for a centimetre

export function createLight() {
  const root = $('#light'), stick = $('.stick', root), room = $('.room', root), plate = $('.plate', root), box = $('.hangs', root), ground = $('.ground', root), gap = $('.gap', root), minis = $('.minis', root), dark = $('.dark', root), tug = $('.tug', root), level = $('.level', root)
  const small = matchMedia('(max-width:1023px),(orientation:portrait)'), low = matchMedia('(max-height:500px) and (orientation:landscape)')
  let VW = 1, VH = 1, u = 1, k = 1, cx = 0, on = false, now = 0, place = 0, lit = 1, asked = 1, power = 0, flick = -1, pulled = false, loaded = false, mouse = null, cur = 0, open = false, top0 = -1
  const cord = new Spring(0, 52, 9.5), seat = new Spring(0, 90, 15), lv = new Spring(0.85, 90, 18), glow = new Spring(0, 120, 20)

  // ---- six lamps, each on its own cord ----
  const hangs = LAMPS.map(([id, name, , beam], i) => {
    const e = document.createElement('div'); e.className = `hang${beam ? ' beam' : ''}`
    e.innerHTML = `<i class="cord"></i><span class="halo"></span>${beam ? '<span class="cone"></span>' : ''}<button type="button" aria-label="${name} lamp, switch" aria-pressed="true" tabindex="-1"><img class="a" alt="" draggable="false"><img class="b" alt="" draggable="false"></button>`
    box.append(e); const h = { e, id, i, btn: $('button', e), a: $('.a', e), b: $('.b', e), x: new Spring(0, 34, 9.6), th: 0, w: 0, pull: new Spring(0, 260, 15), out: i !== 0 }
    grab(h); return h
  })
  const src = (id, s, st) => `./light/${id}-${st}-${s}.webp`
  function dress(h, s) { if (h.size === s) return; h.size = s; h.a.src = src(h.id, s, 'off'); h.b.src = src(h.id, s, 'on') }
  const big = () => (small.matches || navigator.connection?.saveData ? 'm' : 'l')

  function grab(h) {
    let from = null
    h.btn.addEventListener('pointerdown', (e) => { if (e.button) return; from = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', far: 0 }; h.btn.setPointerCapture(e.pointerId); h.held = !from.touch })
    h.btn.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from.far = Math.max(from.far, Math.hypot(dx, dy)); if (from.touch) { if (Math.abs(dx) > 10) { h.held = true; h.want = clamp(-dx / (cord.v + 200 * k), -0.6, 0.6) } return } h.want = clamp(-Math.atan2(dx, cord.v + 200 * k), -0.7, 0.7); h.pull.to = clamp(dy, 0, 400) ** 0.82 * 0.9; h.pull.v = h.pull.to })
    const up = () => { if (!from) return; const hard = h.pull.v > 22, tap = from.far < 7; from = null; h.held = false; h.pull.to = 0; if (tap) { h.pull.s = 520; toggle() } else if (hard) toggle() }
    h.btn.addEventListener('pointerup', up); h.btn.addEventListener('pointercancel', () => { from = null; h.held = false; h.pull.to = 0 })
    h.btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.pull.s = 520; toggle() } })
    h.btn.addEventListener('dragstart', (e) => e.preventDefault())
  }
  function toggle(v = !asked) { asked = v ? 1 : 0; if (!pulled) { pulled = true; tug.classList.add('gone') } flick = asked ? 0 : -1; if (!asked) power = 0; hangs.forEach((h) => h.btn.setAttribute('aria-pressed', !!asked)); root.classList.toggle('off', !asked) }

  // ---- the row of small lamps ----
  const tiles = LAMPS.map(([id, name, what], i) => { const l = document.createElement('li'); l.innerHTML = `<button type="button" aria-label="Hang the ${name.toLowerCase()} lamp, ${what}"><span><img class="a" alt="" draggable="false"><img class="b" alt="" draggable="false"></span><b>${name}</b><small>${what}</small></button>`; $('button', l).addEventListener('click', () => pick(i, 1)); minis.append(l); return l })
  let order = [1, 2, 3, 4, 5]
  function row() { const all = small.matches && !low.matches; tiles.forEach((l, i) => { const n = all ? i : order.indexOf(i); l.style.setProperty('--n', n < 0 ? -1 : n); l.classList.toggle('here', i === cur); $('button', l).tabIndex = n < 0 ? -1 : 0; l.toggleAttribute('data-out', n < 0); if (i === cur) $('button', l).setAttribute('aria-current', 'true'); else $('button', l).removeAttribute('aria-current') }) }
  function pick(i, dir = 1) {
    if (i === cur) return
    const a = hangs[cur], b = hangs[i]; order = order.filter((q) => q !== i); if (dir > 0) order.push(cur); else order.unshift(cur)
    a.out = dir; a.btn.tabIndex = -1; b.out = false; b.btn.tabIndex = 0; dress(b, big()); if (Math.abs(b.x.v) > 0.98 || b.gone) b.x.jump(dir); b.gone = false; b.x.to = 0; a.x.to = -dir; cur = i; row()
  }
  $('.turn.nxt', root).addEventListener('click', () => pick(order[0], 1)); $('.turn.prev', root).addEventListener('click', () => pick(order[order.length - 1], -1))
  { let sx = 0, sy = 0; plate.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY }, { passive: true }); plate.addEventListener('touchend', (e) => { const t = e.changedTouches[0], dx = t.clientX - sx; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(t.clientY - sy) * 1.6 && !e.target.closest('.level')) { if (dx < 0) pick(order[0], 1); else pick(order[order.length - 1], -1) } }) }

  // ---- what it hangs over ----
  const seats = PLACES.map((p) => { const e = document.createElement('div'); e.className = 'seat'; e.innerHTML = '<img class="a" alt=""><img class="b" alt="">'; ground.append(e); return { e, x: new Spring(1, 60, 13) } }); seats[0].x.jump(0)
  const overs = $$('.over button', root), cm = $('.cm b', root), note = $('.rule', root), gapB = $('b', gap)
  function put(n) { const d = n > place ? 1 : -1; overs.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); if (n !== place) { seats[n].x.jump(d); seats[n].x.to = 0; seats[place].x.to = -d; seat.v = PLACES[place].cm } place = n; const p = PLACES[n]; seat.to = p.cm; note.textContent = p.note; if (loaded) furnish(n); measure() }
  function furnish(n) { const s = big(), [a, b] = $$('img', seats[n].e); if (a.src) return; a.src = `./light/${PLACES[n].id}-off-${s}.webp`; b.src = `./light/${PLACES[n].id}-on-${s}.webp` }
  overs.forEach((b, i) => b.addEventListener('click', () => put(i)))
  function measure() { const p = PLACES[place], m = small.matches && !low.matches, y = m ? p.phone * (VH / 844) : p.y * u; gap.y = y; cord.to = y - p.cm * PX * k - FRAME * k * (1 - BOTTOM); if (!cord.v) cord.jump(cord.to); seats.forEach((s, i) => { const q = PLACES[i], yy = m ? q.phone * (VH / 844) : q.y * u; s.e.style.top = `${yy - q.top * k - ground.offsetTop}px`; s.e.style.width = `${1440 * k}px`; s.left = cx - 0.357 * 1440 * k - ground.offsetLeft }) }

  // ---- bulbs and brightness ----
  const bulbs = $$('.bulbs button', root); function bulb(n) { bulbs.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); room.style.setProperty('--w', BULBS[n][0]); room.style.setProperty('--ww', BULBS[n][1]); root.dataset.bulb = n } bulbs.forEach((b, i) => b.addEventListener('click', () => { bulb(i); if (!asked) toggle(true) })); bulb(1)
  function bright(v) { v = clamp(v); lv.to = v; level.style.setProperty('--v', v); level.setAttribute('aria-valuenow', Math.round(v * 100)); if (v > 0.03 && !asked) toggle(true) }
  { const set = (e) => { const r = $('span', level).getBoundingClientRect(); bright(1 - (e.clientY - r.top) / r.height) }; level.addEventListener('pointerdown', (e) => { level.setPointerCapture(e.pointerId); set(e); e.preventDefault(); level.focus({ preventScroll: true }) }); level.addEventListener('pointermove', (e) => { if (level.hasPointerCapture(e.pointerId)) set(e) }); level.addEventListener('keydown', (e) => { const d = { ArrowUp: 0.08, ArrowRight: 0.08, ArrowDown: -0.08, ArrowLeft: -0.08 }[e.key]; if (d) { e.preventDefault(); bright(lv.to + d) } }) } bright(0.85)

  function load() { if (loaded) return; loaded = true; dress(hangs[0], big()); furnish(place); tiles.forEach((l, i) => { const [a, b] = $$('img', l); a.src = src(LAMPS[i][0], 'm', 'off'); b.src = src(LAMPS[i][0], 'm', 'on') }); const rest = () => { hangs.forEach((h) => dress(h, big())); PLACES.forEach((_, i) => furnish(i)) }; setTimeout(rest, 2500) }
  near(root, load, '200% 0px'); hangs[0].btn.tabIndex = 0; hangs.slice(1).forEach((h) => { h.gone = true; h.x.jump(1) })
  stick.addEventListener('pointermove', (e) => {                       // a passing pointer nudges the lamp
    if (e.pointerType !== 'mouse') return; const h = hangs[cur], r = h.btn.getBoundingClientRect(), v = mouse ? e.clientX - mouse.x : 0
    if (!h.held && mouse && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) h.w -= clamp(v, -40, 40) * 0.011; mouse = { x: e.clientX }
  })

  function resize() {
    VW = stick.clientWidth; VH = stick.clientHeight; const m = small.matches && !low.matches
    u = Math.min(VW / 1440, VH / 900); k = m ? Math.min(0.57 * (VH / 844), VW / 600) : u; cx = m ? VW / 2 : low.matches ? plate.offsetLeft + (plate.offsetWidth - 206) / 2 : VW / 2 - 206 * u
    room.style.setProperty('--k', k); room.style.setProperty('--lx', `${cx}px`); row(); if (loaded) hangs.filter((h) => !h.gone).forEach((h) => dress(h, big())); measure(); cord.jump(cord.to); iris.r = 0
  }
  put(0); row()

  return {
    resize, pick, put, toggle,
    frame(t, dt) {
      const r = root.getBoundingClientRect(), vis = r.top <= 0.5 && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('on', on) } if (!on) return
      const y = -r.top / VH, drop = 1 - (1 - span(y, -0.01, 0.31)) ** 2.4, leave = span(y, 1.95, 2.52), want = y > 0.36; now += dt
      if (want !== open) { open = want; root.classList.toggle('open', open); if (open && asked) flick = 0; if (!open) flick = -1; tug.classList.toggle('on', open) }
      // the switch: on with a flicker, as an old tube would
      if (flick >= 0 && asked) { flick += dt; const f = flick; power = calm.matches ? 1 : f < 0.07 ? 0.7 : f < 0.14 ? 0.05 : f < 0.22 ? 0.85 : f < 0.32 ? 0.12 : 1; if (f > 0.4) { power = 1; flick = -1 } } else if (!open || !asked) power = 0
      glow.to = power; if (flick >= 0) glow.jump(power); glow.step(dt); lv.step(dt); lit = clamp(glow.v) * mix(0.25, 1, lv.v)
      // dark until the first light, daylight once somebody switches the lamp off
      const night = open ? 0 : 1 - 0.5 * (1 - (1 - span(y, -0.01, 0.15)) ** 3); dark.v = (dark.v ?? 1) + (night - (dark.v ?? 1)) * (1 - Math.exp(-dt * (open ? 9 : 14))); dark.style.opacity = dark.v < 0.004 ? 0 : dark.v
      root.classList.toggle('now-dark', y < 0.36 || leave > 0.5); const st = room.style; st.setProperty('--lit', lit.toFixed(3)); st.setProperty('--eve', clamp(glow.v).toFixed(3))
      cord.step(dt); seat.step(dt); const shownCm = Math.round(seat.v); if (gapB.t !== shownCm) { gapB.t = shownCm; gapB.textContent = `${shownCm} cm`; cm.textContent = shownCm }
      hangs.forEach((h) => {
        if (h.gone) { if (h.shown !== 0) { h.shown = 0; h.e.style.visibility = 'hidden' } return }
        if (h.shown !== 1) { h.shown = 1; h.e.style.visibility = 'visible' }
        const px = h.x.v; h.x.step(dt); const vx = ((h.x.v - px) * VW) / Math.max(dt, 0.004), lean = clamp(vx * 0.00034, -0.5, 0.5); if (h.out && Math.abs(h.x.v) > 0.985) h.gone = true
        h.pull.step(dt); if (h.held && h.want !== undefined) { h.w = (h.want - h.th) * 14; h.th += h.w * dt } else { const om = 15 * (520 / Math.max(320, cord.v + 260)); h.w += (om * (lean - Math.sin(h.th)) - h.w * 0.85) * dt; h.th += h.w * dt; h.want = undefined }
        const up = h.i === cur ? (1 - drop) * (cord.v + FRAME * k + 60) : 0
        if (h.i === cur && top0 >= 0 && drop > 0 && drop < 1) h.w += (drop - top0) * 0.7
        h.e.style.transform = `translate(${(cx + h.x.v * VW * 0.86).toFixed(1)}px,${(-40 - up).toFixed(1)}px) rotate(${(calm.matches ? 0 : h.th).toFixed(5)}rad)`; h.e.style.setProperty('--len', `${(cord.v + 40 + h.pull.v).toFixed(1)}px`)
      }); top0 = drop
      seats.forEach((s) => { s.x.step(dt); const w = 1440 * k, out = s.x.v; s.e.style.transform = `translateX(${(s.left + out * (VW + w * 0.1)).toFixed(1)}px)`; s.e.style.visibility = Math.abs(out) > 0.99 ? 'hidden' : 'visible' })
      const b = cord.v + FRAME * k * (1 - BOTTOM); gap.style.transform = `translate(${(cx + (small.matches ? 150 : 187) * k).toFixed(1)}px,${b.toFixed(1)}px)`; gap.style.height = `${Math.max(0, gap.y - b).toFixed(1)}px`
      // it ends as the film does: a circle closes on the lamp
      if (leave > 0) { const far = Math.hypot(VW, VH), e = 1 - (1 - leave) ** 2.4; iris.x = cx; iris.y = cord.v + FRAME * k * 0.6; iris.r = pinhole(VW, VH); room.style.clipPath = `circle(${Math.max(iris.r, far * (1 - e) * 0.9).toFixed(1)}px at ${iris.x.toFixed(0)}px ${iris.y.toFixed(0)}px)` } else if (room.style.clipPath) room.style.clipPath = ''
    },
  }
}
