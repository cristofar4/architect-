/* Pins on the rooms, and the thread of sunlight that climbs through them. */
import { lift } from '../stage/stage.js'
import { clock } from '../stage/sky.js'
const INFO = {
  kitchen: ['Kitchen', 7.5, 1], living: ['Living room', 19], hall: ['Hall and stair', 17],
  studio: ['Drawing studio', 10, 1], library: ['Library', 16], piano: ['Piano', 20.5],
  terrace: ['Long table', 13, 1], bedroom: ['Bedroom', 22.5], bath: ['Bath', 21], child: ['Small bedroom', 20],
}
export function createHouse({ stage, layout, overlay, peek }) {
  const box = document.getElementById('pins'), pins = [], NS = 'http://www.w3.org/2000/svg'
  const glow = document.createElementNS(NS, 'path'), thread = document.createElementNS(NS, 'path')
  glow.setAttribute('class', 'thread-glow'); thread.setAttribute('class', 'thread'); const both = document.createElementNS(NS, 'g'); both.setAttribute('clip-path', 'url(#win)'); both.append(glow, thread); overlay.append(both)
  let floor = ''
  function init(model) {
    const order = {}
    for (const [id, r] of Object.entries(model.rooms)) {
      const [name, hour, main] = INFO[id], b = document.createElement('button'), i = (order[r.part] = (order[r.part] ?? -1) + 1)
      b.type = 'button'; b.className = 'room'; b.style.setProperty('--i', i); b.tabIndex = -1
      b.innerHTML = `<span class="dot"></span><span class="tag">${name}<small>best at ${clock(hour)}</small></span>`
      b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') peek.to(hour) })
      b.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') peek.off() })
      b.addEventListener('focus', () => peek.to(hour)); b.addEventListener('blur', () => peek.off())
      b.addEventListener('click', () => { const on = !b.classList.contains('pick'); pins.forEach((p) => p.el.classList.remove('pick')); b.classList.toggle('pick', on); on ? peek.to(hour) : peek.off() })
      box.append(b); pins.push({ el: b, at: r.at, part: r.part, main, p: {} })
    }
    document.querySelectorAll('[data-area]').forEach((b) => { b.textContent = Math.round(model.floors[b.dataset.area]) })
  }
  function show(f) { if (f === floor) return; floor = f; pins.forEach((p) => { const on = p.part === f; p.el.classList.toggle('on', on); p.el.tabIndex = on ? 0 : -1; p.el.classList.remove('pick') }); peek.off() }

  const PATH = [[13, 1.5, -1.2, 'ground'], [7.7, 1.2, -3, 'ground'], [5.75, 0.95, -3.25, 'ground'], [2.6, 1.3, -4.4, 'ground'], [-1.4, 2.4, -5.4, 'ground'], [-1.2, 3.4, -4.2, 'first'], [1.6, 4, -4.6, 'first'], [4.6, 4.05, -4.75, 'first'], [7.4, 5.3, -4.6, 'first'], [8.4, 6.4, -2.2, 'second'], [6.6, 6.9, -2.6, 'second'], [5.6, 7.15, -4.9, 'second']]
  const pt = {}, bez = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
  let last = -1
  function update(t) {
    const picked = pins.some((p) => p.part === floor && (p.el.classList.contains('pick') || p.el.matches(':hover,:focus-visible')))
    for (const p of pins) {
      if (p.part !== floor) continue
      stage.project(p.at[0], p.at[1] + lift(p.part), p.at[2], p.p)
      p.el.style.transform = `translate(${p.p.x.toFixed(1)}px,${p.p.y.toFixed(1)}px)`
      p.el.classList.toggle('flip', p.p.x > layout.W - 215); if (layout.phone || layout.short) p.el.style.setProperty('--dx', (Math.min(layout.W - 76, Math.max(76, p.p.x)) - p.p.x).toFixed(0) + 'px')
      p.el.classList.toggle('near', !!p.main && !picked)
    }
    const vis = t > 0.012
    if (!vis) { if (last > 0) { thread.setAttribute('d', ''); glow.setAttribute('d', '') } last = t; return }
    last = t
    const n = PATH.length - 1, N = 72, upto = t * N; let d = ''
    for (let i = 0; i <= Math.min(N, Math.ceil(upto)); i++) {
      const u = (Math.min(i, upto) / N) * n, k = Math.min(n - 1, Math.floor(u)), f = u - k, q = [PATH[Math.max(0, k - 1)], PATH[k], PATH[k + 1], PATH[Math.min(n, k + 2)]]
      const y = (p) => p[1] + lift(p[3])
      stage.project(bez(q[0][0], q[1][0], q[2][0], q[3][0], f), bez(y(q[0]), y(q[1]), y(q[2]), y(q[3]), f), bez(q[0][2], q[1][2], q[2][2], q[3][2], f), pt)
      d += `${i ? 'L' : 'M'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    }
    thread.setAttribute('d', d); glow.setAttribute('d', d)
  }
  return { init, show, update, pins, get floor() { return floor } }
}
