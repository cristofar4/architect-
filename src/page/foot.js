/* The end of the ride: the little street of the menu, now at full size, with the yellow helper walking home and the name of the studio as six
   towers with lit windows. */
import { $, $$, clamp, smooth, Spring, calm, near, svg } from './lib.js'
import { ROOMS, ROOFS } from './nav.js'

const BODY = [104, 128, 92, 116, 100, 150], ROOF = [108, 104, 88, 92, 112, 128]
export function createFoot({ scrollTo }) {
  const root = $('#foot'), pic = $('.houses-row', root), doors = $('.doors', root), word = $('.word', root), letters = $$('span', word), walker = $('.walker', root), man = $('i', walker), row = $('.row', root)
  const total = ROOMS.reduce((n, r) => n + r.w, 0), k = 1400 / total; let on = false, meta = null, fw = 0, t = 0, wx = 1.1, mx = -1, was = 0, lamps = 0, VW = 1, SW = 1
  // six houses, drawn with the roofs of the menu
  let x = 20; const homes = ROOMS.map((r, i) => {
    const w = r.w * k, g = svg('g', { class: `home ${r.id}` }, pic), a = svg('g', { class: 'rise' }, g), [roof, wins] = ROOFS[r.roof](0, w, ROOF[i]), b = BODY[i]; svg('path', { d: `M0 ${b}V0${roof}L${w} 0V${b}Z`, transform: `translate(${x} ${330 - b})`, class: 'bricks' }, a); const W = svg('g', { transform: `translate(${x} ${330 - b})`, class: 'wins' }, a), one = (X, Y, ww, hh) => svg('rect', { x: X.toFixed(1), y: Y.toFixed(1), width: ww.toFixed(1), height: hh.toFixed(1), rx: 2, class: 'win', style: `--n:${(Math.random() * 1.2).toFixed(2)}s` }, W)
    wins.forEach(([a0, b0, c0, d0]) => { const ww = c0 * 2.3; one(a0 + (a0 > 20 ? -ww / 3 : 0), b0, ww, d0) }); const n = Math.max(3, Math.round(w / 52)), gap = w / (n + 0.4), mid = Math.floor(n / 2); for (let c = 0; c < n; c++) for (let f = 0; f < (b > 120 ? 2 : 1); f++) { if (c === mid && f === (b > 120 ? 1 : 0)) continue; one(gap * (c + 0.45), 18 + f * 46, gap * 0.5, 27) }
    svg('path', { d: `M${gap * (mid + 0.4)} ${b}V${b - 40}a${gap * 0.29} ${gap * 0.29} 0 0 1 ${gap * 0.58} 0V${b}Z`, class: 'door' }, W); const o = { g, a, x, w, s: new Spring(1, 90, 11), i }; g.addEventListener('click', () => scrollTo($(`#${r.id}`))); x += w; return o
  })
  doors.innerHTML = ROOMS.map((r) => `<a href="#${r.id}">${r.name}</a>`).join(''); $$('a', doors).forEach((a, i) => { a.style.setProperty('--w', ROOMS[i].w); a.addEventListener('click', (e) => { e.preventDefault(); scrollTo($(a.hash)) }); a.addEventListener('pointerenter', () => homes[i].g.classList.add('hot')); a.addEventListener('pointerleave', () => homes[i].g.classList.remove('hot')) })
  $('.up', root).addEventListener('click', () => scrollTo(document.body, { extra: 0, duration: calm.matches ? 0 : 3.4 }))
  near(root, () => fetch('./studio/crew.json').then((r) => r.json()).then((m) => { meta = m.yellow; man.style.backgroundImage = `url(./studio/yellow-${matchMedia('(max-width:1023px)').matches ? 'm' : 'l'}.webp)`; size() }).catch(() => {}), '120% 0px')

  // windows of the towers: a small picture of lit and dark squares behind each letter
  const nets = letters.map((l, i) => { const c = document.createElement('canvas'); c.width = 14; c.height = 20; const g = c.getContext('2d'), lit = Array.from({ length: 280 }, () => Math.random() < 0.3); return { l, c, g, lit, hot: false } })
  function paint(n) { const { g, lit, hot } = n; for (let i = 0; i < 280; i++) { g.fillStyle = hot || lit[i] ? (i % 7 === 3 ? '#ff8a4c' : '#ffc24a') : '#3a322c'; g.fillRect(i % 14, Math.floor(i / 14), 1, 1) } n.l.style.setProperty('--net', `url(${n.c.toDataURL()})`) }
  nets.forEach((n) => { paint(n); n.l.addEventListener('pointerenter', () => { n.hot = true; paint(n) }); n.l.addEventListener('pointerleave', () => { n.hot = false; paint(n) }) })
  function size() {
    VW = root.clientWidth; SW = pic.getBoundingClientRect().width || VW; word.style.fontSize = '100px'; const w = letters.reduce((s, l) => s + l.getBoundingClientRect().width, 0) || 1, pad = parseFloat(getComputedStyle(word).paddingLeft) * 2; word.style.fontSize = `${((VW - pad) / w) * 100}px`
    if (meta) { const h = clamp(SW * 0.075, 58, 124) / 0.86; fw = h * (meta.w / meta.h); man.style.cssText += `;width:${fw}px;height:${h}px;left:${-meta.fx * fw}px;top:${-meta.fy * h}px` }
  }
  document.fonts?.ready.then(size)
  row.addEventListener('pointermove', (e) => { const r = pic.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 1440 }); row.addEventListener('pointerleave', () => { mx = -1 })

  return {
    resize: size,
    frame(now, dt) {
      const r = root.getBoundingClientRect(), vis = r.top < innerHeight && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('on', on) } if (!on) return
      const seen_ = (innerHeight - r.top) / innerHeight; homes.forEach((h) => { h.s.to = seen_ > 0.05 + h.i * 0.045 ? (mx >= 0 ? -Math.max(0, 1 - Math.abs(mx - h.x - h.w / 2) / 230) * 0.14 : 0) : 1; if (calm.matches) h.s.jump(0); else h.s.step(dt); h.a.setAttribute('transform', `translate(0 ${(h.s.v * 330).toFixed(1)})`) }); root.classList.toggle('lit', seen_ > 0.42); word.classList.toggle('up', $('.word', root).getBoundingClientRect().top < innerHeight * 0.97)
      const pan = (SW - VW) * smooth(clamp((innerHeight - r.top - VW * 0.2) / (innerHeight * 0.9)));                // on a phone the street is twice as wide as the screen and passes by
      if (pan !== was) { was = pan; pic.style.transform = pan ? `translateX(${-pan.toFixed(1)}px)` : '' }
      if (calm.matches) return; t += dt; if (meta) { wx -= dt * 0.055; if (wx < -0.12) wx = 1.12; const i = Math.floor((t * 13) % 16); if (i !== man.i) { man.i = i; man.style.backgroundPosition = `${((i % 4) / 3) * 100}% ${((i >> 2) / 3) * 100}%` } walker.style.transform = `translateX(${(wx * SW - pan).toFixed(1)}px)` }
      lamps += dt; if (lamps > 0.5) { lamps = 0; const n = nets[Math.floor(Math.random() * 6)]; for (let j = 0; j < 9; j++) { const q = Math.floor(Math.random() * 280); n.lit[q] = Math.random() < 0.34 } paint(n) }
    },
  }
}
