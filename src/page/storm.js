/* The first join. The pictures of the first screen come loose and turn into a storm of cards you fly through.
   Every so often one lies flat in the middle and says its name. The last one grows into the houses frame.
   Plain WebGL: one bendable sheet, drawn once per card, far ones first. */
import { $, $$, clamp, mix, span, smooth, out3, calm, near } from './lib.js'

const VS = `#version 300 es
in vec2 a; uniform vec2 uView; uniform vec4 uRect; uniform float uRot, uBend, uLean; out vec2 v; out float vLit;
void main(){
  vec2 p = a * uRect.zw; float c = cos(uRot), s = sin(uRot);
  p = mat2(c, s, -s, c) * p; p += uRect.xy;
  float R = length(uView) * .5; vec2 q = p / R; float r2 = dot(q, q);
  q *= 1. + uBend * (r2 * .85 + r2 * r2 * .4);
  float curl = a.x * a.x + a.y * a.y * .6; q += normalize(uRect.xy / R + .0001) * curl * uLean;
  vLit = uBend * (a.x * .5 - a.y * .7) + uLean * curl * 1.6; v = a + .5;
  gl_Position = vec4(q * R / (uView * .5) * vec2(1., -1.), 0., 1.);
}`
const FS = `#version 300 es
precision highp float; in vec2 v; in float vLit; uniform sampler2D uMap; uniform vec2 uSize, uImg; uniform float uRad, uA, uFog; uniform vec2 uFocus; uniform vec3 uSky; out vec4 o;
void main(){
  vec2 k = uSize / uImg; float m = max(k.x, k.y); vec2 part = k / m;                 // cover, like object-fit
  vec2 t = v * part + (1. - part) * uFocus;
  vec3 c = texture(uMap, t).rgb; c = c * (1. + vLit * .22) + max(vLit, 0.) * .05;
  vec2 d = abs((v - .5) * uSize) - uSize * .5 + uRad; float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - uRad, w = max(fwidth(e), .001);
  float al = clamp(.5 - e / w, 0., 1.) * uA; c = mix(c, uSky, uFog); o = vec4(c * al, al);
}`
const TAU = Math.PI * 2, STOPS = [0.115, 0.28, 0.44, 0.6], HALF = 0.082, LAST = 0.735, GROW = 0.83
const NAMES = ['The model', 'A cabin', 'A curve', 'A way in']

/* cards that are drawn, not photographed: letters and signs */
function drawn(kind) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 480; const x = c.getContext('2d')
  const fill = (s) => { x.fillStyle = s; x.fillRect(0, 0, 384, 480) }, letter = (t) => { fill('#fbfaf9'); x.fillStyle = '#141211'; x.font = '900 330px Anybody'; x.fontStretch = 'condensed'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(t, 192, 356) }
  if (kind.length === 1) letter(kind)
  if (kind === 'house') { fill('#ff5a34'); x.fillStyle = '#141211'; x.beginPath(); x.moveTo(70, 236); x.lineTo(192, 124); x.lineTo(314, 236); x.lineTo(278, 236); x.lineTo(278, 356); x.lineTo(106, 356); x.lineTo(106, 236); x.fill(); x.fillStyle = '#ff5a34'; x.fillRect(168, 276, 48, 80) }
  if (kind === 'door') { fill('#101a5c'); x.strokeStyle = '#eaf2ff'; x.lineWidth = 13; x.lineCap = 'square'; x.beginPath(); x.moveTo(84, 340); x.lineTo(84, 124); x.stroke(); x.beginPath(); x.arc(84, 340, 216, -Math.PI / 2, 0); x.stroke(); x.beginPath(); x.moveTo(40, 340); x.lineTo(84, 340); x.moveTo(300, 340); x.lineTo(344, 340); x.stroke() }
  if (kind === 'arches') { fill('#cfe5ff'); x.fillStyle = '#141211'; for (const [q, w, h] of [[78, 96, 150], [208, 96, 190]]) { x.beginPath(); x.moveTo(q, 330); x.lineTo(q, 330 - h + w / 2); x.arc(q + w / 2, 330 - h + w / 2, w / 2, Math.PI, 0); x.lineTo(q + w, 330); x.fill() } }
  if (kind === 'stair') { fill('#ffc24a'); x.fillStyle = '#141211'; x.beginPath(); x.moveTo(66, 360); for (let i = 0; i < 5; i++) { x.lineTo(66 + i * 50, 320 - i * 44); x.lineTo(116 + i * 50, 320 - i * 44) } x.lineTo(316, 360); x.fill() }
  if (kind === 'moon') { fill('#161312'); x.fillStyle = '#f4ede6'; x.beginPath(); x.arc(192, 236, 96, 0, TAU); x.fill(); x.fillStyle = '#161312'; x.beginPath(); x.arc(232, 206, 84, 0, TAU); x.fill() }
  return c
}

export function createStorm({ hero, homes }) {
  const root = $('#storm'), canvas = $('canvas', root), haze = $('.haze', root), ghost = $('.ghost', root), plate = $('.plate', ghost), hello = $('.hello', root), cap = $('.cap', root), when = $('.today', root), home = $('#home'), none = { ok: false, frame() {}, resize() {} }
  const gl = calm.matches ? null : canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: false })
  if (!gl) { document.documentElement.classList.add('no-storm'); return none }

  const small = matchMedia('(max-width:700px)'); let prog, U, sheet, lost = false
  function setup() {
    const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h }
    prog = gl.createProgram(); gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) || 'storm')
    U = Object.fromEntries(['uView', 'uRect', 'uRot', 'uBend', 'uLean', 'uMap', 'uSize', 'uImg', 'uRad', 'uA', 'uFog', 'uFocus', 'uSky'].map((n) => [n, gl.getUniformLocation(prog, n)]))
    const N = 12, pts = []; for (let y = 0; y < N; y++) for (let x = 0; x <= N; x++) { if (!x && y) pts.push(-0.5, y / N - 0.5); pts.push(x / N - 0.5, y / N - 0.5, x / N - 0.5, (y + 1) / N - 0.5); if (x === N && y < N - 1) pts.push(0.5, (y + 1) / N - 0.5) }
    sheet = pts.length / 2; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }
  try { setup() } catch (e) { document.documentElement.classList.add('no-storm'); return none }

  /* every card: a texture and a way to fly */
  const R = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x) }
  const cards = []; let started = false
  const add = (o) => { const i = cards.length; cards.push({ i, th: i * 2.399963 + R(i) * 0.7, far: 0.74 + R(i + 40) * 0.26, u: R(i + 7), spin: (R(i + 3) - 0.5) * 1.3, tex: null, iw: 4, ih: 5, fx: 0.5, fy: 0.5, ...o }); return cards[i] }
  const model = add({ feat: 0 }), F = [model, add({ feat: 1, src: './cards/cabin.webp' }), add({ feat: 2, src: './cards/wave.webp' }), add({ feat: 3, src: './cards/arches.webp' })], last = add({ last: true })
  const flock = ['clay', 'S', 'soffit', 'house', 'cottage', 'fins', 'door', 'tall', 'T', 'redsofa', 'aerial', 'arches*', 'snow', 'R', 'ribs', 'stair', 'palm', 'tea', 'moon', 'angle', 'Y']
  flock.forEach((k, i) => add({ u: (i + 0.5) / flock.length, kind: /^[A-Z]$|\*$|^(house|door|stair|moon)$/.test(k) ? k.replace('*', '') : null, src: `./cards/${k}.webp` }))
  const loose = [['.reel figure img:last-child', 0], ['.steps li.on img', 0], ['.ring .disc img.on', 1]].map(([q, round], i) => add({ q, round, loose: true, u: 0.5 - i * 0.09 }))

  function put(c, source) {
    if (lost || !source) return
    c.tex ||= gl.createTexture(); c.iw = source.naturalWidth || source.width; c.ih = source.naturalHeight || source.height
    gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); c.source = source
  }
  const image = async (src) => { for (let t = 0; ; t++) { try { const im = new Image(); im.src = src; await im.decode(); return im } catch (e) { if (t > 2) throw e; await new Promise((r) => setTimeout(r, 700 * (t + 1))) } } }
  async function load() {
    if (started) return; started = true
    const jobs = [() => image(homes.first.src).then((im) => { put(last, im); last.fx = homes.first.fx; last.fy = homes.first.fy })]
    for (const c of cards) { if (c.kind) jobs.push(async () => { await document.fonts.load('900 330px Anybody').catch(() => {}); put(c, drawn(c.kind)) }); else if (c.src) jobs.push(() => image(c.src).then((im) => put(c, im))) }
    jobs.push(() => new Promise((ok) => setTimeout(ok, 0)))
    while (jobs.length) await Promise.allSettled(jobs.splice(0, 5).map((j) => j()))
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true }); canvas.addEventListener('webglcontextrestored', () => { lost = false; setup(); for (const c of cards) { c.tex = null; if (c.source) put(c, c.source) } resize() })

  let W = 0, H = 0, D = 1, diag = 0, span_ = 1, top0 = 0, lifted = false
  function resize() {
    const hh = home.offsetHeight; home.style.setProperty('--stick', `${Math.min(0, innerHeight - hh)}px`)
    const box = canvas.parentElement; W = box.clientWidth; H = box.clientHeight; D = Math.min(devicePixelRatio || 1, small.matches ? 2 : 1.75); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); diag = Math.hypot(W, H) / 2; lifted = false
  }
  const rel = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - W / 2, r.top + r.height / 2 - H / 2, r.width, r.height] }
  function lift() {                                                   // take the first screen's pictures as they are at this moment
    lifted = true
    const cv = $('.sweep', home), pic = hero.view === 'clay' ? $('.other', home) : +cv.style.opacity > 0.5 ? cv : $('.still', home)
    if (hero.view === 'clay' || pic === cv ? true : pic.complete && pic.naturalWidth) put(model, pic)
    model.from = rel(hero.frame); F[1].from = rel($('.duo i:last-child', home)); F[1].round = 1
    for (const c of loose) { const el = $(c.q, home); c.el = el && (el.closest('figure,.disc') || el); if (el?.complete && el.naturalWidth) { put(c, el); c.from = rel(c.el); c.th = Math.atan2(c.from[1], c.from[0]) } else c.from = null }
  }
  const hide = (on) => { hero.frame.style.visibility = on && model.tex ? 'hidden' : ''; const d = $('.duo i:last-child', home); if (d) d.style.visibility = on && F[1].tex ? 'hidden' : ''; for (const c of loose) if (c.el) c.el.style.visibility = on && c.tex && c.from ? 'hidden' : '' }

  let shown = false, said = -1, prev = -1, drift = 0, flow = 0
  const sky = [0.55, 0.55, 0.55]
  function draw(c, x, y, w, h, o = {}) {
    if (!c.tex || w < 1) return
    gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.uniform4f(U.uRect, x, y, w, h); gl.uniform1f(U.uRot, o.rot || 0); gl.uniform1f(U.uBend, o.bend || 0); gl.uniform1f(U.uLean, o.lean || 0); gl.uniform2f(U.uSize, w, h); gl.uniform2f(U.uImg, c.iw, c.ih)
    gl.uniform1f(U.uRad, Math.min(o.rad ?? w * 0.075, w / 2, h / 2)); gl.uniform1f(U.uA, o.a ?? 1); gl.uniform1f(U.uFog, o.fog || 0); gl.uniform2f(U.uFocus, c.fx, c.fy); gl.drawArrays(gl.TRIANGLE_STRIP, 0, sheet)
  }
  const mid = () => { const h = Math.min(H * 0.46, W * (small.matches ? 0.82 : 0.4)); return [0, -H * 0.03, h * 0.8, h] }
  /* where a card of the flock is at a given moment: a steady zoom out of the middle */
  function fly(c, f) {
    let k = c.u + f; k -= Math.floor(k); const s = 0.05 * Math.exp(k * 3.75), th = c.th + f * 0.55, r = diag * c.far * Math.pow(s, 0.86), h = Math.min(H * 0.5, W * 0.78) * s
    return { s, x: Math.cos(th) * r * (W > H ? 1.06 : 0.86), y: Math.sin(th) * r * (W > H ? 0.94 : 1.08), w: h * 0.8, h, rot: c.spin * (0.5 + k) + f * 0.4, a: smooth(k / 0.1) * smooth((1 - k) / 0.03), fog: (1 - smooth(k / 0.5)) * 0.62, bend: smooth(s * 1.5), lean: 0.06 * s }
  }

  return {
    ok: true, load, resize,
    frame(now, dt) {
      const r = root.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - H)), on = r.top < -0.5 && p < 1 && !lost
      if (on !== shown) { shown = on; root.classList.toggle('on', on); hero.card.classList.toggle('lifting', on); if (on && !lifted) lift(); hide(on); if (!on) { lifted = false; prev = -1; if (p < 0.5) { document.documentElement.style.removeProperty('--lift') } } }
      if (r.top < H * 1.5 && r.bottom > -H) load()
      if (!on) return
      drift += dt * 0.011; const speed = prev < 0 ? 0 : Math.abs(p - prev) / Math.max(dt, 0.001); prev = p; flow += (clamp(speed * 2.6) - flow) * 0.12
      const f = p * 2.5 + drift, q = smooth(span(p, GROW, 1)), sky0 = smooth(span(p, 0.012, 0.1)), list = []
      haze.style.opacity = sky0 * (1 - smooth(span(p, GROW, 0.95))); ghost.style.opacity = p > GROW - 0.02 ? 1 : 0
      hello.style.opacity = sky0 * (1 - smooth(span(p, 0.68, 0.76))); when.style.opacity = sky0 * (1 - smooth(span(p, 0.76, 0.82)))
      const m = mid()

      for (const c of cards) {
        if (c.feat !== undefined) {                                      // comes from far away, lies flat in the middle, leaves past your shoulder
          const t = (p - STOPS[c.feat]) / HALF, s = c.feat ? smooth(span(t, -1.25, -0.42)) : smooth(span(p, 0.004, 0.072)), out = span(t, 0.46, 1.2), o2 = out * out
          if (t > 1.22 || (t < -1.25 && !c.from)) continue
          let x, y, w, h, rot, a = 1, rad
          const from = c.from || [Math.cos(c.th) * 60, Math.sin(c.th) * 60, m[2] * 0.03, m[3] * 0.03]
          const k = c.feat === 1 ? smooth(span(p, 0.01, 0.17)) : 1       // the little cabin in the headline drifts off first
          const src = c.feat === 1 ? [mix(from[0], -W * 0.05, k), mix(from[1], H * 0.05, k), from[2] * mix(1, 0.7, k), from[3] * mix(1, 0.9, k)] : from
          x = mix(src[0], m[0], s); y = mix(src[1], m[1], s) - Math.sin(s * Math.PI) * H * 0.02; w = mix(src[2], m[2], s); h = mix(src[3], m[3], s); rot = (c.feat ? c.spin * (1 - s) * 0.9 : Math.sin(s * Math.PI) * -0.13); rad = mix(c.round ? w / 2 : 28, w * 0.075, c.round ? smooth(span(s, 0, 0.3)) : s)
          const dir = c.th + 0.6; x += Math.cos(dir) * diag * 1.6 * o2; y += Math.sin(dir) * diag * 1.5 * o2; w *= 1 + out * 1.1; h *= 1 + out * 1.1; rot += c.spin * o2 * 1.2
          list.push([Math.abs(t) < 0.5 ? 1.2 : mix(0.4, 2.2, out) * (c.feat || t > 0 ? 1 : 1.5), c, x, y, w, h, { rot, rad, a, bend: smooth(out * 1.4) + (1 - s) * 0.25 * (c.feat ? 1 : 0) + Math.sin(s * Math.PI) * 0.3, lean: flow * 0.05 * (1 - (Math.abs(t) < 0.45 ? 1 : 0)) }])
        } else if (c.last) {
          const s = smooth(span(p, LAST - 0.09, LAST)); if (s <= 0) continue
          const v = homes.box(), g = q; list.push([3, c, mix(mix(40, m[0], s), v[0], g), mix(mix(-30, m[1], s), v[1], g), mix(m[2] * mix(0.03, 1, s), v[2], g), mix(m[3] * mix(0.03, 1, s), v[3], g), { rot: (1 - s) * 0.5, rad: mix(m[2] * mix(0.03, 1, s) * 0.075, v[4], g), bend: (1 - s) * 0.3 + Math.sin(g * Math.PI) * 0.16 }])
          const e = homes.sheet(), lerp = (i, v) => mix(v, e[i], g).toFixed(1); plate.style.opacity = smooth(span(g, 0.02, 0.3))
          plate.style.clipPath = `inset(${lerp(0, H / 2 + m[1] - m[3] / 2)}px ${lerp(1, W / 2 - m[2] / 2)}px ${lerp(2, H / 2 - m[1] - m[3] / 2)}px ${lerp(3, W / 2 - m[2] / 2)}px round ${lerp(4, 18)}px)`
        } else {
          const b = fly(c, f); let a = b.a * (1 - smooth(span(p, GROW - 0.03, GROW + 0.07)))
          if (c.loose) { if (!c.from) continue; const w = smooth(span(p, 0.006, 0.13)); if (p > 0.4) continue; const k = c.from; list.push([mix(1.4, b.s, w), c, mix(k[0], b.x, w), mix(k[1], b.y, w), mix(k[2], b.w * 1.1, w), mix(k[3], b.h * (c.round ? 0.88 : 0.6), w), { rot: b.rot * w, rad: mix(c.round ? k[2] / 2 : 15, b.w * 0.08, w), bend: b.bend * w, a: 1 - smooth(span(p, 0.3, 0.4)) }]); continue }
          a *= smooth(span(p, 0.02 + (c.i % 7) * 0.008, 0.1 + (c.i % 7) * 0.008)); if (a < 0.01) continue
          list.push([b.s, c, b.x, b.y, b.w, b.h, { ...b, a, lean: b.lean + flow * 0.12 * b.s }])
        }
      }
      list.sort((a, b) => a[0] - b[0])
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.uniform2f(U.uView, W, H); gl.uniform3fv(U.uSky, sky); gl.uniform1i(U.uMap, 0)
      for (const [, c, x, y, w, h, o] of list) draw(c, x, y, w, h, o)
      let say = STOPS.findIndex((c) => Math.abs(p - c) < HALF * 0.42); if (say < 0 && p > LAST - 0.01 && p < GROW) say = 9
      if (say !== said) { said = say; cap.classList.toggle('on', say >= 0); if (say >= 0) cap.textContent = say === 9 ? homes.first.name : NAMES[say] }
      cap.style.transform = `translate(-50%,${(H / 2 + m[1] + m[3] / 2 + 14).toFixed(0)}px)`
    },
  }
}
