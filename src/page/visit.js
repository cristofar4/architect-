/* Start a house, after the flight booking screen in the references. A folded panel rises into the sky and opens like a book: the left page asks,
   the right page answers while you type. The headline's second line is the answer too: the month you get the keys. */
import { $, $$, clamp, mix, span, smooth, Spring, calm, near } from './lib.js'

// name, photo, its best part, storeys, bedrooms and square metres: the same figures as in the houses above (homes.js)
const HOUSES = [{ n: 'Terrace House', p: 'terraceb', x: '42% 40%', s: 2, b: 4, a: 310 }, { n: 'Gum Tree House', p: 'euc-day', x: '55% 50%', s: 2, b: 5, a: 340 }, { n: 'Court House', p: 'court-pool', x: '50% 50%', s: 1, b: 3, a: 210 },
  { n: 'Ribbon House', p: 'hill', x: '60% 50%', s: 2, b: 4, a: 290 }, { n: 'Screen House', p: 'slat-day', x: '50% 45%', s: 2, b: 3, a: 240 }]
const TIME = [0, 7, 9, 12, 14, 18, 20], EXT = [0, 4, 5, 6, 8, 9, 10]            // months by bedrooms: the same figures as the chart on the first screen
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function createVisit({ desk }) {
  const root = $('#visit'), stick = $('.stick', root), fold = $('.fold', root), body = $('.body', root), left = $('.half.l', root), right = $('.half.r', root), form = $('form', root), slip = $('.slip', root), keys = $('.keys b', root), pics = $$('.pic img', root), mover = $('.mover', root), arc = $('.dash', root), done = $('.done', root), months = $('#start-month'), type = $('#house-type'), beds = $('#beds'), extras = $$('.extras button', root), pitch = $('.pitch', root), sketch = $('.mysketch', root)
  const small = matchMedia('(max-width:1023px),(orientation:portrait)')
  let VW = 1, VH = 1, on = false, bed = 4, flip = 0, shown = '', busy = false, tall = false, opened = 0, S = {}
  const tx = new Spring(0, 50, 11), ty = new Spring(0, 50, 11), run = new Spring(0, 26, 9), hinge = new Spring(0, 38, 8.4), flat = new Spring(0, 60, 14)

  // ---- the next eighteen months to choose from ----
  const today = new Date(), first = new Date(today.getFullYear(), today.getMonth() + 1, 1); for (let i = 0; i < 18; i++) { const d = new Date(first.getFullYear(), first.getMonth() + i, 1), o = document.createElement('option'); o.value = `${d.getFullYear()}-${d.getMonth()}`; o.textContent = `${SHORT[d.getMonth()]} ${d.getFullYear()}`; months.append(o) }
  const plus = (m, n) => { const [y, k] = m.split('-').map(Number), d = new Date(y, k + n, 1); return [d.getMonth(), d.getFullYear()] }, say = ([m, y], L = SHORT) => `${L[m]} ${y}`
  function roll(e, t) { if (e.textContent === t) return; e.textContent = t; if (!calm.matches && on) e.animate([{ transform: 'translateY(.5em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }) }

  function update() {
    const ext = $('#kind-ext').checked, stone = $('#way-concrete').checked, cellar = extras[3].getAttribute('aria-pressed') === 'true', base = (ext ? EXT : TIME)[bed] + (cellar ? 2 : 0), slow = base + (ext ? 1 : 2), m = stone ? slow : base, h = HOUSES[+type.value], area = ext ? 18 + bed * 22 : h.a + (bed - h.b) * 50
    S = { ext, stone, m, h, area, bed, start: plus(months.value, 0), end: plus(months.value, m), from: $('#from-town').value.trim(), to: $('#to-town').value.trim(), extras: extras.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.toLowerCase()) }
    beds.textContent = bed; const ways = $$('.way', root);[base, slow].forEach((n, i) => { roll($('.m', ways[i]), `${n} months`); roll($('.d', ways[i]), say(plus(months.value, n))) })
    roll($('.cap h3', root), ext ? 'Your extension' : h.n); $('.cap p', root).textContent = stone ? 'cast concrete' : 'timber frame'; roll($('.ft', root), S.from || 'Your town'); roll($('.tt', root), S.to || 'Your plot'); roll($('.s', root), say(S.start)); roll($('.k', root), say(S.end)); roll($('.k2', root), say(S.end)); roll($('.mid', root), `${m} months`); roll(keys, say(S.end, LONG)); roll($('.v1', root), `${bed}`); roll($('.v2', root), `${area} m²`); roll($('.v3', root), `${ext ? 1 : h.s + (cellar ? 1 : 0)}`); roll($('.v4', root), `${m}`); $('.bedcount em', root).textContent = ext ? 'New rooms' : 'Bedrooms'
    if (loaded) picture(h)
  }
  function picture(h) { if (shown === h.p) return; shown = h.p; const n = pics[flip ^= 1], o = pics[flip ^ 1], s = innerWidth * Math.min(devicePixelRatio || 1, 2) > 1500 && !small.matches ? 'l' : 'm'; n.onload = () => { n.classList.add('up'); o.classList.remove('up') }; n.style.objectPosition = h.x; n.alt = h.n; n.src = `./photos/${h.p}-${s}.webp`; if (n.complete && n.naturalWidth) n.onload() }
  let loaded = false; near(root, () => { if (loaded) return; loaded = true; $$('img[data-src]', root).forEach((i) => { i.src = i.dataset.src.replace('sky-*', innerWidth > innerHeight ? 'sky-l' : 'sky-m').replace('*', small.matches ? 'm' : 'l') }); $('.mugshot', root).style.backgroundImage = 'url(./visit/face.webp)'; update() }, '180% 0px')

  // a house brings its own number of bedrooms, until the visitor counts them; the house opened last further up is already chosen here
  let picked = false, counted = false; const steps = $$('.bedcount button', root), count = (n) => { bed = clamp(n, 1, 6); steps.forEach((q, j) => { q.disabled = j ? bed >= 6 : bed <= 1 }) }, own = () => { if (!counted) count(HOUSES[+type.value].b) }
  type.addEventListener('input', () => { picked = true; own() }); document.addEventListener('house-opened', (e) => { const i = HOUSES.findIndex((h) => h.n === e.detail); if (picked || i < 0) return; type.value = i; own(); update() })
  form.addEventListener('input', update); form.addEventListener('change', update)
  steps.forEach((b, i) => b.addEventListener('click', () => { counted = true; count(bed + (i ? 1 : -1)); update() }))
  extras.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); update() }))
  $('.swap', root).addEventListener('click', (e) => { const a = $('#from-town'), b = $('#to-town');[a.value, b.value] = [b.value, a.value]; e.currentTarget.animate([{ rotate: '0deg' }, { rotate: '180deg' }], { duration: 500, easing: 'cubic-bezier(.3,1.5,.5,1)' }); update() })
  form.addEventListener('submit', (e) => { e.preventDefault(); update(); run.jump(0); run.to = 1; if (tall) right.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); right.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.08)' }, { filter: 'brightness(1)' }], { duration: 700 }) })

  // ---- the letter ----
  function letter() { const w = S.ext ? `an extension with ${S.bed} new ${S.bed > 1 ? 'rooms' : 'room'}` : `a house like the ${S.h.n}, with ${S.bed} bedroom${S.bed > 1 ? 's' : ''}`, a = S.extras.length ? ` Please add: ${S.extras.join(', ')}.` : ''; return `Hello Storey,\n\nI would like ${w}, about ${S.area} m², in ${S.stone ? 'cast concrete' : 'a timber frame'}.${S.to ? ` The plot is in ${S.to}.` : ''}${S.from ? ` I live in ${S.from}.` : ''}\n\nI could start in ${say(S.start, LONG)} and hope for the keys by ${say(S.end, LONG)}.${a}${desk?.touched ? '\n\nI also drew a line on Gable’s sheet.' : ''}\n\nWhen can somebody walk the plot with me?` }
  let from = null; const show = (v) => { slip.classList.toggle('up', v); slip.setAttribute('aria-hidden', !v); slip.toggleAttribute('inert', !v); if (v) { from = document.activeElement; $('.x', slip).focus({ preventScroll: true }) } else from?.focus({ preventScroll: true }) }; slip.toggleAttribute('inert', true)
  $('.send', root).addEventListener('click', () => { update(); const t = letter(); $('.text', slip).textContent = t; $('a', slip).href = `mailto:hello@storey.example?subject=${encodeURIComponent(S.ext ? 'An extension' : 'A new house')}&body=${encodeURIComponent(t)}`; show(true) })
  $('.x', slip).addEventListener('click', () => show(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && slip.classList.contains('up')) show(false) }); addEventListener('pointerdown', (e) => { if (tall && slip.classList.contains('up') && !slip.contains(e.target)) show(false) })
  $('.copy', slip).addEventListener('click', async () => { const s = $('.copy span', slip), t = $('.text', slip); let ok = false; try { await navigator.clipboard.writeText(t.textContent); ok = true } catch { const r = document.createRange(); r.selectNodeContents(t); const q = getSelection(); q.removeAllRanges(); q.addRange(r) } s.textContent = ok ? 'Copied' : 'Selected, now copy'; setTimeout(() => { s.textContent = 'Copy' }, 2200) })
  $('.bell', root).addEventListener('click', () => {                    // a real calendar file for the first day
    const [m, y] = S.start, d = `${y}${String(m + 1).padStart(2, '0')}01`, e = `${y}${String(m + 1).padStart(2, '0')}02`, t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Storey//Start a house//EN', 'BEGIN:VEVENT', `UID:start-${d}@storey.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${e}`, `SUMMARY:First day of ${S.ext ? 'the extension' : S.h.n}`, `DESCRIPTION:${S.m} months to the keys in ${say(S.end, LONG)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = 'first-day.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $('.bell', root).animate([{ rotate: '0deg' }, { rotate: '-16deg' }, { rotate: '14deg' }, { rotate: '-8deg' }, { rotate: '0deg' }], 620)
  })

  stick.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || tall) return; tx.to = e.clientX / VW - 0.5; ty.to = e.clientY / VH - 0.5 })
  fold.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') busy = true }); fold.addEventListener('pointerleave', () => { busy = fold.contains(document.activeElement) }); fold.addEventListener('focusin', () => { busy = true }); fold.addEventListener('focusout', () => { busy = fold.matches(':hover') })
  function resize() { VW = stick.clientWidth; VH = innerHeight; tall = small.matches; root.classList.toggle('tall', tall); const home = tall ? document.body : stick; if (slip.parentElement !== home) home.append(slip) }   // on a phone the letter lies on top of everything, the street below included
  update()

  return {
    resize,
    frame(t, dt) {
      const r = root.getBoundingClientRect(), vis = r.top <= 0.5 && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('on', on) } if (!on) return
      const y = -r.top / VH, touched = !!desk?.touched; if (touched !== sketch.classList.contains('has')) { sketch.classList.toggle('has', touched); if (touched) desk.flat(sketch, false) }
      root.classList.toggle('hello', y >= 0)
      if (tall) {                                                        // on a phone the lower page swings down as it comes into view
        const f = right.getBoundingClientRect(), o = calm.matches ? 1 : smooth(span(VH - f.top, VH * 0.06, VH * 0.62)); if (o > opened) opened = o; right.style.transform = opened >= 1 ? '' : `perspective(1100px) rotateX(${((1 - opened) * -96).toFixed(2)}deg)`; right.style.willChange = opened > 0 && opened < 1 ? 'transform' : ''; right.style.opacity = opened > 0.02 ? 1 : 0; const l = left.getBoundingClientRect(), a = calm.matches ? 1 : smooth(span(VH - l.top, 0, VH * 0.4)); body.style.transform = a >= 1 ? '' : `translateY(${((1 - a) * 90).toFixed(1)}px) rotate(${((1 - a) * 4).toFixed(2)}deg)`; if (opened > 0.7 && run.to === 0) run.to = 1
      } else {
        const rise = smooth(span(y, 0, 0.56)), wide = span(y, 0.38, 0.88); hinge.to = wide; if (calm.matches) hinge.jump(wide > 0.5 ? 1 : 0); else hinge.step(dt); flat.to = busy ? 1 : 0; flat.step(dt); tx.step(dt); ty.step(dt)
        const o = clamp(hinge.v, 0, 1.06), k = calm.matches ? 0 : 1 - flat.v; body.style.transform = `translate3d(${(-(1 - Math.min(1, o)) * 25).toFixed(2)}%,${((1 - rise) * 118).toFixed(2)}%,0) rotateX(${(k * (3.4 - ty.v * 5) + (1 - rise) * 24).toFixed(2)}deg) rotateY(${(k * (-8 + tx.v * 9) + (1 - rise) * 30).toFixed(2)}deg) rotateZ(${(k * -2.2 + (1 - rise) * 9).toFixed(2)}deg)`; left.style.transform = `rotateY(${((1 - o) * 179.6).toFixed(2)}deg)`; root.style.setProperty('--open', clamp(o).toFixed(3)); root.classList.toggle('held', o > 0.86); if (wide > 0.9 && run.to === 0) run.to = 1
      }
      run.step(dt); const p = clamp(run.v, 0, 1), a = 1 - p, x = a * a * 14 + 2 * a * p * 150 + p * p * 286, yy = a * a * 58 + 2 * a * p * -18 + p * p * 58, an = Math.atan2(2 * a * (-76) + 2 * p * 76, 2 * a * 136 + 2 * p * 136) * 57.3; mover.setAttribute('transform', `translate(${mix(14, x, 0.5 / 0.5).toFixed(1)} ${yy.toFixed(1)}) rotate(${(an * 0.7).toFixed(1)})`); done.style.strokeDashoffset = (100 - p * 100).toFixed(1)
    },
  }
}
