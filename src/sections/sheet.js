/* One project, full screen. The photograph you clicked grows into the page. */
import { gsap } from 'gsap'
import { PROJECTS, sign } from '../data/projects.js'
import { splitWords, fixLines } from '../text.js'
const N = PROJECTS.length, pic = (n, s) => `./photos/${n}-${s}.webp`
const picture = (n, w, h, alt, lazy = true) => `<img src="${pic(n, 'm')}" srcset="${pic(n, 'm')} ${w > h ? 1200 : 864}w, ${pic(n, 'l')} ${w}w" sizes="(max-width:900px) 100vw, 90vw" width="${w}" height="${h}" alt="${alt}"${lazy ? ' loading="lazy"' : ''}>`

export function createSheet(ctx, { rectOf, hide }) {
  const box = document.getElementById('sheet'), self = { opened: false }
  let cur = -1, io = null
  function fill(i) {
    const p = PROJECTS[i], n = PROJECTS[(i + 1) % N], w = p.w > p.h ? 1840 : 1324, h = Math.round((w * p.h) / p.w)
    box.setAttribute('aria-label', p.name)
    box.innerHTML = `<div class="sheet-in" data-lenis-prevent>
      <button class="close" type="button" aria-label="Close ${p.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg><span>Close</span></button>
      <header class="sheet-hero"><div class="sheet-img" style="--fx:${(p.focus * 100).toFixed(0)}%">${picture(p.photo, w, h, p.alt, false)}</div><div class="sheet-title"><h2>${p.name}</h2></div></header>
      <div class="sheet-body"><div class="stay">${sign(p.sign)}<dl><dt>What stayed</dt><dd>${p.stayed}</dd><dt>What we drew</dt><dd>${p.kind}</dd></dl></div><div class="sheet-text">${p.text.map((t) => `<p>${t}</p>`).join('')}</div></div>
      ${p.pair ? `<figure class="pair rise" style="--x:50%"><div class="pair-box">${picture(p.pair[0], p.pair[2], p.pair[3], p.pair[4])}<div class="pair-top">${picture(p.pair[1], p.pair[2], p.pair[3], '')}</div><i class="pair-line"></i><input type="range" min="0" max="100" value="50" step="0.5" aria-label="Drag from day to night"></div><figcaption>Drag across to bring the evening in.</figcaption></figure>` : ''}
      ${p.shots.length ? `<div class="shots">${p.shots.map(([f, sw, sh, alt, k]) => `<figure class="shutter ${k}">${picture(f, sw, sh, alt)}</figure>`).join('')}</div>` : ''}
      <a class="next" href="#project-${n.id}"><span class="next-label">Next house</span> <span class="next-name">${n.name}</span>${sign(n.sign)}</a></div>`
    splitWords(box, 'h2')
    const r = box.querySelector('.pair input')
    if (r) { const f = box.querySelector('.pair'); r.addEventListener('input', () => { f.style.setProperty('--x', r.value + '%'); f.classList.add('used') }) }
    box.querySelector('.close').addEventListener('click', close)
    io?.disconnect(); io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); if (e.target.matches('.pair') && !ctx.reduce) { const o = { x: 100 }; gsap.to(o, { x: 50, duration: 1.7, ease: 'power3.inOut', delay: 0.2, onUpdate: () => { if (!e.target.classList.contains('used')) { e.target.style.setProperty('--x', o.x + '%'); r.value = o.x } } }) } } }), { root: box, threshold: 0.15 })
    box.querySelectorAll('.shutter,.pair,.sheet-body,.next').forEach((e) => io.observe(e))
  }
  function open(i) {
    const rect = rectOf(i), swap = self.opened
    if (swap) { gsap.to('.sheet-in', { opacity: 0, y: -30, duration: 0.28, ease: 'power2.in', onComplete: () => { fill(i); box.scrollTop = 0; settle(i, null) } }) } else {
      fill(i); self.opened = true; document.documentElement.classList.add('locked'); ctx.lenis?.stop(); box.showModal(); box.scrollTop = 0; settle(i, rect)
    }
    cur = i; history.replaceState(null, '', '#project-' + PROJECTS[i].id)
  }
  function settle(i, rect) {
    fixLines(box, '.sheet-title h2')
    const img = box.querySelector('.sheet-img'), title = box.querySelector('.sheet-title'), r = img.getBoundingClientRect()
    const done = () => { box.classList.add('ready'); title.classList.add('on') }
    box.classList.remove('ready')
    if (ctx.reduce) { box.style.setProperty('--veil', 1); return done() }
    if (rect) {
      hide(i)
      gsap.fromTo(box, { '--veil': 0 }, { '--veil': 1, duration: 0.55, ease: 'power1.out' })
      gsap.fromTo(img, { x: rect.x - r.x, y: rect.y - r.y, width: rect.w, height: rect.h }, { x: 0, y: 0, width: r.width, height: r.height, duration: 1.05, ease: 'expo.inOut', onComplete: () => { gsap.set(img, { clearProps: 'all' }); hide(-1) } })
      gsap.fromTo(img.firstChild, { scale: 1.0 }, { scale: 1, duration: 1.05 })
      setTimeout(done, 700)
    } else {
      gsap.fromTo(box, { '--veil': self.opened ? 1 : 0 }, { '--veil': 1, duration: 0.3 })
      gsap.fromTo(img, { clipPath: 'inset(48% 8% 48% 8% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath' })
      gsap.fromTo(img.firstChild, { scale: 1.25 }, { scale: 1, duration: 1.5, ease: 'expo.out' }); setTimeout(done, 520)
    }
  }
  function close() {
    if (!self.opened) return
    const end = () => { self.opened = false; box.close(); document.documentElement.classList.remove('locked'); ctx.lenis?.start(); hide(-1); history.replaceState(null, '', '#work'); gsap.set(box, { clearProps: 'all' }) }
    if (ctx.reduce) return end()
    self.opened = false
    const rect = rectOf(cur)
    if (rect) { box.classList.add('leaving'); gsap.to(box, { clipPath: `inset(${rect.y}px ${ctx.layout.W - rect.x - rect.w}px ${ctx.layout.H - rect.y - rect.h}px ${rect.x}px round 22px)`, duration: 0.7, ease: 'expo.inOut' }); gsap.to(box, { opacity: 0, duration: 0.22, delay: 0.58, onComplete: () => { box.classList.remove('leaving'); end() } }) } else gsap.to(box, { opacity: 0, y: 40, duration: 0.35, onComplete: end })
  }
  box.addEventListener('cancel', (e) => { e.preventDefault(); close() })
  return Object.assign(self, { open, close })
}
