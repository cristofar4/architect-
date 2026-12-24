/* First screen: the frame with its notch, the house landing on its table, the day you can drag over it,
   and the small working parts of the reference (rows that open, bars, ring, picture reel). */
import { $, $$, Spring, clamp, mix, span, smooth, out3, back, calm, outline, svg, icon, seen } from './lib.js'

const EASE = 'cubic-bezier(.2,.8,.2,1)', FRAMES = 30
const HOURS = [[0, 8], [0.35, 13], [0.66, 18.2], [0.82, 20.2], [1, 22.5]]
const SKY = [[0.23, 'Morning. Sun on the planted wall.'], [0.41, 'Noon. Shade under the stair.'], [0.585, 'Afternoon. The stone turns warm.'], [0.735, 'Evening. Low sun through every room.'], [0.9, 'Dusk. The walls give their heat back.'], [2, 'Night. The lamps are on.']]
const clock = (t) => { let i = 1; while (i < HOURS.length - 1 && HOURS[i][0] < t) i++; const [a, x] = HOURS[i - 1], [b, y] = HOURS[i], h = mix(x, y, span(t, a, b)), m = Math.floor((h % 1) * 6) * 10; return `${String(Math.floor(h)).padStart(2, '0')}:${String(m).padStart(2, '0')}` }

export function createHero({ scrollTo }) {
  const home = $('#home'), card = $('.card', home), frame = $('.frame', home), pic = $('.pic', frame), still = $('.still', frame), film = $('.film', frame), sweep = $('.sweep', frame), ctx = sweep.getContext('2d')
  const pins = $$('.pin', card), frost = $('.frost', card), clockEl = $('.clock', frost), when = $('.when', frost), nightBtns = [$('.frost button', card), $('[data-tool=night]', card)]
  const small = matchMedia('(max-width:1023px),(orientation:portrait)')
  let W = 0, H = 0, u = 1, notch = 0, visible = true

  /* ---- frame ---- */
  function shape(n = 1) {
    const r = small.matches ? 24 * Math.min(1.3, u) : 28 * u, d = 59 * u * (small.matches ? 0.86 : 1) * n, a = W * (small.matches ? 0.255 : 0.284), b = W * (small.matches ? 0.745 : 0.7), k = Math.min(1, Math.abs(n))
    frame.style.clipPath = `path("${outline([[0, 0, r], [a, 0, 17 * u * k], [a, d, 24 * u * k], [b, d, 24 * u * k], [b, 0, 17 * u * k], [W, 0, r], [W, H, r], [0, H, r]])}")`
  }
  const IMG = 1440 / 1776
  function place() {
    u = parseFloat(getComputedStyle(frame).borderTopLeftRadius) / 28 || 1; W = card.clientWidth; H = card.clientHeight
    shape(notch)
    const ch = Math.max(H, W / IMG), cw = ch * IMG
    const pr = $('.promise', card), from = pr.offsetParent ? pr.offsetTop : Infinity
    pins.forEach((p) => {
      const x = clamp((W - cw) / 2 + p.dataset.x * cw, 24, W - 24); let y = clamp((H - ch) / 2 + p.dataset.y * ch, 24, H - 54)
      if (x > pr.offsetLeft && y + 52 > from) y = Math.max(24, from - 60)          // on tablets the card of promises is large: the pin stays above it
      p.style.left = `${x}px`; p.style.top = `${y}px`
    })
  }

  /* ---- the day: 30 pictures from morning to night, drawn between two at a time ---- */
  const hour = new Spring(0, 60, 15), pics = []; let loaded = 0, asked = false, dragged = false, tour = 0, shownAt = -1, hinted = false
  function askSweep() {
    if (asked) return Promise.resolve(); asked = true
    const order = [0, 29, 15, 7, 22, 3, 11, 18, 26, ...Array(FRAMES).keys()].filter((v, i, a) => a.indexOf(v) === i)
    const one = async (i) => { const im = new Image(); im.src = `./hero/sweep/${String(i).padStart(2, '0')}.webp`; await im.decode(); pics[i] = im; loaded++; shownAt = -1 }
    return (async () => { while (order.length) await Promise.allSettled(order.splice(0, 4).map(one)) })()
  }
  const nearest = (i, step) => { for (let j = i; j >= 0 && j < FRAMES; j += step) if (pics[j]) return j; return -1 }
  function paint(t) {
    if (Math.abs(t - shownAt) < 0.0004 || !loaded) return
    shownAt = t
    const f = clamp(t) * (FRAMES - 1); let a = nearest(Math.floor(f), -1), b = nearest(Math.ceil(f), 1)
    if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return
    ctx.globalAlpha = 1; ctx.drawImage(pics[a], 0, 0, 816, 1006)
    if (b > a) { ctx.globalAlpha = (f - a) / (b - a); ctx.drawImage(pics[b], 0, 0, 816, 1006) }
    const dark = smooth((t - 0.62) / 0.34); if (dark > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.42 * dark; ctx.drawImage(pics[b], 0, 0, 816, 1006); ctx.globalCompositeOperation = 'source-over' }   // after sunset the eye opens up a little
  }
  function say(t) {
    clockEl.textContent = clock(t); when.textContent = SKY.find((s) => t <= s[0])[1]
    const late = t > 0.55; nightBtns[0].firstChild.textContent = late ? 'Morning' : 'Evening'; nightBtns.forEach((b) => b.setAttribute('aria-pressed', late))
  }
  const setHour = (t, quick) => { hour.to = clamp(t); if (quick || calm.matches) hour.jump(hour.to); askSweep(); setView('model') }
  nightBtns.forEach((b) => b.addEventListener('click', () => { dragged = true; tour = 0; hour.k = 26; hour.d = 11; setHour(hour.to > 0.55 ? 0 : 1) }))
  let from = null
  frame.addEventListener('pointerdown', (e) => { if (e.button) return; askSweep(); from = { x: e.clientX, y: e.clientY, h: hour.to, on: e.pointerType === 'mouse', id: e.pointerId } })
  addEventListener('pointermove', (e) => {
    if (!from || e.pointerId !== from.id) return
    const dx = e.clientX - from.x
    if (!from.on) { if (Math.abs(dx) < 8) return; from.on = true; from.x = e.clientX }
    if (Math.abs(dx) > 3) { dragged = true; tour = 0; hour.k = 120; hour.d = 20; setHour(from.h + (e.clientX - from.x) / (W * 0.8)) }
  })
  const drop = () => { from = null }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop)

  /* ---- the other picture: comes in storey by storey ---- */
  const slats = $('.slats', frame), pills = $$('.capsule button', card); let view = 'model', busy = 0
  const other = new Image(); other.className = 'other'; other.alt = ''; other.style.display = 'none'; pic.append(other)
  function setView(v) {
    if (v === view) return
    view = v; pills.forEach((b) => b.dataset.view !== 'more' && b.setAttribute('aria-pressed', b.dataset.view === v)); card.classList.toggle('other-view', v !== 'model')
    const src = v === 'model' ? (hour.v > 0.5 && pics[29] ? './hero/sweep/29.webp' : './hero/day.webp') : './hero/clay.webp', mine = ++busy
    const done = () => { if (mine !== busy) return; other.style.display = v === 'model' ? 'none' : ''; slats.replaceChildren(); shape(1) }
    if (v !== 'model') other.src = src
    if (calm.matches) return done()
    const im = new Image(); im.src = src
    im.decode().catch(() => {}).then(() => {
      if (mine !== busy) return
      const n = 4, ch = Math.max(H, W / IMG), cw = ch * IMG
      slats.replaceChildren(...Array.from({ length: n }, (_, i) => { const e = document.createElement('i'), h = H / n; Object.assign(e.style, { top: `${i * h - 0.5}px`, height: `${h + 1}px`, backgroundImage: `url(${src})`, backgroundSize: `${cw * 1.024}px ${ch * 1.024}px`, backgroundPosition: `${(W - cw * 1.024) / 2}px ${(H - ch * 1.024) / 2 - i * h}px` }); return e }))
      const runs = [...slats.children].map((e, i) => e.animate([{ transform: `translateX(${i % 2 ? 101 : -101}%)` }, { transform: 'none' }], { duration: 760, delay: (n - 1 - i) * 90, easing: 'cubic-bezier(.3,1.05,.4,1)', fill: 'both' }))
      Promise.all(runs.map((r) => r.finished)).then(done, () => {})
    })
  }
  pills.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.view === 'more') return scrollTo($('#houses'))
    if (b.dataset.view === 'model' && view === 'model') { hour.k = 26; hour.d = 11; hour.to = 0; tour = 0; return play() }
    setView(b.dataset.view)
  }))
  $('[data-tool=houses]', card).addEventListener('click', () => scrollTo($('#houses')))
  pins.forEach((p) => p.addEventListener('click', () => scrollTo($(p.dataset.to) || $('#houses'))))

  /* ---- the film of the house landing ---- */
  let filmOver = false
  const settle = () => { if (filmOver) return; filmOver = true; frame.classList.add('set'); film.style.transition = 'opacity .5s'; film.style.opacity = 0; setTimeout(() => film.pause(), 600); wait(900).then(startTour) }
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
  function play() {
    if (calm.matches || navigator.connection?.saveData) return settle()
    if (!film.src) film.src = film.canPlayType('video/webm; codecs="vp9"') ? './hero/build.webm' : './hero/build.mp4'
    filmOver = false; film.currentTime = 0
    const late = setTimeout(settle, 2600)                              // slow line or autoplay refused: the finished picture is shown instead
    film.addEventListener('playing', () => { clearTimeout(late); if (filmOver) return; film.style.transition = ''; film.style.opacity = 1 }, { once: true })
    film.play().catch(() => { clearTimeout(late); settle() })
  }
  film.addEventListener('ended', settle); film.addEventListener('error', settle)
  /* once, by itself, a day passes over the model so nobody has to guess that it can */
  async function startTour() { if (dragged || hinted || calm.matches || navigator.connection?.saveData) return; hinted = true; await askSweep(); if (loaded === FRAMES && !dragged && visible && scrollY < 80 && view === 'model') { tour = 0.0001; say(0) } }

  /* ---- working parts on both sides ---- */
  const rows = $$('.steps li', home)
  rows.forEach((li) => $('button', li).addEventListener('click', () => { const on = !li.classList.contains('on'); rows.forEach((x) => { const y = x === li && on; x.classList.toggle('on', y); $('button', x).setAttribute('aria-expanded', y) }) }))

  const chart = $('.chart', home), ticks = $('.plot ol', chart), bars = $('.plot ul', chart), title = $('h2 span', chart), flip = $('h2 button', chart)
  const DATA = [{ title: 'Months to build', unit: 'months', top: 20, v: [7, 9, 12, 14, 18] }, { title: 'Weeks of drawing', unit: 'weeks', top: 16, v: [6, 8, 10, 12, 15] }]; let set = 0, grown = false
  bars.innerHTML = DATA[0].v.map((_, i) => `<li tabindex="0" style="--n:${i};--v:0"><i></i><span>${i + 1}<em> bed</em></span><output></output></li>`).join('')
  function chartNow() {
    const d = DATA[set]; title.textContent = d.title; ticks.innerHTML = [1, 0.75, 0.5, 0.25].map((k) => `<li style="--k:${k}">${d.top * k}</li>`).join('')
    $$('li', bars).forEach((li, i) => { li.style.setProperty('--v', grown ? d.v[i] / d.top : 0); $('output', li).textContent = `${d.v[i]} ${d.unit}`; li.setAttribute('aria-label', `${i + 1} bedroom${i ? 's' : ''}: ${d.v[i]} ${d.unit}`) })
  }
  chartNow(); flip.addEventListener('click', () => { set = 1 - set; flip.setAttribute('aria-pressed', !!set); flip.setAttribute('aria-label', set ? 'Show months to build instead' : 'Show weeks of drawing instead'); chart.setAttribute('aria-label', `${DATA[set].title} by number of bedrooms`); chartNow() })

  const ring = $('.ring', home), art = $('svg', ring), faces = $$('.disc img', ring), says = $$('li button', ring); let turn = 0, ringAt = 0
  { const g = svg('linearGradient', { id: 'fade', gradientUnits: 'userSpaceOnUse', x1: 8, y1: 90, x2: 196, y2: 128 }, svg('defs', {}, art)); svg('stop', { offset: 0, 'stop-color': '#151312' }, g); svg('stop', { offset: 0.4, 'stop-color': '#151312', 'stop-opacity': 0.55 }, g); svg('stop', { offset: 1, 'stop-color': '#151312', 'stop-opacity': 0 }, g)
    const at = (a) => `${107 + 101 * Math.cos((a * Math.PI) / 180)} ${105 + 101 * Math.sin((a * Math.PI) / 180)}`
    svg('path', { class: 'arc', d: `M${at(-40)}A101 101 0 1 0 ${at(40)}`, fill: 'none', stroke: 'url(#fade)', 'stroke-width': 1.3, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, art) }
  const DOTS = [[-118, 0], [-155, 1], [-184, 2]].map(([a]) => svg('circle', { cx: 107 + 101 * Math.cos((a * Math.PI) / 180), cy: 105 + 101 * Math.sin((a * Math.PI) / 180), r: 5.5, fill: '#151312' }, art))
  function setTurn(i) { turn = i; faces.forEach((f, j) => { f.loading = 'eager'; f.classList.toggle('on', j === i) }); DOTS.forEach((d, j) => { d.style.transition = 'r .5s cubic-bezier(.3,1.8,.5,1),fill .3s'; d.style.r = j === i ? '8px' : '5.5px'; d.style.fill = j === i ? '#ff5a34' : '#151312' }) }
  says.forEach((b, i) => { b.addEventListener('click', () => { setTurn(i); ringAt = 1e9 }); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { setTurn(i); ringAt = 9 } }) })

  const reel = $('.reel figure', home), coins = $('.coins', home), REEL = [['thumb-1', 'A carpenter cutting roof beams on site'], ['thumb-2', 'Steel fins on a facade'], ['thumb-4', 'A roof of curved ribs in a garden'], ['thumb-3', 'A finished front door in cedar']]; let at = 0
  function stepped() { const w = reel.clientWidth, h = reel.clientHeight, k = w / 226, r = 15 * k, a = Math.max(92 * k, 86), b = 19 * k; reel.style.clipPath = `path("${outline([[0, b, r], [a, b, 9 * k], [a, 0, 9 * k], [w, 0, r], [w, h, r], [0, h, r]])}")`; reel.style.borderRadius = 0 }
  coins.addEventListener('click', () => {
    at = (at + 1) % REEL.length; const im = new Image(); im.alt = REEL[at][1]; im.src = `./hero/${REEL[at][0]}.webp`; im.width = 520; im.height = 214
    const old = $$('img', reel); reel.append(im)
    if (calm.matches) return old.forEach((o) => o.remove())
    im.animate([{ clipPath: 'inset(0 0 0 100%)', transform: 'translateX(26%) scale(1.2)' }, { clipPath: 'inset(0)', transform: 'none' }], { duration: 720, easing: EASE }).finished.then(() => old.forEach((o) => o.remove()), () => {})
    const [a, b, c] = $$('span', coins)
    a.animate([{ transform: 'none' }, { transform: 'translateX(100%) rotate(360deg)', offset: 0.5 }, { transform: 'rotate(720deg)' }], { duration: 760, easing: 'cubic-bezier(.45,0,.2,1)' })
    b.animate([{ transform: 'translateX(50%)' }, { transform: 'translateX(100%)', offset: 0.5 }, { transform: 'translateX(50%)' }], { duration: 760, easing: 'ease-in-out' }); c.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(122%)', offset: 0.55 }, { transform: 'translateX(100%)' }], { duration: 760, easing: 'ease-in-out' })
  })

  /* ---- entrance ---- */
  $$('h1 .w', home).forEach((w) => { w.innerHTML = [...w.textContent].map((c) => `<span class="ch${c === ' ' ? ' gap' : ''}">${c === ' ' ? '&nbsp;' : c}</span>`).join('') })
  const show = (el, keys, o = {}) => el && el.animate(keys, { duration: 800, easing: EASE, fill: 'backwards', ...o })
  /* on phones much of the hero lies below the first screen: those pieces wait until someone scrolls to them */
  const arrive = (el, keys, o = {}, late = 0) => { if (!el) return; if (el.getBoundingClientRect().top < innerHeight * 0.95) return show(el, keys, o); let came = false; el.style.opacity = 0; seen(el, (on) => { if (!on || came) return; came = true; el.style.opacity = ''; show(el, keys, { ...o, delay: late }) }, { threshold: 0.2 }) }
  let t0 = -1
  function enter() {
    document.documentElement.classList.add('in'); place(); stepped()
    if (calm.matches) { notch = 1; shape(1); grown = true; chartNow(); $('.arc', art).setAttribute('stroke-dashoffset', 0); setTurn(0); settle(); return }
    t0 = performance.now(); play()
    $$('h1 .row', home).forEach((row, r) => { $$('.ch', row).forEach((c, i) => show(c, [{ transform: 'translateY(105%) rotate(7deg)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none' }], { delay: 120 + r * 130 + i * 30, duration: 780 })) })
    show($('.hang', home), [{ transform: 'translateY(-190%) rotate(40deg)', opacity: 0 }, { transform: 'translateY(0) rotate(26deg)', opacity: 1, offset: 0.36, easing: 'ease-out' }, { transform: 'rotate(-13deg)', offset: 0.55 }, { transform: 'rotate(7deg)', offset: 0.72 }, { transform: 'rotate(-3deg)', offset: 0.87 }, { transform: 'none' }], { delay: 620, duration: 1500, easing: 'ease-in-out' })
    $$('.duo i', home).forEach((d, i) => show(d, [{ transform: 'translateX(5em) rotate(540deg)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'none' }], { delay: 760 + i * 130, duration: 1000 }))
    show($('hr', home), [{ transform: 'scaleX(0)' }, { transform: 'none' }], { delay: 500, duration: 1100 })
    ;[$('.lead', home), ...$$('.go-row .btn', home), $('.reel', home)].forEach((e, i) => arrive(e, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 700 + i * 110 }))
    show($('.capsule', card), [{ transform: 'translateY(-170%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 700, duration: 900, easing: 'cubic-bezier(.3,1.4,.5,1)' })
    $$('.tools button', card).forEach((b, i) => show(b, [{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'none' }], { delay: 1100 + i * 120, easing: 'cubic-bezier(.3,1.7,.5,1)' }))
    show(frost, [{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 1900 })
    show($('.promise p', card), [{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 2200 }); $$('.promise a', card).forEach((a, i) => show(a, [{ transform: 'scaleX(0)', transformOrigin: '0 50%', opacity: 0 }, { transform: 'none', transformOrigin: '0 50%', opacity: 1 }], { delay: 2300 + i * 110, duration: 700 }))
    pins.forEach((p, i) => { const d = 1750 + i * 260, f = p.classList.contains('flip'); show($('.dot', p), [{ transform: 'scale(0)' }, { transform: 'none' }], { delay: d, duration: 620, easing: 'cubic-bezier(.3,1.9,.5,1)' }); show($('.neck', p), [{ opacity: 0, clipPath: 'inset(0 100% 100% 0)' }, { opacity: 1, clipPath: 'inset(-20px)' }], { delay: d + 260, duration: 400 }); show($('.tag', p), [{ clipPath: f ? 'inset(0 0 0 100% round 15px)' : 'inset(0 100% 0 0 round 15px)' }, { clipPath: 'inset(0 0 0 0 round 15px)' }], { delay: d + 380, duration: 640 }) })
    arrive($('.strip', home), [{ transform: 'translateY(46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 1000 })
    rows.forEach((r, i) => arrive(r, [{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 420 + i * 120 }, i * 70))
    seen(chart, (on) => { if (on && !grown) { grown = true; show(chart, [{ transform: 'translateY(40px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], {}); setTimeout(chartNow, 260) } }, { threshold: 0.25 })
    let drawn = false; seen(ring, (on) => { if (on && !drawn) { drawn = true; setTurn(0); $('.arc', art).animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1700, delay: 200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); DOTS.forEach((d, i) => d.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 420 + i * 190, duration: 200, fill: 'backwards' })); $$('li', ring).forEach((l, i) => show(l, [{ transform: 'translateX(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 460 + i * 190 })); show($('.disc', ring), [{ transform: 'scale(.4) rotate(-90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1100 }) } }, { threshold: 0.3 })
  }

  /* pointer: the picture and the pins lean apart a little, which gives the model its depth */
  const lx = new Spring(0, 60, 14), ly = new Spring(0, 60, 14)
  card.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = card.getBoundingClientRect(); lx.to = (e.clientX - r.left) / r.width - 0.5; ly.to = (e.clientY - r.top) / r.height - 0.5 }); card.addEventListener('pointerleave', () => { lx.to = ly.to = 0 })
  seen(home, (on) => { visible = on; if (!on && !film.paused) film.pause(); else if (on && !filmOver && film.src && film.paused) film.play().catch(settle) })

  return {
    enter, place() { place(); stepped() }, card, frame, get visible() { return visible }, hour, get view() { return view },
    frame_(now, dt) {
      if (!visible) return
      if (t0 > 0) { const t = (now - t0) / 1000; notch = back(span(t, 0.35, 1.25), 1.5); shape(notch); if (t > 1.3) { t0 = -1; notch = 1; shape(1) } }
      if (tour) {                                                       // one whole day, there and back
        tour += dt / 9; const t = tour < 0.5 ? smooth(tour / 0.46) : 1 - smooth((tour - 0.56) / 0.44)
        hour.jump(clamp(t)); if (tour >= 1) { tour = 0; hour.jump(0); clockEl.textContent = '24h'; when.textContent = 'of light tried on every model. Drag the picture.'; nightBtns.forEach((b) => b.setAttribute('aria-pressed', false)); nightBtns[0].firstChild.textContent = 'Evening' } else say(hour.v)
      } else if (dragged && !hour.still) { hour.step(dt); say(hour.v) }
      const h = hour.v, show = loaded && h > 0.002 && view === 'model'; if (show) paint(h)
      sweep.style.opacity = show ? smooth(span(h, 0.001, 0.03)) : 0
      if (!lx.still || !ly.still) { lx.step(dt); ly.step(dt); pic.style.transform = `translate(${(-lx.v * 1.7).toFixed(3)}%,${(-ly.v * 1.5).toFixed(3)}%) scale(1.012)`; pins.forEach((p, i) => { p.style.setProperty('--px', `${(lx.v * (9 + i * 3)).toFixed(2)}px`); p.style.setProperty('--py', `${(ly.v * (8 + i * 2)).toFixed(2)}px`) }) }
      if (ringAt < 1e8 && grown) { ringAt += dt; if (ringAt > 3.6) { ringAt = 0; setTurn((turn + 1) % 3) } }
    },
  }
}
