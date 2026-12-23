/* A lamp cord hangs from the clock, in front of everything. Pull it and the lamps come on. */
const N = 7
export function createCord({ button, onPull, reduce }) {
  const NS = 'http://www.w3.org/2000/svg'
  const art = document.createElementNS(NS, 'svg'), g = document.createElementNS(NS, 'g')
  art.id = 'cord-art'; art.setAttribute('aria-hidden', 'true')
  g.innerHTML = '<path class="cord-line"/><g class="cord-end"><path class="cord-knob" d="M-3 0h6l3.500 11a6.500 6.500 0 1 1-13 0z"/></g>'
  art.append(g); document.body.append(art)
  const line = g.querySelector('.cord-line'), end = g.querySelector('.cord-end')
  const grab = document.createElement('i')
  Object.assign(grab.style, { position: 'fixed', left: 0, top: 0, width: '52px', height: '60px', margin: '-18px 0 0 -26px', zIndex: 21, cursor: 'grab', touchAction: 'none', pointerEvents: 'auto' })
  grab.setAttribute('aria-hidden', 'true')
  document.body.append(grab)
  let pts = [], len = 58, held = null, pulled = 0, armed = false, shown = 0, last = { x: 0, y: 0, t: 0 }
  const anchor = () => { const r = button.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom + 6] }
  function reset() { const [x, y] = anchor(); pts = Array.from({ length: N }, (_, i) => ({ x, y: y + (len * i) / (N - 1), px: x, py: y + (len * i) / (N - 1) })) }
  grab.addEventListener('pointerdown', (e) => { held = { x: e.clientX, y: e.clientY }; armed = false; pulled = 0; grab.setPointerCapture(e.pointerId); grab.style.cursor = 'grabbing' })
  grab.addEventListener('pointermove', (e) => { if (held) { held.x = e.clientX; held.y = e.clientY } })
  const drop = () => { if (!held) return; if (armed || pulled < 5) { if (pulled < 5) kick(0, 26); onPull() } held = null; grab.style.cursor = 'grab' }
  grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', () => { held = null })
  button.addEventListener('click', () => { kick(0, 26); onPull() })
  addEventListener('pointermove', (e) => { // the air moves when you wave past it
    const e1 = pts[N - 1]; if (!e1 || held) return
    const dx = e.clientX - last.x; last = { x: e.clientX, y: e.clientY }
    if (Math.abs(e.clientX - e1.x) < 34 && Math.abs(e.clientY - e1.y) < 46) kick(Math.max(-9, Math.min(9, dx * 0.4)), 0)
  }, { passive: true })
  function kick(x, y) { const p = pts[N - 1]; if (!p || reduce) return; p.px -= x; p.py -= y }
  function update(dt, wind = 0) {
    if (!pts.length) reset()
    const [ax, ay] = anchor(), h = Math.min(dt, 0.033) * 60
    if (Math.abs(ax - pts[0].x) > 60) reset()
    for (let i = 1; i < N; i++) { const p = pts[i], vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985; p.px = p.x; p.py = p.y; p.x += vx + wind * 0.02 * i; p.y += vy + 0.75 * h * h }
    if (held) { const p = pts[N - 1], dx = held.x - ax, dy = Math.max(8, held.y - ay), d = Math.hypot(dx, dy), m = Math.min(d, len + 46 * (1 - Math.exp(-Math.max(0, d - len) / 60))); p.x = ax + (dx / d) * m; p.y = ay + (dy / d) * m; pulled = Math.max(pulled, m - len); if (m - len > 20) armed = true }
    const seg = len / (N - 1), stretch = held ? 1 + Math.max(0, Math.hypot(pts[N - 1].x - ax, pts[N - 1].y - ay) - len) / len : 1
    for (let k = 0; k < 14; k++) {
      pts[0].x = ax; pts[0].y = ay
      for (let i = 0; i < N - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg * stretch) / d / 2
        if (i) { a.x += dx * f; a.y += dy * f }
        if (!(held && i === N - 2)) { b.x -= dx * f * (i ? 1 : 2); b.y -= dy * f * (i ? 1 : 2) }
      }
    }
    let d = `M${ax.toFixed(1)} ${(ay - 7).toFixed(1)}L${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
    for (let i = 1; i < N - 1; i++) { const a = pts[i], b = pts[i + 1]; d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}` }
    const e = pts[N - 1], q = pts[N - 2], ang = (Math.atan2(e.y - q.y, e.x - q.x) * 180) / Math.PI - 90
    line.setAttribute('d', d + `L${e.x.toFixed(1)} ${e.y.toFixed(1)}`)
    end.setAttribute('transform', `translate(${e.x.toFixed(1)} ${e.y.toFixed(1)}) rotate(${ang.toFixed(1)})`)
    grab.style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px)`
    g.style.opacity = shown; grab.style.display = shown ? '' : 'none'
  }
  return { update, kick, reset, show: (v) => { shown = v ? 1 : 0 }, setLength: (v) => { len = v; reset() } }
}
