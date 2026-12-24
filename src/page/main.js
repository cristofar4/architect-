import Lenis from 'lenis'
import { $, $$, calm, fillIcons, clamp } from './lib.js'
import { createNav } from './nav.js'
import { createHero } from './hero.js'
import { createHomes } from './homes.js'
import { createStorm } from './storm.js'
import { createEvening } from './evening.js'
import { createPlot } from './plot.js'
import { createInside } from './inside.js'
import { createLight } from './light.js'
import { createStudio } from './studio.js'
import { createVisit } from './visit.js'
import { createPlane } from './plane.js'
import { createFoot } from './foot.js'

fillIcons()
history.scrollRestoration = 'manual'
const lenis = new Lenis({ lerp: calm.matches ? 1 : 0.11, wheelMultiplier: 1, smoothWheel: !calm.matches, anchors: false })
const scrollTo = (el, o = {}) => { const y = el.getBoundingClientRect().top + scrollY + (o.extra ?? parseFloat(el.dataset.land || 0) * innerHeight); lenis.scrollTo(Math.max(0, y), { duration: calm.matches ? 0 : clamp(Math.abs(y - scrollY) / 2600, 0.9, 2.4), easing: (t) => 1 - (1 - t) ** 3, ...o }) }

const places = [
  { name: 'Houses', hint: 'photographs', to: '#houses', words: 'project work gallery portfolio pictures villa home' }, { name: 'Evening', hint: 'light after dark', to: '#evening', words: 'night dusk dark sunset' },
  { name: 'Inside', hint: 'open the house', to: '#inside', words: 'plan rooms drawing energy heating lock security smart kitchen bedroom' }, { name: 'Light', hint: 'pick a lamp', to: '#light', words: 'lamp pendant shade glass' },
  { name: 'Studio', hint: 'who draws it', to: '#studio', words: 'about team architect people' }, { name: 'Start a house', hint: 'dates and keys', to: '#visit', words: 'contact book visit price cost quote email phone extension new' },
]
const nav = createNav({ scrollTo, data: { places, lock: (on) => (on ? lenis.stop() : lenis.start()) } })
const hero = createHero({ scrollTo })
const homes = createHomes({ scrollTo, nav: () => nav }), storm = createStorm({ hero, homes })
const studio = createStudio({ scrollTo })
const parts = [homes, storm, createEvening(), createPlot(), createInside({ scrollTo }), createLight(), studio, createVisit({ desk: studio.desk }), createPlane(), createFoot({ scrollTo })]                                            // sections that need a frame: { frame(now, dt), resize() }

let last = performance.now()
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  requestAnimationFrame(tick)
  lenis.raf(now); hero.frame_(now, dt); for (const p of parts) p.frame(now, dt); nav.frame(dt)
}
function resize() { hero.place(); for (const p of parts) p.resize?.(); nav.resize(); nav.update() }
let w = 0; addEventListener('resize', () => { const same = innerWidth === w && matchMedia('(pointer:coarse)').matches; w = innerWidth; if (!same) resize(); else hero.place() })
new ResizeObserver(() => lenis.resize()).observe(document.body)          // the page grows as pictures arrive: keep the end reachable
lenis.on('scroll', nav.update); addEventListener('scroll', nav.update, { passive: true })

{ const d = new Date(), t = $$('.today span'), f = (o) => new Intl.DateTimeFormat('en-GB', o); t[0].textContent = f({ day: 'numeric', month: 'long' }).format(d); t[1].textContent = f({ hour: '2-digit', minute: '2-digit' }).format(d) }
const ready = Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 1500))])
ready.then(() => { w = innerWidth; resize(); hero.enter(); requestAnimationFrame(tick) })
if (import.meta.env.DEV) window.__page = { nav, hero, lenis, parts }
