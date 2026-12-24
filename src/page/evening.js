/* Evening, after the Veliqu reference. The last house has filled the screen; the view tilts up, night falls over the very same
   photograph (a day and a night picture of one house, lined up), the big words rise behind its roof and the windows come on. */
import { $, $$, clamp, mix, span, smooth, out3, back, calm, seen, near } from './lib.js'

const PW = 2000, PH = 1653, EXTRA = 320, BASE = 1333                    // the photo with its extra sky, and the part that is the original
const FX = 0.48, FY = 0.5                                               // same crop as the last house in homes.js

export function createEvening() {
  const root = $('#evening'), stick = $('.stick', root), photos = $$('.photo', root), words = $$('.shout .l>span', root), shout = $('.shout', root), nights = $$('.photo .n', root), glow = $$('.photo .lit-up', root), veil = $('.veil', root), clockEl = $('.time', root), cards = $$('.note', root), dots = $$('.spot', root), wires = $('.wires', root), rise = $('.rise', root), above = $('.above', root), heavens = $('.heavens', root)
  const small = matchMedia('(max-width:1023px),(orientation:portrait)')
  let VW = 0, VH = 0, w = 0, h = 0, x = 0, y0 = 0, y1 = 0, on = false, started = false, paths = [], last = -1, lastUp = 0
  const size = () => (innerWidth * Math.min(devicePixelRatio || 1, 2) > 1300 && !navigator.connection?.saveData ? 'l' : 'm')
  function load() { if (started) return; started = true; const s = size(); $$('img[data-src]', root).forEach((im) => { im.src = im.dataset.src.replace('*', s) }) }
  function resize() {
    VW = stick.clientWidth; VH = stick.clientHeight; const k = Math.max(VW / PW, VH / BASE); w = PW * k; h = PH * k; x = (VW - w) * FX; const orig = (VH - BASE * k) * FY - EXTRA * k; y0 = orig
    y1 = small.matches ? Math.min(0, VH * 0.42 - 0.40 * h) : Math.min(0, Math.max(y0, VH * 0.36 - 0.385 * h)); y1 = Math.max(y1, VH - h, y0); if (small.matches) y1 = Math.min(0, Math.max(y0, y1))
    photos.forEach((e) => { e.style.width = `${w}px`; e.style.height = `${h}px` }); last = -1; lastUp = -1
  }
  function wire() {                                                   // right-angled lines from each light to its card
    const s = stick.getBoundingClientRect(); wires.setAttribute('viewBox', `0 0 ${VW} ${VH}`); if (!paths.length) paths = cards.map(() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('pathLength', 1); wires.append(p); return p })
    cards.forEach((c, i) => { const d = dots[i].getBoundingClientRect(), r = c.getBoundingClientRect(), a = d.left - s.left, b = d.top - s.top, cx = r.left - s.left, cy = r.top - s.top; paths[i].setAttribute('d', i ? `M${a} ${b}H${Math.max(a, cx + (small.matches ? r.width * 0.8 : 0))}V${small.matches ? cy : b}` : `M${a} ${b}H${cx + r.width * 0.5}V${cy}`) })
  }

  /* the room card: three pictures of the same house, runs by itself until you stop it */
  const room = $('.rooms', root), pics = $$('img', room), play = $('button', room); let k = 0, run = !calm.matches, t = 0
  const flip = () => { k = (k + 1) % pics.length; pics.forEach((p, i) => p.classList.toggle('on', i === k)); $('b', room).textContent = pics[k].alt }
  const mark = () => { play.setAttribute('aria-pressed', !run); play.setAttribute('aria-label', run ? 'Stop the pictures' : 'Play the pictures'); play.classList.toggle('stopped', !run) }
  play.addEventListener('click', () => { run = !run; if (run) flip(); mark() }); mark()

  return {
    resize,
    frame(now, dt) {
      const r = root.getBoundingClientRect(); if (r.top < VH * 2.5 && r.bottom > -VH) load()
      const vis = r.top < VH && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('seen', on) } if (!on) return
      const p = clamp(-r.top / (2.3 * VH)), up = smooth(span(-r.top, 2.36 * VH, 3 * VH))     // the last part looks up from the house into the sky
      if (up !== lastUp) { lastUp = up; rise.style.transform = up ? `translateY(${(up * 100).toFixed(2)}%)` : ''; above.style.opacity = span(up, 0, 0.16); heavens.style.transform = `translateY(${((1 - up) * VH * 0.42).toFixed(1)}px)`; root.classList.toggle('looking-up', up > 0 && up < 1); root.classList.toggle('late-now', up < 0.12 && p > 0.44); root.classList.toggle('gone', up > 0.999) }
      if (run && p > 0.5) { t += dt; if (t > 2.8) { t = 0; flip() } }
      if (p === last) return; last = p
      const tilt = smooth(span(p, 0.0, 0.32)), dusk = smooth(span(p, 0.12, 0.52)), y = mix(y0, y1, tilt), z = 1 + 0.05 * smooth(span(p, 0.3, 1))
      photos.forEach((e) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(4)})`; e.style.transformOrigin = `${((VW / 2 - x) / w * 100).toFixed(1)}% 46%` })
      nights.forEach((e) => { e.style.opacity = dusk }); glow.forEach((g, i) => { const v = span(p, 0.16 + i * 0.055, 0.18 + i * 0.055); g.style.opacity = v ? (v < 0.5 ? 0.55 : v < 0.75 ? 0.2 : 1) * (1 - smooth(span(dusk, 0.92, 1))) : 0 })
      veil.style.opacity = Math.sin(smooth(span(p, 0.1, 0.62)) * Math.PI) * 0.72 + smooth(span(p, 0.4, 0.7)) * 0.3
      root.classList.toggle('now-dark', p > 0.3)
      words.forEach((s, i) => { const v = out3(span(p, 0.05 + i * 0.07, 0.36 + i * 0.07)); s.style.transform = `translateY(${((1 - v) * 118).toFixed(2)}%)` })
      shout.style.transform = `translateY(${(-smooth(span(p, 0.35, 1)) * VH * 0.035).toFixed(1)}px)`
      const m = Math.round(mix(16 * 60 + 20, 21 * 60 + 40, span(p, 0.04, 0.6)) / 5) * 5; clockEl.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
      root.classList.toggle('late-now', p > 0.44 && up < 0.12); if (p > 0.4) { wire(); paths.forEach((q, i) => { q.style.strokeDashoffset = 1 - smooth(span(p, 0.46 + i * 0.05, 0.6 + i * 0.05)) }) }
    },
  }
}
