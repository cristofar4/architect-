/* Houses, in the notched frame of the ALVEA reference. Scroll or the pager changes the house, storey by storey.
   "Look inside" opens the front like a doll's house. The last house widens to the full screen and becomes the evening. */
import { $, $$, Spring, clamp, mix, span, smooth, out3, back, calm, outline, icon } from './lib.js'
import { stack, stopStack } from './swap.js'

/* Sample houses: replace names, figures and photographs with your own. fx, fy: where to look when a picture is cropped. */
export const HOUSES = [
  { name: 'Terrace House', line: 'White render over a shaded pool deck', facts: [4, 310, 14], photo: 'terraceb', fx: 0.42, fy: 0.42, alt: 'White two-storey house with a deep terrace beside a pool', label: 'Walk round', rooms: [['terrace', 'From the lawn', 0.5]] },
  { name: 'Gum Tree House', line: 'The upper floor slides past an old tree', facts: [5, 340, 18], photo: 'euc-day', fx: 0.55, fy: 0.5, alt: 'Dark timber house wrapped around a tall gum tree', label: 'Look inside', rooms: [['euc-living', 'Living room', 0.45], ['euc-kitchen', 'Kitchen', 0.5], ['euc-dining', 'Dining table', 0.4], ['euc-bath', 'Bathroom', 0.35]] },
  { name: 'Court House', line: 'Rooms around a small lit pool', facts: [3, 210, 12], photo: 'court-pool', fx: 0.5, fy: 0.5, alt: 'Courtyard with a lit pool between a timber deck and a white stair', label: 'Look inside', rooms: [['court-bed', 'Bedroom', 0.55]] },
  { name: 'Ribbon House', line: 'Brick below, a white ribbon above', facts: [4, 290, 14], photo: 'hill', fx: 0.6, fy: 0.45, alt: 'Brick and white house above a green pool under a cloudy sky' },
  { name: 'Screen House', line: 'A timber front and a roof that tips up', facts: [3, 240, 12], photo: 'slat-day', fx: 0.48, fy: 0.5, alt: 'House with a timber screen front and a tilted roof in daylight', label: 'Look inside', rooms: [['slat-stair', 'Stair', 0.6], ['slat-bed', 'Bedroom', 0.7], ['slat-pool-day', 'Pool side', 0.5]] },
]
const big = () => innerWidth * Math.min(devicePixelRatio || 1, 2) > 1300 && !navigator.connection?.saveData
export const photo = (name) => `./photos/${name}-${big() ? 'l' : 'm'}.webp`
const N = HOUSES.length, WIDE = 0.86

export function createHomes({ scrollTo, nav }) {
  const root = $('#houses'), stick = $('.stick', root), sheetEl = $('.plate', root), view = $('.view', root), front = $('.front', view), slats = $(':scope > .slats', view), inside = $('.inside', view), leaves = $$('.leaf', view), headline = $('.head', root), nameEl = $('.name', root), pager = $('.pager', root), facts = $('.facts', root), look = $('.look', root), step = $('small', headline)
  const corner = { nw: $('.nw', root), ne: $('.ne', root), se: $('.se', root) }, small = matchMedia('(max-width:1023px),(orientation:portrait)')
  let W = 0, H = 0, VW = 0, VH = 0, m = null, now = -1, open = false, room = 0, notch = 0, wide = 0, at = -1, seenIn = false, gone = false
  $('.of', pager).textContent = N

  function resize() {
    const s = stick.getBoundingClientRect(), v = view.getBoundingClientRect(), p = sheetEl.getBoundingClientRect(), cs = getComputedStyle(view); VW = stick.clientWidth; VH = stick.clientHeight
    if (wide > 0) { root.classList.add('measuring') } W = v.width; H = v.height
    m = { l: v.left - s.left, t: v.top - s.top, w: v.width, h: v.height, r: parseFloat(cs.borderTopLeftRadius), pl: p.left - s.left, pt: p.top - s.top, pr: s.right - p.right, pb: s.bottom - p.bottom, ph: p.height, rad: parseFloat(getComputedStyle(sheetEl).borderTopLeftRadius) }
    const size = (e) => { const b = e.getBoundingClientRect(); return [b.width, b.height] }
    const [a, d] = size(corner.nw), [b, d2] = size(corner.ne), [c, e] = size(corner.se); m.nw = [a, d]; m.ne = [b, d2]; m.se = [c, e]
    root.classList.remove('measuring'); cut(notch, wide, true)
  }
  let last = ''
  function cut(n, w, force) {
    if (!m) return
    let nw = m.nw, ne = m.ne
    if (small.matches) { const s = $('#street').getBoundingClientRect(), b = $('.brand').getBoundingClientRect(), g = 8; nw = [b.right + g - m.l, b.bottom + g - m.t]; ne = [m.l + m.w - (s.left - g), s.bottom + g - m.t] }
    const r = mix(m.r, 0, w), k = Math.max(0, n) * (1 - w), W = m.w, H = m.h, q = Math.min(1, k * 1.4) * m.r * 0.86, g = [m.t * w, m.l * w]
    /* widening: the outline grows past the picture's own box to the edges of the screen */
    const L = -m.l * w, T = -m.t * w, X = W + (VW - m.l - W) * w, Y = H + (VH - m.t - H) * w
    const d = outline([[L + nw[0] * k, T, q || r], [X - ne[0] * k, T, q || r], [X - ne[0] * k, T + ne[1] * k, q], [X, T + ne[1] * k, k ? q : r], [X, Y - m.se[1] * k, k ? q : r], [X - m.se[0] * k, Y - m.se[1] * k, q], [X - m.se[0] * k, Y, q || r], [L, Y, r], [L, T + nw[1] * k, k ? q : r], [L + nw[0] * k, T + nw[1] * k, q]])
    if (d !== last || force) view.style.clipPath = `path("${last = d}")`
  }

  function facts_(h) { const u = ['bedrooms', 'm²', 'months']; $$('div', facts).forEach((d, i) => { const dd = $('dd', d), from = +dd.textContent || 0, to = h.facts[i]; $('dt', d).textContent = u[i]; if (calm.matches || from === to) { dd.textContent = to; return } const t0 = performance.now(), run = (t) => { const k = clamp((t - t0) / 700); dd.textContent = Math.round(mix(from, to, out3(k))); if (k < 1 && now >= 0 && HOUSES[now] === h) requestAnimationFrame(run); else if (HOUSES[now] === h) dd.textContent = to }; requestAnimationFrame(run) }) }
  const roll = (el, text, d = 1) => { if (el.textContent === text) return; el.textContent = text; if (!calm.matches) el.animate([{ transform: `translateY(${d * 70}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
  function setHouse(i, quick) {
    if (i === now) return
    const h = HOUSES[i], d = i > now ? 1 : -1; now = i; if (open) shut(true)
    roll($('b', nameEl), h.name, d); roll($('span', nameEl), h.line, d); roll($('.n', pager), String(i + 1), d); step.textContent = `House ${i + 1} of ${N}`; facts_(h)
    roll($('.t', look), h.label || (i < N - 1 ? 'Next house' : 'Start one'), d); look.dataset.kind = h.label ? 'open' : 'next'
    view.setAttribute('aria-label', h.alt)
    if (quick) { stopStack(slats); front.src = photo(h.photo); front.style.objectPosition = `${h.fx * 100}% ${h.fy * 100}%` } else stack(slats, front, photo(h.photo), { fx: h.fx, fy: h.fy, down: d < 0 })
    for (const j of [i + 1, i - 1]) if (HOUSES[j]) { const im = new Image(); im.src = photo(HOUSES[j].photo) }
  }

  /* the front splits down the middle and swings out, the room is behind it */
  const swing = new Spring(0, 42, 9.5)
  function setRoom(j, first) { const h = HOUSES[now]; room = (j + h.rooms.length) % h.rooms.length; const [src, label, fx] = h.rooms[room]; roll($('b', nameEl), label); roll($('span', nameEl), `${h.name}, ${room + 1} of ${h.rooms.length}`); inside.style.setProperty('--fx', fx); if (first) { inside.firstElementChild.src = photo(src); inside.firstElementChild.style.objectPosition = `${fx * 100}% 50%` } else stack($('.slats', inside), inside.firstElementChild, photo(src), { fx }) }
  function show() {
    const h = HOUSES[now]; if (!h.rooms) return; open = true; document.dispatchEvent(new CustomEvent('house-opened', { detail: h.name })); root.classList.add('opened'); stopStack(slats); front.src = photo(h.photo); front.style.objectPosition = `${h.fx * 100}% ${h.fy * 100}%`; setRoom(0, true)
    Promise.all([inside.firstElementChild, front].map((i) => i.decode().catch(() => {}))).then(() => { if (!open) return; leaves.forEach((l) => { l.style.backgroundImage = `url("${front.currentSrc || front.src}")` }); layLeaves(); front.style.visibility = 'hidden'; view.classList.add('doors'); swing.to = 1; roll($('.t', look), 'Step outside') })
  }
  function shut(fast) { open = false; root.classList.remove('opened'); const h = HOUSES[now]; swing.to = 0; if (fast) { swing.jump(0); done() } else { roll($('.t', look), h.label); roll($('b', nameEl), h.name, -1); roll($('span', nameEl), h.line, -1) } }
  const done = () => { front.style.visibility = ''; view.classList.remove('doors') }
  function layLeaves() { const h = HOUSES[now], k = Math.max(W / front.naturalWidth, H / front.naturalHeight), w = front.naturalWidth * k, hh = front.naturalHeight * k, x = (W - w) * h.fx, y = (H - hh) * h.fy; leaves.forEach((l, i) => { l.style.backgroundSize = `${w}px ${hh}px`; l.style.backgroundPosition = `${x - (i ? W / 2 : 0)}px ${y}px` }) }

  const goTo = (i) => { const r = root.getBoundingClientRect(), len = r.height - VH; scrollTo(root, { extra: ((i + 0.45) / N) * WIDE * len }) }
  look.addEventListener('click', () => { if (look.dataset.kind === 'open') (open ? shut() : show()); else if (now < N - 1) goTo(now + 1); else scrollTo($('#visit')) })
  $$('button', pager).forEach((b, i) => b.addEventListener('click', () => { const d = i ? 1 : -1; if (open) return setRoom(room + d); const to = now + d; if (to < 0) return; if (to >= N) return scrollTo($('#evening')); goTo(to) }))
  $('.ne .find', root).addEventListener('click', () => nav().search())
  let sx = null; view.addEventListener('pointerdown', (e) => { sx = { x: e.clientX, y: e.clientY } }); view.addEventListener('pointerup', (e) => { if (!sx) return; const dx = e.clientX - sx.x; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(e.clientY - sx.y) * 1.4) { const d = dx < 0 ? 1 : -1; if (open) setRoom(room + d); else if (HOUSES[now + d]) goTo(now + d) } sx = null }); view.addEventListener('pointercancel', () => { sx = null })
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) shut() })

  setHouse(0, true)
  const parts = [headline, nameEl, pager, facts, corner.nw, corner.ne, corner.se]
  return {
    resize, root, get first() { return { ...HOUSES[0], src: photo(HOUSES[0].photo) } },
    box() { return [m.l + m.w / 2 - VW / 2, m.t + m.h / 2 - VH / 2, m.w, m.h, m.r] }, sheet() { return [m.pt, m.pr, m.pb, m.pl, m.rad] },
    frame(now_, dt) {
      const r = root.getBoundingClientRect(); if (r.top > VH || r.bottom < 0 || !m) { return }
      const p = clamp(-r.top / Math.max(1, r.height - VH)), on = r.top < VH * 0.12 && p < WIDE + 0.03
      if (on !== seenIn) { seenIn = on; root.classList.toggle('live', on) }
      const i = clamp(Math.floor((p / WIDE) * N), 0, N - 1); if (i !== now) setHouse(i, r.top > VH * 0.5)
      const goal = on ? 1 : 0; if (calm.matches) notch = goal; else notch += (goal - notch) * Math.min(1, dt * 6.5)
      wide = smooth(span(p, WIDE + 0.015, 0.985)); if (Math.abs(notch - goal) > 0.001 || at !== p || small.matches) cut(notch, wide)
      front.style.transform = ''; at = p
      $('.bar u', pager).style.transform = `scaleY(${clamp(p / WIDE).toFixed(3)})`
      sheetEl.style.backgroundColor = wide > 0.6 ? 'transparent' : ''
      root.classList.toggle('widening', wide > 0.001); const over = p >= 0.9995; if (over !== gone) { gone = over; stick.style.visibility = over ? 'hidden' : '' }
      if (wide > 0.001) { const k = [1 + ((VW / m.w - 1) * wide), 1 + ((VH / m.h - 1) * wide)]; const L = -m.l * wide, T = -m.t * wide; front.style.left = `${L}px`; front.style.top = `${T}px`; front.style.width = `${m.w * k[0]}px`; front.style.height = `${m.h * k[1]}px` } else if (front.style.left) front.style.left = front.style.top = front.style.width = front.style.height = ''
      if (!swing.still || swing.to) { const s = swing.step(dt); leaves.forEach((l, j) => { l.style.transform = `rotateY(${((j ? 1 : -1) * s * 108).toFixed(2)}deg)`; l.style.setProperty('--dim', clamp(s * 0.6)) }); inside.style.transform = `scale(${mix(1.12, 1, clamp(s)).toFixed(4)})`; if (!swing.to && s < 0.004) { swing.jump(0); done() } }
    },
  }
}
