/* The plan, folded into a paper plane. It leaves the crew's desk, crosses the sky and is gone when the booking screen arrives.
   It lies above both scenes, so it does not notice the change from one to the other. */
import { $, $$, calm, mix, smooth, span, clamp, Spring } from './lib.js'

const PATH = { wide: [[0.2, 1.08], [0.36, 0.72], [0.4, 0.2], [1.1, 0.16]], tall: [[-0.2, 0.98], [0.34, 0.86], [0.3, 0.36], [1.22, 0.3]] }     // four points of one curve, in shares of the screen
const NOSE = 32                                                                       // the drawing points this many degrees upwards

export function createPlane() {
  const root = $('.plane'), body = $('svg', root), dashes = $$('i', root), next = $('#visit'), tall = matchMedia('(max-width:1023px),(orientation:portrait)'), s = new Spring(0, 70, 17)
  let W = 1, H = 1, P = PATH.wide, when = [-0.34, 0.42], live = false, t = 0
  const at = (k, i) => { const a = 1 - k; return a ** 3 * P[0][i] + 3 * a * a * k * P[1][i] + 3 * a * k * k * P[2][i] + k ** 3 * P[3][i] }
  const place = (e, k, dy = 0, turn = 0, extra = '') => {
    const x = at(k, 0) * W, y = at(k, 1) * H, x2 = at(k + 0.01, 0) * W, y2 = at(k + 0.01, 1) * H
    e.style.transform = `translate(${x.toFixed(1)}px,${(y + dy).toFixed(1)}px) rotate(${(Math.atan2(y2 - y, x2 - x) * 57.3 + turn).toFixed(1)}deg)${extra}`
  }
  return {
    resize() { W = document.documentElement.clientWidth; H = innerHeight; P = tall.matches ? PATH.tall : PATH.wide; when = tall.matches ? [-0.42, 0.21] : [-0.34, 0.42] },
    frame(now, dt) {
      if (calm.matches) return
      s.to = 1.4 * span(-next.getBoundingClientRect().top / H, ...when); s.step(dt)          // 1 is the edge of the screen, the rest lets the trail follow it out
      const k = clamp(s.v, 0, 1.4), show = k > 0.002 && k < 1.397
      if (show !== live) { live = show; root.style.visibility = show ? 'visible' : 'hidden' }
      if (!live) return
      t += dt; place(body, k, Math.sin(t * 2.1) * 5, NOSE + Math.sin(t * 1.7) * 2.4, ` scale(${mix(0.72, 1, smooth(span(k, 0, 0.5))).toFixed(3)})`)
      dashes.forEach((d, i) => { const q = k - 0.075 - i * 0.027; if (q > 0) place(d, q); d.style.opacity = q > 0 ? (0.95 * (1 - i / dashes.length)).toFixed(2) : 0 })
    },
  }
}
