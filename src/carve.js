/* The window makes room for the words: every [data-carve] element is cut out of the picture, the way the house is cut round the tree. */
const FAR = 90
export function createCarver(S, layout, calm) {
  const items = [...document.querySelectorAll('[data-carve]')].map((el) => ({ el, side: el.dataset.carve, k: 0, v: 0, on: false, top: !!el.closest('#top'), pad: el.closest('#top') ? [10, 8] : [18, 16], glide: el.classList.contains('caption') }))
  const self = {}
  const find = (el) => items.find((i) => i.el === el)
  const set = (el, on) => { const i = find(el); if (i) i.on = on }
  function update(dt) {
    const { W, H, phone, short, m } = layout, n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n
    const out = []
    let floor = H - m
    for (const it of items) {
      if (!it.on && !it.k) continue
      // a block that is leaving closes where it was last seen, even if the page has already jumped on
      let r = it.on || !it.last ? it.el.getBoundingClientRect() : it.last
      const gone = r.bottom < 0 || r.top > H
      if (gone) r = it.last; else it.last = r
      const goal = it.on && !gone ? 1 : 0
      for (let i = 0; i < n; i++) { it.v += ((goal - it.k) * (goal ? 120 : 190) - it.v * (goal ? 19 : 26)) * h; it.k += it.v * h }
      if (calm) { it.k = goal; it.v = 0 }
      if (it.k < 0.004 && !goal) { it.k = 0; it.v = 0; continue }
      let side = it.side
      const top = it.top
      if (phone) { if (side === 'l' || side === 'br' || side === 't') side = 'b' } 
      if (!r || !r.width) continue
      let [px, py] = it.pad
      if (phone || short) { px = top ? 7 : 12; py = top ? 6 : 10 }
      let x0 = r.left - px, x1 = r.right + px, y0 = r.top - py, y1 = r.bottom + py
      if (phone && !top && side[0] === 'b') { side = 'b'; x0 = -FAR; x1 = W + FAR }
      const L = side.includes('l'), R = side.includes('r'), T = side[0] === 't', B = side[0] === 'b'
      if (side[0] === 'b' && (L || R || side === 'b') && goal && !(L && !phone) && !(R && !phone)) floor = Math.min(floor, y0)
      if (L) { x0 = -FAR; x1 = m + (x1 - m) * it.k }
      if (R) { x1 = W + FAR; x0 = W - m - (W - m - x0) * it.k }
      if (T) { y0 = -FAR; if (!L && !R) y1 = m + (y1 - m) * it.k }
      const step = !phone && it.el.classList.contains('line') && it.el.nextElementSibling   // headline lines step down like storeys
      if (step) { y1 = r.bottom + 2; y0 = r.top - py }
      else if (B) { y1 = H + FAR; if (!L && !R) y0 = H - m - (H - m - y0) * it.k }
      if (side === 'l') { const c = (y0 + y1) / 2, h = ((y1 - y0) / 2) * (0.35 + 0.65 * it.k); y0 = c - h; y1 = c + h }
      if (x1 - x0 < 2 || y1 - y0 < 2) continue
      if (it.glide) { // captions change length: the cut follows softly
        const g = it.g, e = g && it.k > 0.3 ? 1 - Math.exp(-dt * 9) : 1, n = [x0, y0, x1, y1]
        it.g = n.map((v, i) => (g ? g[i] + (v - g[i]) * e : v)); [x0, y0, x1, y1] = it.g
      }
      out.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 })
      if (out.length === 8) break
    }
    if (!phone) { // small gaps between the logo, the plan and the clock close up
      const t = out.filter((n) => n.y < 0).sort((a, b) => a.x - b.x)
      for (let i = 1; i < t.length; i++) { const gap = t[i].x - t[i - 1].x - t[i - 1].w; if (gap > 0 && gap < 72) { if (i === 1) t[0].w += gap + 6; else { t[i].x -= gap + 6; t[i].w += gap + 6 } } }
    }
    for (let i = 0; i < 8; i++) S.notches[i] = out[i] || null
    self.floor += (floor - self.floor) * (calm ? 1 : 1 - Math.exp(-dt * 6))
  }
  /* the visible window as an svg path, so drawings on top of the picture stay inside it */
  function outline() {
    const x0 = S.wx, y0 = S.wy, x1 = S.wx + S.ww, y1 = S.wy + S.wh; let d = `M${x0} ${y0}H${x1}V${y1}H${x0}Z`
    for (const n of S.notches) { if (!n) continue; const a = Math.max(x0, n.x), b = Math.min(x1, n.x + n.w), c = Math.max(y0, n.y), e = Math.min(y1, n.y + n.h); if (b > a && e > c) d += `M${a.toFixed(1)} ${c.toFixed(1)}H${b.toFixed(1)}V${e.toFixed(1)}H${a.toFixed(1)}Z` }
    return d
  }
  self.floor = layout.H; Object.assign(self, { items, set, update, find, outline })
  return self
}
