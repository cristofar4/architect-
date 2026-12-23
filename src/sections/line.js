/* Gable's pencil. One wall is drawn down the page, finds its way round every photograph, and ends as the front door. */
const NS = 'http://www.w3.org/2000/svg', clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function createLine({ layout, reduce }) {
  const main = document.getElementById('main'), svg = document.createElementNS(NS, 'svg')
  svg.id = 'wall'; svg.setAttribute('aria-hidden', 'true'); main.prepend(svg)
  const over = svg.cloneNode(); over.id = 'pencil'; main.append(over); svg.innerHTML = '<g class="wall-parts"></g>'   // the wall runs behind the photographs, the pencil in front of them
  over.innerHTML = '<g class="pencil"><path class="p-body" d="M7-9L41-43l8 8L15-1z"/><path class="p-shade" d="M11-5L45-39l4 4L15-1z"/><path class="p-wood" d="M0 0L7-9l8 8z"/><path class="p-tip" d="M0 0l3-3.900 3.400 3.400z"/><path class="p-band" d="M41-43l3-3 8 8-3 3z"/><path class="p-rub" d="M44-46l4-4a3.600 3.600 0 0 1 5 0l3 3a3.600 3.600 0 0 1 0 5l-4 4z"/></g>'
  const parts = svg.firstChild, pencil = over.firstChild
  let pieces = [], total = 0, s = 0, goal = 0, top = 0, doorAt = 0, spin = 0, lean = 1, seen = false, doorT = 0, doorH = 0
  const self = { onDoor: null, done: false }

  /* a list of corners becomes straight runs and quarter turns, each its own path so only the moving one repaints */
  function walls(all, r) {
    const pts = all.filter((p, i) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1)
    const out = []; let cur = pts[0]
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], n = pts[i + 1], len = Math.hypot(p[0] - cur[0], p[1] - cur[1]); if (len < 1) continue
      const d = [(p[0] - cur[0]) / len, (p[1] - cur[1]) / len]
      if (!n) { const c0 = cur; out.push({ d: `M${c0}L${p}`, len, at: (t) => [c0[0] + d[0] * len * t, c0[1] + d[1] * len * t], y: Math.max(c0[1], p[1]) }); break }
      const m = Math.hypot(n[0] - p[0], n[1] - p[1]), q = Math.min(r, len, m / 2), e = [(n[0] - p[0]) / m, (n[1] - p[1]) / m], a = [p[0] - d[0] * q, p[1] - d[1] * q], b = [p[0] + e[0] * q, p[1] + e[1] * q], c0 = cur
      if (len - q > 1) out.push({ d: `M${c0}L${a}`, len: len - q, at: (t) => [c0[0] + (a[0] - c0[0]) * t, c0[1] + (a[1] - c0[1]) * t], y: Math.max(c0[1], a[1]) })
      out.push({ d: `M${a}Q${p} ${b}`, len: q * 1.62, at: (t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]] }, y: Math.max(a[1], b[1]) })
      cur = b
    }
    return out
  }
  function build() {
    const studio = document.getElementById('studio').getBoundingClientRect(), contact = document.getElementById('contact').getBoundingClientRect(), m = main.getBoundingClientRect(), y0 = studio.top
    top = y0 + scrollY; for (const e of [svg, over]) { e.style.top = y0 - m.top + 'px'; e.style.height = contact.bottom - y0 + 'px' }
    const W = layout.W, rel = (q) => { const r = (typeof q === 'string' ? document.querySelector(q) : q).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top - y0, b: r.bottom - y0, c: (r.left + r.right) / 2 } }
    const foot = (e) => { const t = getComputedStyle(e).transform; return rel(e).b - (t === 'none' ? 0 : new DOMMatrixReadOnly(t).m42) + 20 }   // words slide up as they appear: measure where they end up
    const hole = rel('.porthole'), end = contact.top - y0 + 20, li = [...document.querySelectorAll('.process li')].map((e) => { const r = rel(e), i = rel(e.querySelector('figure')); return { l: i.l, r: i.r, t: i.t, b: foot(e.lastElementChild) } }), door = rel('.door-wrap'), copy = rel('.porch-copy'), P = []
    const phone = layout.phone, g = phone ? 32 : 46, out = phone ? 8 : 15, edgeL = phone ? 9 : Math.max(18, li[0].l - 40), edgeR = phone ? W - 9 : Math.min(W - 18, li[1].r + 40)
    const [a, b, c, d] = li
    P.push([hole.c, hole.b + (phone ? 14 : 18)], [hole.c, phone ? hole.b + 40 : a.t - g])
    if (phone) {
      P.push([edgeR, hole.b + 40], [edgeR, a.b + g], [edgeL + 6, a.b + g], [edgeL + 6, b.b + g], [edgeR, b.b + g], [edgeR, c.b + g], [edgeL + 6, c.b + g], [edgeL + 6, end + g], [W / 2, end + g], [W / 2, copy.t - 26], [edgeR, copy.t - 26], [edgeR, copy.b + g * 0.55], [edgeL, copy.b + g * 0.55], [edgeL, door.b + out])
    } else {
      const mid = (a.r + b.l) / 2, mid2 = (c.r + d.l) / 2
      P.push([mid, a.t - g], [mid, a.b + g * 0.6], [edgeL, a.b + g * 0.6], [edgeL, c.b + g], [mid2, c.b + g], [mid2, d.b + g], [edgeR, d.b + g], [edgeR, d.b + g * 2.1], [door.l - 70, d.b + g * 2.1], [door.l - 70, door.b + out])
    }
    doorT = door.t; doorH = door.b - door.t
    const x0 = door.l - out, x1 = door.r + out, R = (x1 - x0) / 2, yb = door.b + out, yc = door.t - out + R
    P.push([x0 + 0.01, yb]); const list = walls(P, phone ? 14 : 24)
    doorAt = list.length
    list.push({ d: `M${x0} ${yb}V${yc}`, len: yb - yc, at: (t) => [x0, yb + (yc - yb) * t], y: yb }, { d: `M${x0} ${yc}A${R} ${R} 0 0 1 ${x1} ${yc}`, len: Math.PI * R, at: (t) => { const k = Math.PI * (1 - t); return [x0 + R + R * Math.cos(k), yc - R * Math.sin(k)] }, y: yb }, { d: `M${x1} ${yc}V${yb}`, len: yb - yc, at: (t) => [x1, yc + (yb - yc) * t], y: yb })
    const keep = total ? s / total : 0; let n = 0, ym = 0
    pieces = list.map((p) => { ym = Math.max(ym, p.y); const o = { ...p, from: n, y: ym, k: -1 }; n += p.len; return o }); total = n; s = keep * total
    parts.innerHTML = pieces.map((p) => `<path d="${p.d}" pathLength="1"/>`).join('')
    ;[...parts.children].forEach((e, i) => { pieces[i].el = e }); draw()
  }
  function draw() {
    for (const p of pieces) { const k = clamp((s - p.from) / p.len); if (k !== p.k) { p.k = k; p.el.style.strokeDashoffset = 1 - k; p.el.style.visibility = k ? 'visible' : 'hidden' } }
  }
  function update(dt, y) {
    if (!pieces.length) return
    if (reduce) { if (!self.done) { s = total; draw(); self.done = true; over.style.display = 'none'; self.onDoor?.() } return }
    const line = y - top + layout.H * 0.72; if (line < 0 && !seen) return
    seen = true
    let g = 0
    for (const p of pieces) { if (p.y <= line) g = p.from + p.len; else { const a = p.at(0)[1], b = p.at(1)[1]; if (b > a && line > a && g >= p.from - 1) g = p.from + p.len * clamp((line - a) / (b - a)); break } }
    if (y - top + layout.H > doorT + Math.min(layout.H * (layout.phone ? 0.18 : 0.5), doorH * 0.62)) g = total
    goal = Math.max(goal, g)
    const v = Math.min((goal - s) * (1 - Math.exp(-dt * 4.2)), dt * 5200)
    if (v > 0.05) { s += v; draw() }
    const active = goal - s > 6, p = pieces.find((q) => s < q.from + q.len - 0.5) || pieces[pieces.length - 1], [px, py] = p.at(clamp((s - p.from) / p.len)), T = performance.now() / 1000
    spin += ((active ? 1 : 0) - spin) * Math.min(1, dt * 8)
    lean += ((px > layout.W - 64 ? -1 : 1) - lean) * Math.min(1, dt * 7); const z = layout.phone ? 0.8 : 1.12   // near the right edge the pencil turns over so it stays on the page
    pencil.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(Math.sin(T * 21) * 7 * spin + Math.sin(T * 1.6) * 2).toFixed(2)}) scale(${(z * lean).toFixed(3)} ${z})`)
    if (!self.done && s > pieces[doorAt].from + (total - pieces[doorAt].from) * 0.82) { self.done = true; self.onDoor?.() }
  }
  return Object.assign(self, { build, update })
}
