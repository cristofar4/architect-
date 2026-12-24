/* The studio. First Gable's desk through a round lens (desk.js). Then the page dives into his sheet of paper, which becomes the pale floor of a hall
   where his crew works, after the robot picture in the references: three desks finish one by one, the yellow one carries the result across, and the
   panel on the right fills in. On a phone a camera walks from desk to desk instead. */
import { $, $$, clamp, mix, span, smooth, back, Spring, calm, near, svg, iris, pinhole } from './lib.js'
import { createDesk } from './desk.js'

// where everything stands, in units of the wide layout (1440 x 900) and of a phone 390 wide. pad: middle of the light ring, foot: where the feet are
const WIDE = {
  red: { tab: [44, 90], pane: [212, 172, 206, 138], foot: [150, 352], h: 206, pad: [178, 350, 156] }, teal: { tab: [462, 84], pane: [592, 150, 188, 122], foot: [538, 306], h: 170, pad: [566, 304, 132] }, violet: { tab: [862, 100], pane: [962, 182, 200, 136], foot: [902, 362], h: 206, pad: [934, 360, 154] },
  board: [300, 392, 540, 262], ready: [440, 312, 366, 66], gable: { foot: [566, 742], h: 208, pad: [560, 738, 236] }, run: [[1110, 452], [1130, 560], [1010, 640], [918, 636]], runH: [150, 206], card: [116, 130],
}
const TALL = {
  red: { tab: [22, 206], pane: [170, 292, 200, 156], foot: [100, 584], h: 262, pad: [118, 580, 150] }, teal: { tab: [452, 206], pane: [452, 292, 200, 146], foot: [722, 584], h: 262, pad: [706, 580, 150], flip: 1 }, violet: { tab: [882, 206], pane: [1030, 292, 200, 150], foot: [960, 584], h: 262, pad: [978, 580, 150] },
  board: [450, 966, 350, 232], ready: [450, 892, 350, 62], gable: { foot: [540, 1392], h: 208, pad: [560, 1388, 170] }, run: [[1010, 1180], [960, 1330], [830, 1396], [748, 1392]], runH: [160, 196], card: [104, 118],
}
const STOPS = [[2.4, 195, 0], [3.0, 195, 0], [3.16, 625, 0], [3.34, 625, 0], [3.5, 1055, 0], [3.68, 1055, 0], [3.9, 625, 760], [9, 625, 760]]   // phone camera: when, where
const T = { red: 2.98, teal: 3.32, violet: 3.66, run: [3.78, 4.28], out: [4.86, 5.26] }
const KNOW = [
  [/(long|time|month|when|fast|quick|finish)/i, 'A four-bedroom house takes about 14 months, from the first line to moving in. Three bedrooms, about 12.'], [/(cost|price|much|money|budget|cheap|pay|fee)/i, 'You get one fixed price for the drawings, in writing, before anybody starts.'],
  [/(permit|permission|legal|council|approval)/i, 'Nearly every house needs a permit. We prepare the papers and hand them in for you.'], [/(land|plot|site|soil|slope)/i, 'Somebody walks the plot with you before the first line is drawn.'], [/(extend|extension|add|renovat|old|small)/i, 'Extensions too. Choose Extension on the next screen.'], [/(who|name|gable|robot|real)/i, 'I am Gable, the studio’s drawing. People answer the letters.'], [/(hi|hello|hey)\b/i, 'Hello! Ask me about time, price, permits or plots.'],
]

export function createStudio({ scrollTo }) {
  const root = $('#studio'), stick = $('.stick', root), hall = $('.hall', root), world = $('.world', root), night = $('.night', root), eye = $('.glass-eye', root), canvas = $('.desk', root), barrel = $('.barrel', root), ring = $('.turner', root), who = $('.who', root), wires = $('.lightways', root), crewBox = $('.crew', root), back_ = $('.back', root), veil = $('.veil', root), heaven = $('.heaven', root), long = $('.long', root), drawBtn = $('.draw', root), graph = $('.graph', root), ask = $('.ask', root), reply = $('.reply', root), board = $('.board', root), ready = $('.ready', root), sheet = $('canvas', board)
  const small = matchMedia('(max-width:1023px),(orientation:portrait)'), low = matchMedia('(max-height:500px) and (orientation:landscape)'), fine = matchMedia('(pointer:fine)')
  const desk = createDesk(canvas); let VW = 1, VH = 1, q = 1, D = 1, cx = 0, cy = 0, lx = 0, ly = 0, P = WIDE, tall = false, on = false, loaded = false, flat = false, drawing = false, now = 0, meta = null, done = -1, seenFlat = -1, camX = 0, camY = 0, lower = 0, cardGone = false
  const crew = {}, px = new Spring(0, 40, 12), py = new Spring(0, 40, 12)

  // ---- the crew: one sheet of 16 small pictures each ----
  for (const k of ['red', 'teal', 'violet', 'gable', 'yellow']) { const e = document.createElement('div'); e.className = `bot ${k}`; e.innerHTML = '<i class="me"></i>'; crewBox.append(e); crew[k] = { e, me: e.firstChild, f: Math.floor(Math.random() * 16), t: 0, in: false } }
  const card = document.createElement('div'); card.className = 'parcel'; card.innerHTML = '<canvas width="240" height="170"></canvas><b>House package</b>'; crewBox.insertBefore(card, crew.yellow.e)
  function load() {
    if (loaded) return; loaded = true; const big = !small.matches && !navigator.connection?.saveData, s = big ? 'l' : 'm'; desk.load(big)
    $$('img[data-src]', root).forEach((i) => { i.src = i.dataset.src.replace('sky-*', innerWidth > innerHeight ? 'sky-l' : 'sky-m').replace('*', small.matches ? 'm' : 'l') })
    $$('.mats button', root).forEach((b) => { b.style.backgroundImage = `url(./studio/${b.dataset.p}.webp)` })
    fetch('./studio/crew.json').then((r) => r.json()).then((m) => { meta = m; for (const k in crew) crew[k].me.style.backgroundImage = `url(./studio/${k}-${s}.webp)`; lay() })
  }
  near(root, load, '220% 0px'); canvas.addEventListener('ready', () => root.classList.add('ready-desk'))

  // ---- ring of the lens ----
  { const g = $('.ticks', root); for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r0 = i % 6 ? 562 : 553; svg('path', { d: `M${(r0 * Math.sin(a)).toFixed(1)} ${(-r0 * Math.cos(a)).toFixed(1)}L${(572 * Math.sin(a)).toFixed(1)} ${(-572 * Math.cos(a)).toFixed(1)}` }, g) } }

  // ---- drawing on his sheet ----
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
  function arm(v) { drawing = v; root.classList.toggle('drawing', v); drawBtn.setAttribute('aria-pressed', v); $('span', drawBtn).textContent = v ? 'Done' : 'Draw with him' }
  drawBtn.addEventListener('click', () => arm(!drawing))
  canvas.addEventListener('pointerdown', (e) => { if (e.button || (e.pointerType !== 'mouse' && !drawing)) return; if (desk.down(...local(e))) { canvas.setPointerCapture(e.pointerId); e.preventDefault(); root.classList.add('pressed') } })
  canvas.addEventListener('pointermove', (e) => { const p = local(e); if (canvas.hasPointerCapture(e.pointerId)) (e.getCoalescedEvents?.() || [e]).forEach((c) => desk.move(...local(c))); else canvas.style.cursor = desk.inside(...p) ? 'crosshair' : '' })
  const lift = () => { desk.up(); root.classList.remove('pressed'); if (desk.touched) { long.textContent = `You drew ${desk.metres().toFixed(1)} m of wall.`; root.classList.add('has-line') } }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift)
  $$('.inks button', root).forEach((b, i, all) => b.addEventListener('click', () => { all.forEach((o) => o.setAttribute('aria-pressed', o === b)); desk.colour(b.style.getPropertyValue('--c')); if (!fine.matches && !drawing) arm(true) }))
  $('.new', root).addEventListener('click', () => { desk.fresh(); long.textContent = ''; root.classList.remove('has-line') })
  stick.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = canvas.getBoundingClientRect(); desk.look((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); px.to = e.clientX / VW - 0.5; py.to = e.clientY / VH - 0.5 })

  // ---- picks, questions ----
  const pickOne = (box, li) => $$('button', box).forEach((b, i, all) => b.addEventListener('click', () => { all.forEach((o) => o.setAttribute('aria-pressed', o === b)); $(li, graph).textContent = b.dataset.m; $(li, graph).animate([{ transform: 'translateX(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' }) }))
  pickOne($('.mats', root), '.mat'); pickOne($('.two', root), '.kit')
  $('.gh', graph).addEventListener('click', (e) => { const o = graph.classList.toggle('shut'); e.currentTarget.setAttribute('aria-expanded', !o) })
  $('button', ready).addEventListener('click', () => { if (tall) scrollTo(root, { extra: 4.5 * innerHeight }); else { graph.classList.remove('shut'); $('.sum', graph).animate([{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.5,.5,1)' }) } })
  $('a', graph).addEventListener('click', (e) => { e.preventDefault(); scrollTo($('#visit') || root) })
  let hush = 0; ask.addEventListener('submit', (e) => { e.preventDefault(); const i = $('input', ask), t = i.value.trim(); if (!t) { i.focus(); return } const a = KNOW.find(([r]) => r.test(t)); reply.textContent = a ? a[1] : 'I only know about time, price, permits and plots. Write to the studio and a person answers.'; ask.classList.add('said'); i.value = ''; clearTimeout(hush); hush = setTimeout(() => ask.classList.remove('said'), 9000) })

  // ---- places ----
  function put(e, x, y, w, h) { e.style.left = `${x * q}px`; e.style.top = `${y * q}px`; if (w) e.style.width = `${w * q}px`; if (h) e.style.height = `${h * q}px` }
  function stand(k, x, y, h) { const b = crew[k], m = meta?.[k]; if (!m) return; const H = h * q / 0.86, W = H * (m.w / m.h), f = P[k]?.flip; b.w = W; b.e.style.transform = `translate(${(x * q).toFixed(1)}px,${(y * q).toFixed(1)}px)`; b.me.style.cssText += `;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;left:${(-(f ? 1 - m.fx : m.fx) * W).toFixed(1)}px;top:${(-m.fy * H).toFixed(1)}px;${f ? 'transform:scaleX(-1)' : ''}` }
  function lay() {
    for (const k of ['red', 'teal', 'violet']) { const s = P[k], j = $(`.job.${k}`, root); put($('.tab', j), s.tab[0], tall ? s.tab[1] : Math.max(s.tab[1], (84 - Math.max(0, (VH - 900 * q) / 2)) / q)); $('.tab', j).style.setProperty('--pole', `${(s.pad[1] - s.tab[1] - 20) * q}px`); put($('.pane', j), ...s.pane); j.classList.toggle('flip', !!s.flip); stand(k, ...s.foot, s.h) }
    put(board, ...P.board); put(ready, ...P.ready); stand('gable', ...P.gable.foot, P.gable.h); card.style.width = `${P.card[0] * q}px`; card.style.height = `${P.card[1] * q}px`
    // rings under the feet, light running between them
    wires.replaceChildren(); const s = (tag, a, p = wires) => svg(tag, a, p), W = tall ? 1300 : 1440, H = tall ? 1560 : 900; wires.setAttribute('viewBox', `0 0 ${W} ${H}`); wires.style.width = `${W * q}px`; wires.style.height = `${H * q}px`
    s('g', { class: 'far' }).innerHTML = tall ? '<path d="M-60 700H240Q330 700 340 640T440 560H980Q1080 560 1090 660T1200 780H1360"/><path d="M-60 900H300Q400 900 410 1000V1300Q420 1440 540 1440H900Q1040 1440 1050 1300T1180 1160H1360"/>' : '<path d="M-20 440H92Q150 440 168 496L196 590Q214 650 280 650H300"/><path d="M-20 300H28Q60 300 74 270T130 240H236"/><path d="M352 352H420Q452 352 452 326T486 300H436"/><path d="M698 306H800Q836 306 838 344T874 372"/><path d="M1090 360H1200Q1250 360 1262 420L1300 640Q1312 700 1380 700H1460"/><path d="M-20 840H200Q262 840 286 800T360 760H760Q850 760 876 800T960 846H1460"/>'
    const line = (a, b, c) => { const [x0, y0] = a, [x1, y1] = b; const d = `M${x0} ${y0}C${x0} ${mix(y0, y1, 0.62)} ${mix(x0, x1, 0.25)} ${y1} ${x1} ${y1}`; s('path', { d, class: `go ${c}`, pathLength: 100 }); s('path', { d, class: `beam ${c}`, pathLength: 100 }) }
    const g = P.gable.pad; line([P.red.pad[0], P.red.pad[1] + 36], [g[0] - g[2] * 0.86, g[1] - 14], 'red'); line([P.teal.pad[0], P.teal.pad[1] + 30], [g[0] - g[2] * 0.3, g[1] - 52], 'teal'); line([P.violet.pad[0], P.violet.pad[1] + 36], [g[0] + g[2] * 0.9, g[1] - 12], 'violet')
    for (const k of ['red', 'teal', 'violet', 'gable']) { const [x, y, r] = P[k].pad, c = s('g', { class: `pad ${k}`, transform: `translate(${x} ${y})` }); [1, 0.86, 0.66].forEach((f, i) => s('ellipse', { rx: r * f, ry: r * f * 0.27, class: `e${i}` }, c)) }
    if (!tall) { s('path', { d: 'M812 340C960 344 1040 372 1086 420', class: 'gold', pathLength: 100 }); s('path', { d: 'M900 748C866 764 838 770 812 762', class: 'gold arrow', pathLength: 100 }); s('path', { d: 'm826 750-16 12 17 10', class: 'gold tip' }) }
  }
  function resize() {
    VW = stick.clientWidth; VH = stick.clientHeight; flat = low.matches; tall = small.matches || flat; P = tall ? TALL : WIDE; const u = Math.min(VW / 1440, VH / 900); q = flat ? VH / 474 : tall ? Math.min(VW / 390, VH / 760) : u; world.style.setProperty('--q', `${q}px`); world.style.marginLeft = tall ? 0 : `${(VW - 1440 * u) / 2}px`; world.style.marginTop = tall ? 0 : `${(VH - 900 * u) / 2}px`
    if (flat) { D = VH * 0.98; cx = VW - D / 2 - 56; cy = VH / 2 + 12 } else if (tall) { D = Math.min(VW - 34, VH * 0.52, VH - 400); cx = VW / 2; cy = Math.max(212, Math.min(VH * 0.25, D * 0.1 + 172)) + D / 2 } else { D = 742 * u; cx = VW / 2 + 212 * u; cy = VH / 2 + 34 * u }
    lx = tall && !flat ? VW / 2 : VW / 2 - 206 * u; ly = tall && !flat ? VH * 0.37 : VH * 0.49; night.style.setProperty('--d', `${D}px`); night.style.setProperty('--cx', `${cx}px`); night.style.setProperty('--cy', `${cy}px`); night.style.setProperty('--below', `${(cy + D * (tall && !flat ? 0.6 : 0.5) + (tall && !flat ? 12 : 34)).toFixed(1)}px`); desk.resize(Math.min(D * Math.min(devicePixelRatio || 1, 2), tall ? 900 : 1300)); lay(); seenFlat = -1; lower = tall && !flat ? Math.max(0, 1408 - (VH - 12 - graph.offsetHeight) / q - 760) : 0; root.classList.toggle('tight', tall && !flat && (132 - lower) * q < 70)          // on short phones the camera goes a little lower: the feet stay above the summary
  }
  const pop = (k, v) => { const b = crew[k]; if (b.in !== v) { b.in = v; b.e.classList.toggle('in', v) } }

  function people(dt, y) {
    now += dt; const step = calm.matches ? 0 : dt * 10.5
    for (const k of ['red', 'teal', 'violet', 'gable']) { const b = crew[k]; b.f = (b.f + step) % 16; const i = Math.floor(b.f); if (i !== b.i) { b.i = i; b.me.style.backgroundPosition = `${((i % 4) / 3) * 100}% ${((i >> 2) / 3) * 100}%` } }
    // the yellow one walks by the scroll: his feet move as far as he does
    const c = span(y, ...T.run), r = P.run, a = 1 - c, x = a ** 3 * r[0][0] + 3 * a * a * c * r[1][0] + 3 * a * c * c * r[2][0] + c ** 3 * r[3][0], yy = a ** 3 * r[0][1] + 3 * a * a * c * r[1][1] + 3 * a * c * c * r[2][1] + c ** 3 * r[3][1], h = mix(...P.runH, c), b = crew.yellow, i = c >= 1 ? 0 : Math.floor((c * 64 + 2) % 16)
    stand('yellow', x, yy, h); if (i !== b.i) { b.i = i; b.me.style.backgroundPosition = `${((i % 4) / 3) * 100}% ${((i >> 2) / 3) * 100}%` }
    const hop = Math.abs(Math.sin((c * 64 + 2) / 16 * Math.PI * 2)) * 5 * (c < 1 ? 1 : 0), k = h / P.runH[1]; if (!cardGone) card.style.transform = `translate(${((x - 118 * k) * q).toFixed(1)}px,${((yy - 122 * k - hop) * q).toFixed(1)}px) rotate(${(-9 + Math.sin(c * 40) * 2).toFixed(1)}deg) scale(${k.toFixed(3)})`
  }

  return {
    resize, desk,
    frame(t, dt) {
      const r = root.getBoundingClientRect(), vis = r.top <= 0.5 && r.bottom > 0; if (vis !== on) { on = vis; root.classList.toggle('on', on); if (!on) arm(false) } if (!on) return
      const y = -r.top / VH, open = span(y, 0, 0.6), dive = span(y, 1.92, 2.48), inHall = y > 2.3
      root.classList.toggle('now-dark', y < 2.2); root.classList.toggle('in-hall', inHall); root.classList.toggle('titled', y > 2.33); px.step(dt); py.step(dt)
      if (y < 2.5) {
        night.style.visibility = 'visible'; const e = calm.matches ? smooth(open) : back(open, 1.1), R = Math.max(pinhole(VW, VH), (D / 2) * e), wide = R / (D / 2), X = mix(iris.r ? iris.x : lx, cx, smooth(open)), Y = mix(iris.r ? iris.y : ly, cy, smooth(open)), z = 1 + 9 * dive ** 2.6, at = desk.at(-0.1, -0.12), ox = (at[0] - 0.5) * D, oy = (at[1] - 0.5) * D, tx = mix(0, VW / 2 - cx - ox, smooth(span(dive, 0, 0.8))), ty = mix(0, VH / 2 - cy - oy, smooth(span(dive, 0, 0.8)))
        const mx = calm.matches ? 0 : px.v * 10, my = calm.matches ? 0 : py.v * 10
        eye.style.transform = `translate(${(X + mx + tx).toFixed(1)}px,${(Y + my + ty).toFixed(1)}px) translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) scale(${z.toFixed(4)}) translate(${(-ox).toFixed(1)}px,${(-oy).toFixed(1)}px) scale(${Math.max(1, wide).toFixed(4)})`; eye.style.clipPath = wide < 1 ? `circle(${R.toFixed(1)}px)` : 'circle(50%)'; eye.style.filter = open < 1 && !tall ? `blur(${((1 - open) * 9).toFixed(1)}px)` : ''
        barrel.style.transform = `translate(${(X + mx * 0.6 + tx).toFixed(1)}px,${(Y + my * 0.6 + ty).toFixed(1)}px) translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) scale(${z.toFixed(4)}) translate(${(-ox).toFixed(1)}px,${(-oy).toFixed(1)}px) scale(${wide.toFixed(4)})`; barrel.style.opacity = span(y, 0.01, 0.09).toFixed(3); ring.setAttribute('transform', `rotate(${((1 - open) * -120 + y * 34 + px.v * 20).toFixed(2)})`)
        root.classList.toggle('met', y > 0.5 && y < 1.98); night.style.opacity = 1 - span(dive, 0.72, 1); desk.frame(dt, y > 0.5 && y < 2)
      } else if (night.style.visibility !== 'hidden') { night.style.visibility = 'hidden'; if (drawing) arm(false) }
      if (!inHall) return
      veil.style.opacity = 1 - span(y, 2.42, 2.72); if (seenFlat !== desk.metres()) { seenFlat = desk.metres(); desk.flat(sheet); desk.flat($('canvas', card)); $('figcaption', board).textContent = desk.touched ? 'Your line on Gable’s sheet' : 'Gable’s sheet' }
      // where the camera is
      let vx = 0, vy = 0; if (tall) { let i = 0; while (i < STOPS.length - 2 && STOPS[i + 1][0] < y) i++; const a = STOPS[i], b = STOPS[i + 1], k = smooth(span(y, a[0], b[0])); vx = mix(a[1], b[1], k) - 195; vy = mix(a[2], b[2], k) + lower * smooth(span(y, T.run[0], T.run[1])); if (flat) { vx += 195 - VW / q / 2 + 130 * smooth(span(y, T.run[0], T.run[1])); vy = mix(176, 950, vy / 760) } camX = vx * q; camY = vy * q } else { camX = px.v * 18; camY = py.v * 10 }
      const out = smooth(span(y, ...T.out)), fall = out * VH * 0.9; world.style.transform = `translate(${(-camX + (tall && !flat ? (VW - 390 * q) / 2 : 0)).toFixed(1)}px,${(-camY + fall).toFixed(1)}px)`; back_.style.transform = `translate(${(-camX * (tall ? 0.10 : 0.5)).toFixed(1)}px,${(-camY * (tall ? 0.10 : 0.5) + fall * 0.6).toFixed(1)}px)`; heaven.style.transform = `translateY(${((out - 1) * 160).toFixed(2)}%)`; root.classList.toggle('leaving', y > T.out[0] - 0.06)
      const n = y < 2.62 ? 0 : y < T.red ? 1 : y < T.teal ? 2 : y < T.violet ? 3 : y < T.run[0] ? 4 : y < T.run[1] ? 5 : 6
      if (n !== done) { done = n; for (let i = 1; i <= 6; i++) root.classList.toggle(`n${i}`, n >= i); pop('gable', n >= 1); pop('red', n >= 1); pop('teal', n >= (tall ? 2 : 1)); pop('violet', n >= (tall ? 3 : 1)); pop('yellow', n >= 5); cardGone = n >= 6; card.classList.toggle('gone', cardGone); if (cardGone) { const g = graph.getBoundingClientRect(), w = world.getBoundingClientRect(); card.style.transform = tall ? `translate(${((625 + 20) * q).toFixed(0)}px,${(1500 * q).toFixed(0)}px) scale(.3)` : `translate(${(g.left - w.left + g.width * 0.3).toFixed(0)}px,${(g.top - w.top + g.height * 0.6).toFixed(0)}px) scale(.3) rotate(8deg)` } }
      people(dt, y)
    },
  }
}
