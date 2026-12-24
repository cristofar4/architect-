/* Gable's desk through a round lens, after the fisheye picture in the references. One canvas: the room, the ink on the sheet, his head (it turns in
   small steps) and the hand with the pencil. The sums below are the ones the render camera used, so a point on the paper lands on the right pixel and
   a finger on the glass finds its place on the paper. Leave him alone and he draws a plan. Press on the sheet and he draws your line. */
import { clamp, mix, Spring, calm } from './lib.js'

const C = [0.03, -1.24, 0.5], R = [0.99933, 0.03656, 0], U = [-0.011236, 0.30712, 0.951605], F = [-0.034792, 0.950968, -0.307325], FOV = (168 * Math.PI) / 180
const SX = 0.07, SY = -0.93, SZ = -0.27, CA = Math.cos((-4 * Math.PI) / 180), SA = Math.sin((-4 * Math.PI) / 180), W2 = 0.87, H2 = 0.54
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function see(x, y, z) { const d = [x - C[0], y - C[1], z - C[2]], l = Math.hypot(...d), r = dot(d, R), u = dot(d, U), h = Math.hypot(r, u) || 1, k = Math.acos(clamp(dot(d, F) / l, -1, 1)) / FOV; return [0.5 + (k * r) / h, 0.5 - (k * u) / h] }
const paper = (u, v, z = 0) => see(SX + u * CA - v * SA, SY + u * SA + v * CA, SZ + z)
function touch(px, py) {                                               // glass to sheet
  const x = px - 0.5, y = 0.5 - py, h = Math.hypot(x, y) || 1e-6, t = h * FOV, a = Math.sin(t) / h, c = Math.cos(t), d = [0, 1, 2].map((i) => F[i] * c + (R[i] * x + U[i] * y) * a); if (h > 0.5 || d[2] > -0.03) return null
  const k = (SZ - C[2]) / d[2], X = C[0] + k * d[0] - SX, Y = C[1] + k * d[1] - SY; return [X * CA + Y * SA, -X * SA + Y * CA]
}
const lean = (u, v) => { const n = Math.max(0, -v), x = -0.5 - 0.14 * u, y = 0.2 + 0.875 * n, z = 0.7 - 0.5 * n, l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }   // which way the pencil points: near the lens it leans away from it
const TIPS = [0, 1, 2].flatMap((j) => [0, 1, 2, 3, 4].map((i) => [-0.62 + 0.31 * i, -0.4 + 0.4 * j]))

// ---- what he draws: a plan, then a picture of himself ----
const L = (...p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o }
const A = (x, y, r, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [x + r * Math.cos(t), y + r * Math.sin(t)] })
const S = (x, y, w, k = 5) => Array.from({ length: k * 6 + 1 }, (_, i) => { const t = i / (k * 6); return [x + w * t, y + 0.011 * Math.sin(t * k * 6.283 + 1) * (0.55 + 0.45 * Math.sin(t * 9))] })
const box = (x, y, w, h) => L(x, y, x + w, y, x + w, y + h, x, y + h, x, y)
const PLAN = [
  [L(-0.6, 0.3, 0.16, 0.3, 0.16, 0.16, 0.44, 0.16, 0.44, -0.32, -0.6, -0.32, -0.6, 0.3), 2.1], [L(-0.17, 0.3, -0.17, 0.09), 1.7], [L(-0.17, -0.02, -0.17, -0.12, -0.6, -0.12), 1.7], [L(0.16, 0.16, 0.16, 0.06), 1.7], [L(0.16, -0.06, 0.16, -0.32), 1.7],
  [L(-0.17, 0.09, -0.06, 0.09), 1], [A(-0.17, 0.09, 0.11, 0, -90), 0.8], [L(0.16, -0.06, 0.05, -0.06), 1], [A(0.16, -0.06, 0.11, 180, 90), 0.8],
  [box(-0.54, 0.07, 0.2, 0.17), 1], [L(-0.54, 0.19, -0.34, 0.19), 0.8], [S(-0.52, 0.02, 0.14, 4), 0.8], [box(-0.04, 0.16, 0.13, 0.08), 1], [A(-0.01, 0.13, 0.018, 0, 360, 10), 0.8], [A(0.06, 0.13, 0.018, 0, 360, 10), 0.8], [A(-0.01, 0.27, 0.018, 0, 360, 10), 0.8], [A(0.06, 0.27, 0.018, 0, 360, 10), 0.8],
  ...[0, 1, 2, 3, 4, 5].map((i) => [L(0.2 + i * 0.036, 0.13, 0.2 + i * 0.036, 0.03), 0.9]), [L(0.19, 0.08, 0.4, 0.08), 0.8], [L(0.37, 0.1, 0.4, 0.08, 0.37, 0.06), 0.8], [box(-0.52, -0.28, 0.24, 0.1), 1], [A(-0.1, -0.22, 0.045, 0, 360), 1], [box(0.22, -0.28, 0.17, 0.12), 1], [S(0.2, -0.11, 0.18, 5), 0.8],
  [L(-0.6, -0.39, 0.44, -0.39), 0.8], [L(-0.615, -0.375, -0.585, -0.405), 0.9], [L(0.425, -0.375, 0.455, -0.405), 0.9], [L(-0.185, -0.375, -0.155, -0.405), 0.9], [S(-0.46, -0.425, 0.16, 4), 0.9], [S(0.06, -0.425, 0.16, 4), 0.9],
  [A(0.6, 0.3, 0.05, 90, 450, 18), 0.9], [L(0.6, 0.22, 0.6, 0.41), 0.9], [L(0.58, 0.38, 0.6, 0.41, 0.62, 0.38), 0.9], [S(0.52, 0.1, 0.24, 6), 0.8], [S(0.52, 0.05, 0.2, 5), 0.8], [S(0.52, 0, 0.23, 6), 0.8], [S(0.52, -0.05, 0.12, 3), 0.8],
]
const SELF = [
  [L(-0.3, -0.3, 0.3, -0.3, 0.3, 0.06, 0, 0.33, -0.3, 0.06, -0.3, -0.3), 2], [L(-0.38, 0.0, 0, 0.42, 0.38, 0.0), 2.2], [L(0.14, 0.26, 0.14, 0.4, 0.22, 0.4, 0.22, 0.17), 1.5], [A(-0.12, -0.02, 0.035, 90, 450), 2], [A(0.12, -0.02, 0.035, 90, 450), 2], [A(-0.12, 0.06, 0.05, 140, 40), 1.2], [A(0.12, 0.06, 0.05, 140, 40), 1.2],
  [[...L(-0.05, -0.29, -0.05, -0.18), ...A(0, -0.18, 0.05, 180, 0, 8), ...L(0.05, -0.29)], 1.8], [A(0.18, 0.47, 0.025, -60, 290, 12), 0.9], [A(0.25, 0.51, 0.018, -60, 290, 12), 0.8], [L(-0.7, -0.3, -0.34, -0.3), 1.1], [L(0.34, -0.3, 0.44, -0.3), 1.1], [L(-0.56, -0.3, -0.56, -0.1), 1.2], [A(-0.56, 0.0, 0.11, -90, 270, 24), 1.3], [S(-0.66, -0.36, 0.2, 5), 0.8],
]
const INK = '#2b3358'

export function createDesk(canvas) {
  const ctx = canvas.getContext('2d'), ink = document.createElement('canvas'), pen = ink.getContext('2d'), im = {}
  let S1 = 0, ready = 0, head = null, now = 0, tip = [0.1, -0.1, 0.25], aim = [0.1, -0.1, 0.25], shown = 0, cur = 7, idle = 0, blink = 2, shut = 0, glance = 3, look = null, lookT = 9, done = [], mine = [], live = null, queue = [], sheet = 0, job = null, fade = 0, colour = '#ff5a34', first = true
  const yaw = new Spring(0, 60, 12), nod = new Spring(0, 60, 12), tilt = new Spring(0, 80, 9)

  function load(big) {
    if (ready) return; ready = 1; const s = big ? 'l' : 'm', get = (n) => new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => ok(null); i.src = `./studio/${n}-${s}.webp` })
    Promise.all([get('desk'), get('head'), get('hand'), get('blink'), get('sleeve'), fetch('./studio/desk.json').then((r) => r.json())]).then(([d, h, a, b, sl, m]) => { Object.assign(im, { desk: d, head: h, hand: a, blink: b, sleeve: sl, m }); ready = d && h && a ? 2 : 0; canvas.dispatchEvent(new Event('ready')) }).catch(() => { ready = 0 })
  }
  function resize(px) { px = Math.round(px); if (px === S1 || px < 40) return; S1 = px; canvas.width = canvas.height = ink.width = ink.height = px; all() }

  // ---- ink ----
  function dab(a, b, w, c) { const p = paper(a[0], a[1]), q = paper(b[0], b[1]), e = paper(b[0] + 0.02, b[1]), k = Math.hypot(e[0] - q[0], e[1] - q[1]) / 0.02; pen.strokeStyle = c; pen.globalAlpha = 0.86; pen.lineCap = pen.lineJoin = 'round'; pen.lineWidth = Math.max(1, 0.0072 * w * k * S1); pen.beginPath(); pen.moveTo(p[0] * S1, p[1] * S1); pen.lineTo(q[0] * S1, q[1] * S1); pen.stroke(); pen.globalAlpha = 1 }
  function lay(s, upto = Infinity) { for (let i = 1; i < s.p.length && i <= upto; i++) dab(s.p[i - 1], s.p[i], s.w, s.c) }
  function all() { pen.clearRect(0, 0, S1, S1); done.forEach((s) => lay(s)); mine.forEach((s) => lay(s)) }
  const len = (p) => p.reduce((n, q, i) => (i ? n + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0)
  const fine = (p) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(d / 0.03)); for (let j = 1; j <= n; j++) o.push([mix(p[i - 1][0], p[i][0], j / n), mix(p[i - 1][1], p[i][1], j / n)]) } return o }

  // ---- his own work ----
  const lists = [PLAN, SELF]; let at = 0
  function next() {
    const l = lists[sheet % 2]; if (at >= l.length) { job = { rest: 5.5 }; happy(); return }
    const [p, w] = l[at++], q = fine(p), wob = q.map(([x, y], i) => [x + Math.sin(i * 1.7 + at) * 0.0018, y + Math.cos(i * 1.3 + at * 2) * 0.0018]); job = { s: { p: wob, w, c: INK }, i: 0, t: 0, lift: 1 }
  }
  function fresh() { sheet++; at = 0; done = []; mine = []; live = null; job = null; fade = 1 }
  function finish() { while (at < lists[sheet % 2].length) { const [p, w] = lists[sheet % 2][at++]; done.push({ p: fine(p), w, c: INK }) } all(); job = { rest: 1e9 } }
  function happy(t = 0.75) { shut = Math.max(shut, t); tilt.s += 0.8 }

  function work(dt) {                                                  // moves the pencil and leaves ink behind it
    if (live || queue.length) {
      const goal = queue[0] || live.p[live.p.length - 1]; aim = [goal[0], goal[1], 0]
      let left = 5.5 * dt
      while (queue.length && left > 0) { const g = queue[0], d = Math.hypot(g[0] - tip[0], g[1] - tip[1]), down = tip[2] < 0.012; if (!down) { tip[2] = Math.max(0, tip[2] - dt * 2.4); const k = 1 - Math.exp(-dt * 26); tip[0] += (g[0] - tip[0]) * k; tip[1] += (g[1] - tip[1]) * k; if (d > 0.02) return; continue } const st = Math.min(d, left), a = [tip[0], tip[1]]; if (d > 1e-5) { tip[0] += ((g[0] - tip[0]) * st) / d; tip[1] += ((g[1] - tip[1]) * st) / d } left -= Math.max(st, 1e-4); if (d - st < 1e-4) queue.shift(); if (!g.up) dab(a, tip, g.w || 1.9, g.c || colour) }
      idle = 0; return
    }
    if (idle < 1.8 && mine.length) { idle += dt; aim = [tip[0] + 0.02, tip[1] + 0.03, 0.1]; ease(dt, 6); return }
    if (calm.matches) return
    if (!job) next()
    if (job.rest !== undefined) { job.rest -= dt; aim = [0.55, -0.12, 0.24 + 0.02 * Math.sin(now * 2)]; ease(dt, 4); if (job.rest < 0) fresh(); return }
    const p = job.s.p
    if (job.lift) { const d = Math.hypot(p[0][0] - tip[0], p[0][1] - tip[1]), v = 1.5 * dt, k = d > 1e-4 ? Math.min(1, v / d) : 1; tip[0] += (p[0][0] - tip[0]) * k; tip[1] += (p[0][1] - tip[1]) * k; tip[2] += ((d > 0.06 ? 0.07 : 0) - tip[2]) * (1 - Math.exp(-dt * 22)); if (d < 0.004 && tip[2] < 0.008) { tip[2] = 0; job.lift = 0 } return }
    let left = 0.62 * dt; while (left > 0) { const g = p[job.i + 1]; if (!g) { done.push(job.s); job = null; return } const d = Math.hypot(g[0] - tip[0], g[1] - tip[1]), st = Math.min(d, left), a = [tip[0], tip[1]]; if (d > 1e-6) { tip[0] += ((g[0] - tip[0]) * st) / d; tip[1] += ((g[1] - tip[1]) * st) / d } dab(a, tip, job.s.w, INK); left -= Math.max(st, 1e-5); if (d - st < 1e-6) job.i++ }
  }
  const ease = (dt, k) => { const e = 1 - Math.exp(-dt * k); for (let i = 0; i < 3; i++) tip[i] += (aim[i] - tip[i]) * e }

  // ---- somebody presses on the glass ----
  const inside = (p) => p && Math.abs(p[0]) < W2 && Math.abs(p[1]) < H2, keep = (p) => [clamp(p[0], -W2, W2), clamp(p[1], -H2, H2)]
  function down(px, py) {
    const p = touch(px, py); if (!inside(p)) return false
    if (job?.s && !job.lift) done.push({ ...job.s, p: job.s.p.slice(0, job.i + 1).concat([[tip[0], tip[1]]]) }); if (job?.s) { if (at) at--; job = null }
    live = { p: [p], w: 1.9, c: colour }; mine.push(live); const a = p.slice(); a.up = 1; queue.push(a); idle = 0; return true
  }
  function move(px, py) { if (!live) return; const q = touch(px, py); if (!q) return; const p = keep(q), l = live.p[live.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 0.004) return; live.p.push(p); p.c = live.c; queue.push(p) }
  function up() { if (!live) return; if (live.p.length < 2) { const [x, y] = live.p[0], p = [x + 0.004, y]; live.p.push(p); queue.push(p) } live = null; happy(0.5) }
  const metres = () => mine.reduce((n, s) => n + len(s.p), 0) * 11

  // ---- one picture ----
  function draw() {
    const s = S1, m = im.m; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(im.desk, 0, 0, s, s)
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1 - fade; ctx.drawImage(ink, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    // the sleeve comes from behind his chin. High on the sheet the hand works under the chin too, lower down it is nearer to you than his face
    pick(); const under = cur >= 10; arm(s, 'sleeve'); if (under) arm(s, 'hand'); face(s, m); if (!under) arm(s, 'hand')
  }
  function face(s, m) {
    const bob = calm.matches ? 0 : Math.max(0, Math.sin(now * 5.1)) ** 1.6, f = clamp((yaw.v + 30) / 3, 0, 20), i = Math.floor(f), k = f - i, H = m.head, cx = (H.x + H.w / 2) * s, cy = (H.y + H.h * 0.86) * s
    ctx.translate(cx, cy + (nod.v * 0.012 + bob * 0.006) * s); ctx.rotate(tilt.v * 0.035 + (calm.matches ? 0 : Math.sin(now * 2.55) * 0.012)); ctx.scale(1, 1 - nod.v * 0.012 - bob * 0.008); ctx.translate(-cx, -cy)
    const cell = (at, box, img, a) => { const c = at % box.cols, r = Math.floor(at / box.cols), w = img.naturalWidth / box.cols, h = img.naturalHeight / box.rows; ctx.globalAlpha = a; ctx.drawImage(img, c * w, r * h, w, h, box.x * s, box.y * s, box.w * s, box.h * s); ctx.globalAlpha = 1 }
    cell(i, H, im.head, 1); if (k > 0.04 && i < 20) cell(i + 1, H, im.head, k); if (shut > 0 && im.blink) cell(Math.round(f), m.blink, im.blink, 1)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
  function pick() { let best = cur, bd = 1e9; TIPS.forEach(([u, v], n) => { const d = Math.hypot((u - tip[0]) / 0.31, (v - tip[1]) / 0.4) - (n === cur ? 0.18 : 0); if (d < bd) { bd = d; best = n } }); cur = best }
  // the arm picture nearest to the tip, turned and stretched so that both ends of the pencil are where they should be
  function arm(s, which) {
    const pic = im[which]; if (!pic) return
    const [u, v] = TIPS[cur], e0 = lean(u, v), e1 = lean(tip[0], tip[1]), q = 1.1, on = (a, b, z, w, wob = 0) => { const X = SX + a * CA - b * SA, Y = SY + a * SA + b * CA; return [see(X, Y, SZ + z), see(X + w[0] * q + wob, Y + w[1] * q, SZ + z + w[2] * q)] }
    const [a0, b0] = on(u, v, 0, e0), wr = tip[2] < 0.02 && !calm.matches ? Math.sin(now * 21) * 0.016 : 0, [a1, b1] = on(tip[0], tip[1], tip[2], e1, wr), dx0 = b0[0] - a0[0], dy0 = b0[1] - a0[1], dx1 = b1[0] - a1[0], dy1 = b1[1] - a1[1], sc = Math.hypot(dx1, dy1) / Math.hypot(dx0, dy0), an = Math.atan2(dy1, dx1) - Math.atan2(dy0, dx0), g = im.m[which], hc = g.cells[cur]
    ctx.translate(a1[0] * s, a1[1] * s); ctx.rotate(an); ctx.scale(sc, sc); ctx.translate(-a0[0] * s, -a0[1] * s); const c = cur % g.cols, r = Math.floor(cur / g.cols), w = pic.naturalWidth / g.cols, h = pic.naturalHeight / g.rows; ctx.drawImage(pic, c * w, r * h, w, h, hc[0] * s, hc[1] * s, g.w * s, g.h * s); ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  return {
    load, resize, down, move, up, fresh, finish, metres, happy,
    get ready() { return ready === 2 }, get mine() { return mine }, get touched() { return mine.length > 0 }, colour(c) { colour = c }, inside: (px, py) => inside(touch(px, py)), at: paper,
    look(px, py) { look = [px, py]; lookT = 0 },
    frame(dt, busy) {
      if (ready !== 2 || !S1) return; now += dt; lookT += dt
      if (first) { first = false; if (calm.matches) finish() }
      if (fade > 0) { fade -= dt * 1.6; if (fade <= 0) { fade = 0; all() } } else if (busy) work(dt)
      // where he looks: at you while you move, otherwise at his pencil, with a glance up now and then
      glance -= dt; if (glance < -1.4) glance = 3 + Math.random() * 4
      const t = paper(tip[0], tip[1]), g = lookT < 2.2 && look && !live ? look : glance < 0 && !live ? [0.5, 0.42] : t; yaw.to = clamp((g[0] - 0.5) * 62, -29, 29); nod.to = clamp((g[1] - 0.45) * 2.6, -1, 1); yaw.step(dt); nod.step(dt); tilt.step(dt)
      blink -= dt; if (blink < 0) { blink = 2 + Math.random() * 3.5; shut = Math.max(shut, 0.13) } if (shut > 0) shut -= dt
      draw(); shown = 1
    },
    // the same drawing seen flat, for the card the crew carries
    flat(c, own = true) {
      const x = c.getContext('2d'), w = c.width, h = c.height, k = Math.min(w / 1.62, h / 1.0), X = (u) => w / 2 + (u + 0.02) * k, Y = (v) => h / 2 - (v + 0.03) * k; x.clearRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'
      const plan = (sheet % 2 === 0 ? PLAN : SELF).map(([p, z]) => ({ p, w: z, c: INK })); for (const s of [...(own ? plan : []), ...mine]) { x.strokeStyle = s.c; x.lineWidth = Math.max(1, s.w * k * 0.0062); x.beginPath(); s.p.forEach((q, i) => (i ? x.lineTo(X(q[0]), Y(q[1])) : x.moveTo(X(q[0]), Y(q[1])))); x.stroke() }
    },
  }
}
