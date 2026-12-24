/* The floating plot, after the CompetX reference. Night opens like a window into a morning sky, a slab of ground rises with a floor plan
   painted on it at full size, the words stand up on its two back edges, and small people walk the rooms. At the end the round
   table grows until it is the sheet of paper the next section is drawn on. */
import { $, $$, clamp, mix, span, smooth, out3, back, calm } from './lib.js'
import { ruled } from './sheet.js'

// where a metre on the plan lands in the picture: shares of its width and height
const O = [0.5, 0.47395], X = [0.04209, -0.03131], Y = [-0.0379, -0.03477], Z = -0.07205, CUT = [-0.04945, 0.11538, -0.16667, 0.07333]
const LEFT = Math.atan2(0.4383 / 1.51667, 0.5893), RIGHT = Math.atan2(0.3685 / 1.51667, 0.4017), TABLE = [0.4451, 0.58]
const ROOMS = { door: ['Front door', '1.2 m wide', -1.75, -4.85], living: ['Living room', '33 m²', -1.15, -2.55], kitchen: ['Kitchen', '11.5 m²', 1.35, -3.35], deck: ['Deck', '10.7 m²', 3.85, -1.75], hall: ['Hall', '5.4 m²', 1.45, 0.35], study: ['Study', '18 m²', 2.55, 2.35], bath: ['Bath', '7.4 m²', -0.55, 1.95], bed: ['Bedroom', '11.8 m²', -2.85, 1.75] }
const FREE = [[1.9, -4.85], [5.2, -3.9], [1.2, 3.6], [-2.95, 3.7], [-6.5, -3.4], [-3.9, 0.35]]
const TOUR = ['door', 'living', 'kitchen', 'deck', 'hall', 'study', 'bath', 'bed'], HOME = [[-1.75, -4.85], [3.85, -1.75], [1.2, 3.6], [5.2, -3.9], [-2.95, 3.7]]

export function createPlot() {
  const root = $('#plot'), stick = $('.stick', root), sky = $('.sky', root), isle = $('.isle', root), rock = $('.rock', root), folk = $('.folk', root), slate = $('.slate', root), paper = $('.paper', root), kit = $$('.kit', root), clouds = $$('.cl', root), sea = $('.sea', root), tag = $('.room-tag', root), walkBtn = $('.walk', root), moon = $('.moon', root), stars = $('.stars', root); let moonR = 30
  const small = matchMedia('(max-width:1023px),(orientation:portrait)')
  const walls = ['READY. SET.', 'HOME.'].map((t, i) => { const w = $(i ? '.wall.r' : '.wall.l', root); w.innerHTML = [...t].map((c) => (c === ' ' ? '<i class="s"></i>' : `<i><b>${c}</b></i>`)).join(''); return { w, ch: $$('b', w) } })
  const people = HOME.map((at, i) => { const e = document.createElement('span'); e.innerHTML = `<img class="sh" data-src="./plot/s${i}.webp" alt=""><img data-src="./plot/p${i}.webp" alt="">`; folk.append(e); return { e, sh: e.firstChild, me: e.lastChild, x: at[0], y: at[1], fx: at[0], fy: at[1], tx: at[0], ty: at[1], t: 1, z: 9, drop: 0 } })
  let VW = 0, VH = 0, w = 0, h = 0, p = 0, on = false, loaded = false, px = 0, py = 0, qx = 0, qy = 0, tour = -1, wait = 0, toured = false, hold = 0
  const place = (x, y, z = 0) => [(O[0] + X[0] * x + Y[0] * y) * w, (O[1] + X[1] * x + Y[1] * y + Z * z) * h]
  function load() { if (loaded) return; loaded = true; const s = innerWidth * Math.min(devicePixelRatio || 1, 2) > 1300 && !navigator.connection?.saveData ? 'l' : 'm'; $$('img[data-src]', root).forEach((im) => { im.src = im.dataset.src.replace('*', s) }) }
  const sheet = ruled(paper)
  function resize() {
    moonR = moon.offsetWidth / 2 || 30
    VW = stick.clientWidth; VH = stick.clientHeight; w = isle.offsetWidth; h = isle.offsetHeight; sheet.draw(VW, VH)
    const wide = [0.5893 * w, 0.392 * w]
    walls.forEach(({ w: el }, i) => { el.style.transform = 'none'; const k = wide[i] / el.offsetWidth; el.style.transform = `skewY(${(i ? RIGHT : -LEFT) * 180 / Math.PI}deg) scaleX(${k.toFixed(4)})` })
    people.forEach(put)
  }
  function put(q) { const [x, y] = place(q.x, q.y); q.e.style.transform = `translate(${(x + CUT[0] * w).toFixed(1)}px,${(y + CUT[2] * h).toFixed(1)}px)`; q.e.style.zIndex = 50 - Math.round((q.x * 0.669 + q.y * 0.743) * 4); q.me.style.transform = `translateY(${(Z * q.z * h).toFixed(1)}px)`; q.sh.style.opacity = (0.72 / (1 + q.z * 0.5)).toFixed(2); q.sh.style.transform = `translate(${(q.z * 0.02 * w).toFixed(1)}px,${(q.z * 0.006 * w).toFixed(1)}px)` }
  function go(q, x, y) { q.fx = q.x; q.fy = q.y; q.tx = x; q.ty = y; q.t = 0; q.d = clamp(Math.hypot(x - q.x, y - q.y) * 0.09, 0.34, 0.8) }
  function show(q, a, b) { const [x, y] = place(q.tx, q.ty, 2.35); $('b', tag).textContent = a; $('span', tag).textContent = b; tag.classList.add('on'); const half = tag.offsetWidth / 2, left = isle.getBoundingClientRect().left; tag.style.transform = `translate(${clamp(x - half, 12 - left, VW - left - half * 2 - 12).toFixed(1)}px,${(y - tag.offsetHeight - 6).toFixed(1)}px)` }
  function start() { tour = 0; wait = 0; walkBtn.classList.add('going'); $('span', walkBtn).textContent = 'Walking' }
  function stop() { tour = -1; walkBtn.classList.remove('going'); $('span', walkBtn).textContent = 'Walk it again'; hold = 1.6 }
  walkBtn.addEventListener('click', () => (tour < 0 ? start() : stop()))
  rock.addEventListener('click', (e) => {                              // tap a room and the nearest person goes there
    const r = isle.getBoundingClientRect(), k = r.width / w, a = (e.clientX - r.left) / k / w - O[0], b = (e.clientY - r.top) / k / h - O[1], det = X[0] * Y[1] - Y[0] * X[1], x = (a * Y[1] - Y[0] * b) / det, y = (X[0] * b - a * X[1]) / det
    if (Math.abs(x) > 7 || Math.abs(y) > 5.3) return
    const all = [...Object.values(ROOMS).map((q) => ({ n: q[0], s: q[1], x: q[2], y: q[3] })), ...FREE.map((q) => ({ x: q[0], y: q[1] }))].filter((s) => !people.some((q) => Math.hypot(q.tx - s.x, q.ty - s.y) < 0.6)).sort((s, t) => Math.hypot(s.x - x, s.y - y) - Math.hypot(t.x - x, t.y - y)), s = all[0]
    const q = [...people].sort((s1, s2) => Math.hypot(s1.x - s.x, s1.y - s.y) - Math.hypot(s2.x - s.x, s2.y - s.y))[0]
    if (tour >= 0) stop(); go(q, s.x, s.y); if (s.n) { show(q, s.n, s.s); hold = 2.2 } else tag.classList.remove('on')
  })
  stick.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX / VW - 0.5; py = e.clientY / VH - 0.5 } })

  return {
    resize,
    frame(now, dt) {
      const r = root.getBoundingClientRect(); if (r.top < VH * 3) load()
      const vis = r.top <= 0.5 && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('on', on) } if (!on) return
      p = clamp(-r.top / Math.max(1, r.height - VH)); qx += (px - qx) * Math.min(1, dt * 4); qy += (py - qy) * Math.min(1, dt * 4)
      // the window onto the morning
      const o = smooth(span(p, 0, 0.14)), leave = smooth(span(p, 0.86, 1)), m = small.matches ? 10 : Math.round(VW * 0.036), mt = small.matches ? 10 : Math.round(VH * 0.055)
      const ix = mix(VW * 0.5 - moonR, m, VW < VH ? out3(o) : o) * (1 - leave), it = mix(VH * 0.5 - moonR, mt, o) * (1 - leave), ib = mix(VH * 0.5 - moonR, small.matches ? 10 : Math.round(VH * 0.022), o) * (1 - leave)
      const melt = smooth(span(p, 0.004, 0.06)); moon.style.opacity = 1 - melt; moon.style.transform = `scale(${(1 + melt * 1.4).toFixed(3)})`; stars.style.opacity = 1 - o
      const st = stick.style; st.setProperty('--ix', `${ix.toFixed(1)}px`); st.setProperty('--it', `${it.toFixed(1)}px`); st.setProperty('--ib', `${ib.toFixed(1)}px`); st.setProperty('--ir', `${(mix(Math.min(VW / 2 - ix, VH / 2 - it), small.matches ? 22 : 26, smooth(span(o, 0.02, 0.6))) * (1 - leave)).toFixed(1)}px`); st.setProperty('--ixp', `${m}px`); st.setProperty('--itp', `${mt}px`); st.setProperty('--ibp', `${small.matches ? 10 : Math.round(VH * 0.022)}px`); st.setProperty('--dawn', smooth(span(p, 0.02, 0.2)).toFixed(3))
      // clouds drift by themselves, and faster with the scroll
      const t = now / 1000; clouds.forEach((c, i) => { const k = [1, -1.3, 2.2][i], rise = (1 - out3(span(p, 0, 0.27))) * VH * [0.5, 0.7, 0.9][i]; c.style.transform = `translate(${(Math.sin(t * 0.07 * (i + 1) + i) * 26 * k - qx * 40 * k + (p - 0.5) * 120 * k).toFixed(1)}px,${(rise - qy * 14 * k + leave * VH * 0.5).toFixed(1)}px) scale(${(1 + leave * 1.4).toFixed(3)})`; if (i === 2) c.style.opacity = span(p, 0.05, 0.2) })
      sea.style.transform = `translate(${(Math.sin(t * 0.05) * 18 - qx * 18).toFixed(1)}px,${((1 - out3(span(p, 0.02, 0.3))) * VH * 0.4).toFixed(1)}px)`
      // the slab
      const up = out3(span(p, 0.045, 0.29)), bob = Math.sin(t * 0.9) * VH * 0.006 * (1 - leave), zoom = 1 + leave * leave * 2.6, tx = (TABLE[0] * w), ty = (TABLE[1] * h)
      isle.style.transformOrigin = `${tx}px ${ty}px`
      isle.style.transform = `translate(${(-qx * 22 + leave * (w / 2 - tx)).toFixed(1)}px,${((1 - up) * VH * 0.95 + bob - qy * 12).toFixed(1)}px) scale(${(mix(0.8, 1, up) * zoom).toFixed(4)})`
      walls.forEach(({ ch }, i) => ch.forEach((b, k) => { const v = back(span(p, 0.2 + (i * 9 + k) * 0.0085, 0.29 + (i * 9 + k) * 0.0085), 1.1); b.style.transform = `translateY(${((1 - v) * 104).toFixed(2)}%)` }))
      const sl = out3(span(p, 0.3, 0.43)); slate.style.transform = `translateY(${((1 - sl) * 130 + leave * 130).toFixed(1)}%)`
      kit.forEach((k, i) => { const v = back(span(p, 0.37 + i * 0.03, 0.49 + i * 0.03), 1.3); k.style.transform = `translate(${(-qx * 30).toFixed(1)}px,${((1 - v) * 130 + leave * 160).toFixed(1)}%) rotate(${((1 - v) * (i ? 50 : -46) + Math.sin(t * 0.8 + i * 2) * 1.6).toFixed(2)}deg)` })
      root.classList.toggle('ready', p > 0.5 && leave < 0.05)
      // people drop in, then hop where they are sent
      people.forEach((q, i) => {
        const a = p > 0.36 + i * 0.022 ? 1 : 0; if (a !== q.in) { q.in = a; q.drop = 0 }
        if (!a) { q.z = 14 } else if (q.drop < 1.15) { q.drop += dt; const u = q.drop; q.z = calm.matches ? 0 : u < 0.5 ? 14 * (1 - (u / 0.5) ** 2) : u < 0.8 ? 1.1 * 4 * ((u - 0.5) / 0.3) * (1 - (u - 0.5) / 0.3) : u < 1 ? 0.25 * 4 * ((u - 0.8) / 0.2) * (1 - (u - 0.8) / 0.2) : 0 } else if (q.t < 1) {
          q.t = Math.min(1, q.t + dt / q.d); const n = Math.max(1, Math.round(Math.hypot(q.tx - q.fx, q.ty - q.fy) / 1.5)), s = (q.t * n) % 1 || (q.t >= 1 ? 1 : 0), g = q.t; q.x = mix(q.fx, q.tx, g); q.y = mix(q.fy, q.ty, g); q.z = calm.matches ? 0 : 0.72 * 4 * s * (1 - s)
        } else q.z = 0
        q.e.style.opacity = a; put(q)
      })
      // one of them walks through every room
      if (p > 0.56 && !toured && leave < 0.05) { toured = true; if (!calm.matches) start() }
      if (tour >= 0) { wait -= dt; if (wait <= 0) { if (tour >= TOUR.length || leave > 0.05) stop(); else { const s = ROOMS[TOUR[tour++]], q = people[0], busy = people.find((o2) => o2 !== q && Math.hypot(o2.tx - s[2], o2.ty - s[3]) < 0.6); if (busy) { const f = FREE.find((c) => !people.some((o2) => Math.hypot(o2.tx - c[0], o2.ty - c[1]) < 0.6)); if (f) go(busy, ...f) } go(q, s[2], s[3]); show(q, s[0], s[1]); wait = 1.35 } } } else if (hold > 0) { hold -= dt; if (hold <= 0) tag.classList.remove('on') }
      if (leave > 0.02) tag.classList.remove('on')
      // the table top becomes the sheet of paper
      const b = isle.getBoundingClientRect(), k = b.width / w; const cx = b.left + tx * k, cy = b.top + ty * k, far = Math.hypot(Math.max(cx, VW - cx), Math.max(cy, VH - cy)) + 4, g = span(p, 0.9, 0.995); paper.style.clipPath = g ? `ellipse(${(0.036 * w * k * (1 - g) + far * 1.05 * g * g).toFixed(1)}px ${(0.0205 * w * k * (1 - g) + far * 1.05 * g * g).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` : 'circle(0 at 50% 50%)'; paper.style.opacity = g ? 1 : 0
    },
  }
}
