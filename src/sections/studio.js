/* Gable at work, seen through a round window that leans towards you. */
import { createLine } from './line.js'
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export function createStudio(ctx) {
  const hole = document.querySelector('.porthole'), video = document.getElementById('gable'), line = createLine(ctx), shots = [...document.querySelectorAll('.process .shutter img')], copy = document.querySelector('.studio-copy')
  let wanted = !ctx.reduce, near = false, rx = 0, ry = 0, tx = 0, ty = 0, pop = 0, pv = 0
  const say = () => { hole.setAttribute('aria-label', wanted ? 'Pause Gable' : 'Play Gable'); hole.classList.toggle('paused', !wanted) }
  const sync = () => { if (near && wanted) { video.preload = 'auto'; video.play().catch((e) => { if (e.name === 'NotAllowedError') { wanted = false; say() } }) } else video.pause() }
  say()
  new IntersectionObserver((e) => { near = e[0].isIntersecting; sync() }, { rootMargin: '30% 0px' }).observe(hole)
  hole.addEventListener('click', () => { wanted = !wanted; pv += 9; say(); sync() })
  addEventListener('pointermove', (e) => { if (!near) return; tx = (e.clientX / ctx.layout.W) * 2 - 1; ty = (e.clientY / ctx.layout.H) * 2 - 1 }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); else sync() })
  function update(dt, y) {
    const st = ctx.director.sec.studio, H = ctx.layout.H
    if (y < st.top - H * 1.1) return
    if (!ctx.reduce) {
      if (near) {
        const k = Math.min(1, dt * 5); rx += (-ty * 9 - rx) * k; ry += (tx * 12 - ry) * k; pv += (-pop * 260 - pv * 11) * Math.min(dt, 0.033); pop += pv * Math.min(dt, 0.033)
        const r = hole.getBoundingClientRect(), enter = clamp((H - r.top) / (H * 0.8), 0, 1), e = 1 - (1 - enter) ** 3
        hole.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(0.72 + 0.28 * e + pop * 0.12).toFixed(3)})`
        hole.style.setProperty('--gx', (50 - ry * 3).toFixed(1) + '%'); hole.style.setProperty('--gy', (22 + rx * 2.4).toFixed(1) + '%')
      }
      for (const im of shots) { const r = im.parentNode.getBoundingClientRect(); if (r.bottom < -80 || r.top > H + 80) continue; im.style.setProperty('--py', (((r.top + r.height / 2) / H - 0.5) * -7).toFixed(2) + '%') }
    }
    line.update(dt, y)
  }
  return { update, resize: () => line.build(), line }
}
