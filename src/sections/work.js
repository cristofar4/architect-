/* Leaves become photographs, photographs become projects. Position comes from scrolling, dragging, arrow keys or a click. */
import { PROJECTS, sign } from '../data/projects.js'
import { createCards } from '../stage/cards.js'
import { splitWords } from '../text.js'
import { createSheet } from './sheet.js'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const IN = 0.16, OUT = 0.985, P0 = 0.19, P1 = 0.955, N = PROJECTS.length

export function createWork(ctx) {
  const { stage, layout, carver, reduce, director } = ctx
  const list = document.getElementById('projects'), cap = document.querySelector('.caption'), pin = document.querySelector('#work .pin')
  list.innerHTML = PROJECTS.map((p) => `<li><a href="#project-${p.id}" draggable="false">${p.name}, it gave way to ${p.stayed}</a></li>`).join('')
  if (!stage) list.innerHTML = PROJECTS.map((p) => `<li><a href="#project-${p.id}"><img src="./photos/${p.photo}-m.webp" width="${p.w}" height="${p.h}" alt="${p.alt}" loading="lazy"><h3>${p.name}</h3><p>It gave way to ${p.stayed}.</p></a></li>`).join('')
  const links = [...list.querySelectorAll('a')]
  cap.setAttribute('aria-hidden', 'true'); cap.removeAttribute('aria-live')
  const gl = stage ? createCards(stage, PROJECTS) : null
  const sheet = createSheet(ctx, { rectOf: (i) => (state.rects[i] && Math.abs(i - state.q) < 1.4 ? state.rects[i] : null), hide: (i) => { state.hidden = i } })
  const state = { q: 0, idx: -1, rects: [], hidden: -1, mx: 0, my: 0, tx: 0, ty: 0, shown: false, crown: { x: 0, y: 0 } }
  const yOf = (i) => { const c = IN + (i / (N - 1)) * (OUT - IN), p = P0 + ((c - IN) / (1 - IN)) * (P1 - P0); return director.sec.work.top + p * director.sec.work.len }
  const to = (i) => ctx.go(yOf(clamp(i, 0, N - 1)), { fast: true })

  links.forEach((a, i) => {
    a.addEventListener('focus', () => { if (a.matches(':focus-visible') && Math.round(state.q) !== i) to(i) })
    a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (state.moved) return; Math.round(state.q) === i || !gl ? sheet.open(i, a) : to(i) })
    a.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && links[i + d]) { e.preventDefault(); links[i + d].focus() } })
  })
  // drag or swipe sideways
  let down = null
  pin.style.touchAction = 'pan-y'
  pin.addEventListener('pointerdown', (e) => { if (!state.shown || e.button) return; down = { x: e.clientX, y: e.clientY, s: ctx.lenis ? ctx.lenis.scroll : scrollY, i: Math.round(state.q), t: performance.now() }; state.moved = false })
  addEventListener('pointermove', (e) => {
    state.tx = (e.clientX / layout.W) * 2 - 1; state.ty = (e.clientY / layout.H) * 2 - 1; state.px = e.clientX; state.py = e.clientY
    if (!down) return
    const dx = e.clientX - down.x; if (Math.abs(dx) > 8) state.moved = true
    if (state.moved) { const per = yOf(1) - yOf(0), y = clamp(down.s - (dx / (layout.W * 0.62)) * per, yOf(0) - per * 0.2, yOf(N - 1) + per * 0.2); ctx.lenis ? ctx.lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y) }
  })
  const up = (e) => { if (!down) return; const dx = e.clientX - down.x, v = dx / (performance.now() - down.t); if (state.moved) to(Math.abs(dx) > layout.W * 0.14 || Math.abs(v) > 0.45 ? down.i - Math.sign(dx) : Math.round(state.q)); down = null; setTimeout(() => { state.moved = false }, 60) }
  addEventListener('pointerup', up); addEventListener('pointercancel', () => { down = null })
  pin.addEventListener('dragstart', (e) => e.preventDefault())

  function caption(i) {
    const p = PROJECTS[i]
    cap.innerHTML = `<div class="cap-sign">${sign(p.sign)}</div><div class="cap-text"><h3>${p.name}</h3><p>It gave way to <b>${p.stayed}</b>.</p></div><a class="btn" tabindex="-1" href="#project-${p.id}"><span>Open the house</span></a>`
    splitWords(cap, 'h3')
    cap.classList.remove('live'); void cap.offsetWidth; cap.classList.add('live')
  }

  let size = { w: 600, h: 400, cy: 400 }
  function resize() {
    const { W, H, phone, short, sat } = layout
    if (phone) { const top = 66 + sat, avail = H - top - 250; const w = Math.min(W - 56, 520), h = Math.min(avail, w * 1.16); size = { w, h, cy: top + avail / 2, phone: true } }
    else { const top = (short ? 66 : 96) + sat, avail = H - top - (short ? 88 : 178), h = Math.min(avail, (W * 0.54) / 1.5); size = { w: h * 1.5, h, cy: top + avail / 2 } }
  }
  const dims = (p) => { const a = p.w / p.h; return size.phone ? [size.w, size.h] : a < 1 ? [size.h * 0.8, size.h] : [size.h * 1.5, size.h] }

  function preload() { if (!gl) return; const go = (i) => { if (i < N) gl.load(i, `./photos/${PROJECTS[i].photo}-m.webp`).then(() => setTimeout(() => go(i + 1), 120)) }; go(0); setTimeout(() => go(3), 500) }

  function update(dt, c) {
    if (!gl) return
    const live = c > 0.032 && c < 1.076
    if (live !== state.live) { state.live = live; gl.on = live; list.classList.toggle('live', live) }
    const shown = c > IN - 0.034 && c < 1.004 && !sheet.opened
    if (shown !== state.shown) { state.shown = shown; cap.classList.toggle('on', shown); carver.set(cap, shown); if (!shown) links.forEach((a) => a.classList.remove('hit')) }
    if (!live) return
    const { W, H } = layout, raw = clamp((c - IN) / (OUT - IN)) * (N - 1), f = raw - Math.floor(raw), q = Math.floor(raw) + ss(0.2, 0.8, f)
    state.q = q; state.mx += (state.tx - state.mx) * Math.min(1, dt * 5); state.my += (state.ty - state.my) * Math.min(1, dt * 5)
    const idx = Math.round(q); if (idx !== state.idx) { state.idx = idx; caption(idx) }
    const crown = stage.project(3.2, 8.4, 3.2, state.crown), fin = clamp((c - 0.032) / 0.128), fout = clamp((c - 1.0) / 0.074), T = performance.now() / 1000
    gl.cards.forEach((card, i) => {
      const o = i - q, ao = Math.abs(o), m = card.mesh, u = card.u, p = PROJECTS[i], [w, h] = dims(p), sg = Math.sign(o) || 1
      m.visible = ao < 3.2 && state.hidden !== i
      if (!m.visible) return
      const mid = Math.sin(Math.PI * clamp(ao)), side = clamp(ao)
      // the row of cards
      let x = W / 2 + sg * (ao < 1 ? ao * W * (size.phone ? 0.86 : 0.63) : W * (size.phone ? 0.86 : 0.63) + (ao - 1) * W * 0.36), y = size.cy + ao * ao * 9 + mid * -26, z = -(ao ** 1.25) * (size.phone ? 260 : 460) + mid * 90
      let ry = -clamp(o, -1.5, 1.5) * 0.62 - sg * mid * 0.34, rx = mid * 0.16, rz = o * 0.055 + sg * mid * 0.05, curl = -clamp(o, -1, 1) * 0.7 - sg * mid * 1.0, twist = sg * mid * 0.42, wave = mid * 0.035 + side * 0.012, s = 1, leaf = 0
      if (ao < 0.5 && !size.phone) { ry += state.mx * 0.09 * (1 - side * 2); rx += state.my * 0.07 * (1 - side * 2) }
      // arriving as leaves, leaving as leaves
      const ki = clamp(fin * 1.75 - i * 0.12), ko = 1 - clamp(fout * 1.6 - (Math.abs(i - (N - 1)) % 4) * 0.12), k = Math.min(1 - (1 - ki) ** 3, ko * ko * (3 - 2 * ko))
      if (k < 1) {
        const j = (n) => { const v = Math.sin(i * 91.7 + n * 17.3) * 43758.5; return v - Math.floor(v) }, sx = crown.x + (j(1) - 0.5) * W * 0.12, sy = crown.y + (j(2) - 0.5) * 90, bx = mix(sx, x, 0.4) + (j(3) - 0.3) * W * 0.5, by = Math.min(sy, y) - H * (0.1 + 0.25 * j(4)), a = 1 - k
        x = a * a * sx + 2 * a * k * bx + k * k * x; y = a * a * sy + 2 * a * k * by + k * k * y; z *= k
        s = mix(size.phone ? 0.09 : 0.055, 1, k ** 2.1); leaf = 1 - ss(0.45, 0.9, k); ry += a * (5 + 3 * j(5)) * (j(6) > 0.5 ? 1 : -1); rx += a * (4 * j(7) + 1.4); rz += a * 3 * (j(8) - 0.5); curl += a * 1.5; wave += a * 0.05
      }
      if (reduce) { rx = ry = rz = curl = twist = wave = 0 }
      m.position.set(x, -y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(s); m.renderOrder = -Math.round(ao * 100)
      u.uSize.value.set(w, h); u.uCurl.value = curl; u.uTwist.value = twist; u.uWave.value = wave; u.uT.value = T + i; u.uLeaf.value = leaf; u.uShade.value = clamp(ao * 1.6 + (1 - k)); u.uR.value = size.phone ? 18 : 22
      u.uReady.value += ((card.ready ? 1 : 0) - u.uReady.value) * Math.min(1, dt * 5)
      state.rects[i] = { x: x - w / 2, y: y - h / 2, w, h }
      if (ao < 0.5) u.uMouse.value.set(((state.px ?? -9e3) - (x - w / 2)) / w, 1 - ((state.py ?? -9e3) - (y - h / 2)) / h); else u.uMouse.value.set(-9, -9)
      const a = links[i], hit = state.shown && ao < 1.25
      if (hit) { const vw = ao < 0.5 ? w : w * 0.72, cx = ao < 0.5 ? x : W / 2 + (x - W / 2) * 0.76; a.style.width = vw + 'px'; a.style.height = h + 'px'; a.style.transform = `translate(${(cx - vw / 2).toFixed(0)}px,${(y - h / 2).toFixed(0)}px)` }
      a.classList.toggle('hit', hit)
    })
  }
  const open = (id, from) => { const i = PROJECTS.findIndex((p) => p.id === id); if (i >= 0) sheet.open(i, from) }
  return { update, resize, preload, open, to, state, sheet }
}
