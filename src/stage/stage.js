/* The stage: one canvas, one house, one sun. Everything visible is driven by the plain numbers in `S`. */
import * as THREE from 'three'
import { sky } from './sky.js'
import { loadModel, loadLight } from './model.js'
import * as sh from './shaders.js'

const D2R = Math.PI / 180
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export const S = {
  hour: 6.2, decl: 6,
  // camera: what to look at, how much of the world has to fit, and which rectangle of the screen it has to fit in
  tx: 0.6, ty: 2.6, tz: 0.6, sw: 34, sh: 26, az: 142, el: 29, fov: 21.5, rx: 0, ry: 0, rw: 1, rh: 1,
  l1: 0, l2: 0, l3: 0, dim: 0,
  open: 0, build: 0, draw: 0, line: 0, grow: 0, blow: 0, wind: 1, clay: 0, glow: 1, letters: 0, floor: 1, grid: 0.5, haze: 1,
  lensX: 0, lensY: 0, lensR: 0, lens: 0,
  // the window the stage is seen through, in css pixels
  wx: 0, wy: 0, ww: 100, wh: 100, r0: 0, r1: 0, r2: 0, r3: 0, notchR: 22, fish: 0, rim: 1, fade: 1, tilt: 0, focus: 0.5,
  notches: Array(8).fill(null), bg: [0.86, 0.85, 0.9], house: 1, expo: 1.0,
  // a painted backdrop in place of the computed sky: how much of it, its colours, and a glow along the foot
  skin: 0, top: [1, 1, 1], low: [1, 1, 1], foot: [1, 1, 1, 0], ink: null,
  // a warning colour on one box of the house: centre, half size, strength
  mark: [0, 0, 0], markSize: [1, 1, 1], markOn: 0, markCol: [1, 0.09, 0.06],
  mono: 0, shade: null, lamps: 0,        // take the colour out of the light, colour of the shadow on the table, lamps on by day
}
export const lift = (part) => ({ first: S.l1, second: S.l2, roof: S.l3 })[part] || 0

export function createStage(canvas, { tier = 'high' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false })
  renderer.autoClear = false
  renderer.info.autoReset = false
  const low = tier === 'low', mid = tier === 'mid'
  const SHADOW = tier === 'high' ? 2048 : 1024
  const defines = { TAPS: low ? 5 : mid ? 8 : 12 }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(21.5, 1, 1, 900), sunCam = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 260)
  camera.matrixAutoUpdate = true
  scene.matrixWorldAutoUpdate = true
  let W = 1, H = 1, px = 1, ready = false, time = 0

  // --- shared light -------------------------------------------------------------------------------------------------
  const v3 = () => ({ value: new THREE.Vector3() })
  const U = {
    uSunDir: v3(), uSun: v3(), uAmb: v3(), uTop: v3(), uLow: v3(), uLamp: { value: 0 }, uExpo: { value: 1 }, uTime: { value: 0 }, uNight: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
    uShadow: { value: null }, uSunVP: { value: new THREE.Matrix4() }, uShadowPx: { value: 1.6 / SHADOW }, uBias: { value: 0.0002 }, uLens: { value: new THREE.Vector4() }, uClay: { value: 0 },
    uFoot: { value: new THREE.Vector4(1, 1, 1, 0) }, uMark: { value: new THREE.Vector4() }, uMarkSize: v3(), uMarkCol: v3(), uMono: { value: 0 }, uShade: { value: new THREE.Vector4() },
  }
  const mat = (vs, fs, uniforms, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; precision highp int; uniform mat4 modelMatrix, viewMatrix, projectionMatrix;\n' + vs, fragmentShader: 'precision highp float; precision highp int; precision highp sampler2DShadow; uniform vec3 cameraPosition;\n' + fs, uniforms: { ...U, ...uniforms }, defines: { ...defines, ...(o.defines || {}) }, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'defines')) })

  const depthTex = new THREE.DepthTexture(SHADOW, SHADOW, THREE.UnsignedIntType)
  depthTex.compareFunction = THREE.LessEqualCompare
  depthTex.minFilter = depthTex.magFilter = THREE.LinearFilter
  const shadowRT = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { depthTexture: depthTex, depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false })
  U.uShadow.value = depthTex

  // --- targets ------------------------------------------------------------------------------------------------------
  const rtOpts = { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }
  const main = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, samples: low ? 2 : 4, depthBuffer: true })
  const blurA = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, depthBuffer: false }), blurB = blurA.clone()

  const tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const flat = { depthTest: false, depthWrite: false }
  const quad = (m) => { const q = new THREE.Mesh(tri, m); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); s.matrixWorldAutoUpdate = false; return s }
  const uHaze = { value: new THREE.Vector4() }, uStars = { value: 0 }
  const back = new THREE.Mesh(tri, mat(sh.quadVS, sh.backFS, { uHaze, uStars }, flat))
  back.frustumCulled = false
  back.renderOrder = -10
  scene.add(back)
  const uBlur = { uT: { value: null }, uDir: { value: new THREE.Vector2() } }
  const blurPass = quad(mat(sh.quadVS, sh.blurFS, uBlur, flat))
  const F = {
    uT: { value: main.texture }, uB: { value: blurB.texture }, uWin: { value: new THREE.Vector4() }, uRad: { value: new THREE.Vector4() }, uNotch: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uDim: { value: 0 },
    uBg: v3(), uFish: { value: 0 }, uTilt: { value: 0 }, uFocus: { value: 0.5 }, uNotchR: { value: 20 }, uOut: { value: 1 }, uRim: { value: 1 }, uFade: { value: 1 },
  }
  const finalPass = quad(mat(sh.quadVS, sh.finalFS, F, flat))
  const dummy = new THREE.Camera()

  // --- table --------------------------------------------------------------------------------------------------------
  const plane = new THREE.BufferGeometry()
  plane.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-160, -2.24, 160, 160, -2.24, 160, 160, -2.24, -160, -160, -2.24, -160]), 3))
  plane.setIndex([0, 1, 2, 0, 2, 3])
  const uTable = { uGrid: { value: 0.5 }, uGlow: { value: 1 }, uHalo: { value: 1 }, uCol: { value: new THREE.Vector4(0.29, 0.23, 0.6, 0.35) } }
  const table = new THREE.Mesh(plane, mat(sh.floorVS, sh.floorFS, uTable, { transparent: true, depthWrite: false }))
  table.frustumCulled = false
  table.renderOrder = -5
  scene.add(table)

  const house = new THREE.Group()
  scene.add(house)
  const parts = {}, casters = []
  let leaves = null, model = null
  const lineCol = { value: new THREE.Vector4(0.29, 0.22, 0.62, 0) }, uLensA = { value: 0.75 }

  async function load(base, { size = '', onProgress } = {}) {
    let done = 0
    const names = ['site', 'ground', 'first', 'second', 'roof'], total = 1 + names.length * 3 - 2
    const tick = (v) => { done++; onProgress?.(done / total); return v }
    const [m, ...maps] = await Promise.all([loadModel(`${base}house.json`).then(tick), ...names.map(async (n) => {
      const day = loadLight(`${base}${n}-day${size}.webp`).then(tick)
      const open = n === 'roof' ? day : loadLight(`${base}${n}-open.webp`).then(tick)
      const lamp = n === 'roof' ? null : loadLight(`${base}${n}-lamp.webp`).then(tick)
      return [n, await day, await open, await lamp]
    })])
    model = m
    const light = Object.fromEntries(maps.map(([n, a, b, c]) => [n, { a, b, c }]))
    const blank = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat)
    blank.needsUpdate = true
    const uPal = { value: m.palette }
    for (const [name, p] of Object.entries(m.parts)) {
      const g = new THREE.Group(), l = light[name] || {}
      const uniforms = { uLo: { value: p.lo }, uHi: { value: p.hi }, uPal, uDay: { value: l.a || blank }, uOpenT: { value: l.b || blank }, uLampT: { value: l.c || blank }, uOpen: { value: 0 }, uBuild: { value: 0 }, uGlow: { value: 1 } }
      const solid = new THREE.Mesh(p.solid, mat(sh.houseVS, sh.houseFS, uniforms, { side: THREE.DoubleSide, defines: { PALN: m.palette.length } }))
      const depth = new THREE.Mesh(p.solid, mat(sh.depthVS, sh.depthFS, uniforms, { side: THREE.DoubleSide, colorWrite: false }))
      solid.frustumCulled = depth.frustumCulled = false
      g.add(solid)
      casters.push([g, depth])
      const e = { group: g, u: uniforms, solid }
      if (p.lines) {
        const u = { uLo: uniforms.uLo, uHi: uniforms.uHi, uDraw: { value: 0 }, uWide: { value: 1.3 }, uCol: { value: lineCol.value.clone() }, uLensA }
        const q = new THREE.Mesh(p.lines, mat(sh.lineVS, sh.lineFS, u, { transparent: true, depthWrite: false, side: THREE.DoubleSide }))
        q.frustumCulled = false; q.renderOrder = 5; g.add(q); e.lines = q; e.lu = u
      }
      if (p.glass) {
        const q = new THREE.Mesh(p.glass, mat(sh.glassVS, sh.glassFS, uniforms, { transparent: true, depthWrite: false, side: THREE.DoubleSide }))
        q.frustumCulled = false; q.renderOrder = 8; g.add(q); e.glass = q
      }
      house.add(g); parts[name] = e
    }
    const LEAF = ['#FF5B38', '#FF7746', '#F2452F', '#FF9A5C', '#FFB48A', '#E93A34'].map((c) => { const k = new THREE.Color(c); return new THREE.Vector3(k.r, k.g, k.b) })
    const lu = { uLo: { value: m.leaves.lo }, uHi: { value: m.leaves.hi }, uGrow: { value: 0 }, uWind: { value: 1 }, uBlow: { value: 0 }, uLeaf: { value: LEAF } }
    const lm = new THREE.Mesh(m.leaves.geo, mat(sh.leafVS, sh.leafFS, lu, { side: THREE.DoubleSide }))
    const ld = new THREE.Mesh(m.leaves.geo, mat(sh.leafVS, sh.leafDepthFS, lu, { side: THREE.DoubleSide, colorWrite: false }))
    lm.frustumCulled = ld.frustumCulled = false
    house.add(lm)
    leaves = { mesh: lm, u: lu, depth: ld }
    casters.push([house, ld])
    ready = true
    shadowDirty = true
    canvas.addEventListener('webglcontextrestored', () => relight(base, size).catch(() => {}))
    return m
  }

  /* a phone may take the graphics memory back while the page is in the background: fetch the light again and redraw the shadows */
  async function relight(base, size) {
    shadowDirty = true
    await Promise.all(Object.entries(parts).map(async ([n, e]) => {
      const day = loadLight(`${base}${n}-day${size}.webp`)
      e.u.uDay.value = await day
      if (n === 'roof') { e.u.uOpenT.value = e.u.uDay.value; return }
      ;[e.u.uOpenT.value, e.u.uLampT.value] = await Promise.all([loadLight(`${base}${n}-open.webp`), loadLight(`${base}${n}-lamp.webp`)])
    }))
  }

  // --- shadow pass --------------------------------------------------------------------------------------------------
  const shadowScene = new THREE.Scene()
  let shadowDirty = true, lastSun = new THREE.Vector3(), lastKey = ''
  function shadows(frame) {
    const key = `${S.l1.toFixed(2)}|${S.l2.toFixed(2)}|${S.l3.toFixed(2)}|${S.build.toFixed(3)}|${S.grow.toFixed(3)}|${S.blow.toFixed(3)}`
    const moved = lastSun.distanceToSquared(U.uSunDir.value) > 1e-7 || key !== lastKey
    if (!moved && !shadowDirty && frame % (low ? 6 : 3)) return
    lastSun.copy(U.uSunDir.value); lastKey = key; shadowDirty = false
    const wide = S.letters > 0.01 ? 34 : 0, R = Math.max(17.6 + S.l3 * 0.56, wide), c = new THREE.Vector3(0.7, 3.4 + S.l3 * 0.5, 0.9)
    sunCam.left = sunCam.bottom = -R; sunCam.right = sunCam.top = R; sunCam.near = 1; sunCam.far = 60 + R * 2; sunCam.updateProjectionMatrix()
    sunCam.position.copy(c).addScaledVector(U.uSunDir.value, 30 + R); sunCam.up.set(0, 1, 0); sunCam.lookAt(c); sunCam.updateMatrixWorld(true)
    U.uSunVP.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse)
    U.uBias.value = 0.03 / (sunCam.far - sunCam.near)
    for (const [g, d, on] of casters) { d.visible = on ? on() : true; d.matrixAutoUpdate = false; d.matrixWorld.copy(g.matrixWorld); d.matrixWorldAutoUpdate = false; if (d.parent !== shadowScene) shadowScene.add(d) }
    shadowScene.matrixWorldAutoUpdate = false
    renderer.setRenderTarget(shadowRT)
    renderer.setClearColor(0xffffff, 1)
    renderer.clear(true, true, false)
    renderer.render(shadowScene, sunCam)
  }

  // --- per frame ----------------------------------------------------------------------------------------------------
  let frame = 0, light = sky(S.hour, S.decl)
  function resize(w, h, dpr) {
    W = w; H = h; px = dpr
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false)
    const pw = Math.floor(w * dpr), ph = Math.floor(h * dpr)
    main.setSize(pw, ph); blurA.setSize(Math.max(2, pw >> 2), Math.max(2, ph >> 2)); blurB.setSize(Math.max(2, pw >> 2), Math.max(2, ph >> 2))
    U.uRes.value.set(pw, ph)
  }
  function aim() {
    const rw = Math.max(40, S.rw * W), rh = Math.max(40, S.rh * H)
    const unit = Math.max(S.sw / rw, S.sh / rh), dist = (unit * H) / (2 * Math.tan((S.fov * D2R) / 2))
    const a = S.az * D2R, e = S.el * D2R
    camera.fov = S.fov; camera.aspect = W / H; camera.near = Math.max(0.3, dist * 0.12); camera.far = dist + 420
    camera.updateProjectionMatrix()
    const cx = (S.rx + S.rw / 2) * 2 - 1, cy = 1 - (S.ry + S.rh / 2) * 2
    camera.projectionMatrix.elements[8] = -cx; camera.projectionMatrix.elements[9] = -cy
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(S.tx + Math.sin(a) * Math.cos(e) * dist, S.ty + Math.sin(e) * dist, S.tz - Math.cos(a) * Math.cos(e) * dist)
    camera.up.set(0, 1, 0); camera.lookAt(S.tx, S.ty, S.tz); camera.updateMatrixWorld(true)
  }
  const tmp = new THREE.Vector3()
  /* world point -> css pixels on the canvas */
  function project(x, y, z, out = {}) {
    tmp.set(x, y, z).project(camera)
    out.x = (tmp.x * 0.5 + 0.5) * W; out.y = (0.5 - tmp.y * 0.5) * H; out.z = tmp.z
    return out
  }
  const hooks = []
  function update(dt) {
    time += dt
    light = sky(S.hour, S.decl)
    U.uTime.value = time
    U.uSunDir.value.set(...light.dir); U.uSun.value.set(...light.sun); U.uAmb.value.set(...light.amb); U.uTop.value.set(...light.top); U.uLow.value.set(...light.low)
    if (S.skin > 0.001) { const k = S.skin, t = U.uTop.value, l = U.uLow.value; t.set(t.x + (S.top[0] - t.x) * k, t.y + (S.top[1] - t.y) * k, t.z + (S.top[2] - t.z) * k); l.set(l.x + (S.low[0] - l.x) * k, l.y + (S.low[1] - l.y) * k, l.z + (S.low[2] - l.z) * k) }
    U.uFoot.value.set(S.foot[0], S.foot[1], S.foot[2], S.foot[3] * S.skin); U.uMark.value.set(...S.mark, S.markOn); U.uMarkSize.value.set(...S.markSize); U.uMarkCol.value.set(...S.markCol)
    U.uLamp.value = Math.max(light.lamp, S.lamps); U.uMono.value = S.mono; if (S.shade) U.uShade.value.set(...S.shade, 1); else U.uShade.value.w = 0; U.uNight.value = light.night; U.uExpo.value = S.expo; U.uClay.value = S.clay
    U.uLens.value.set(S.lensX * px, (H - S.lensY) * px, S.lensR * px, S.lens)
    aim()
    for (const [name, p] of Object.entries(parts)) {
      p.group.position.y = lift(name)
      p.u.uOpen.value = S.open; p.u.uGlow.value = typeof S.glow === 'number' ? S.glow : S.glow[name] ?? 1
      const order = { site: 0, ground: 0.12, tree: 0.3, first: 0.3, second: 0.48, roof: 0.64 }[name]
      p.u.uBuild.value = clamp((S.build - order) / 0.36)
      if (p.lines) {
        p.lu.uDraw.value = clamp((S.draw * 1.5 - order * 0.8) / 0.75)
        if (S.ink) p.lu.uCol.value.set(...S.ink, S.line); else p.lu.uCol.value.set(lineCol.value.x + (0.93 - lineCol.value.x) * light.night, lineCol.value.y + (0.88 - lineCol.value.y) * light.night, lineCol.value.z + (1 - lineCol.value.z) * light.night, S.line)
        p.lu.uWide.value = 1.15 * px
        p.lines.visible = S.line > 0.004 || S.lens > 0.01
      }
      p.solid.visible = p.u.uBuild.value > 0
      if (p.glass) p.glass.visible = p.u.uBuild.value > 0.02
    }
    if (leaves) { leaves.u.uGrow.value = S.grow; leaves.u.uBlow.value = S.blow; leaves.u.uWind.value = S.wind; leaves.mesh.visible = S.grow > 0.001 && S.blow < 0.999 }
    house.visible = S.house > 0.5
    uTable.uGrid.value = S.grid * S.floor; uTable.uHalo.value = S.floor * clamp(S.build * 3); uTable.uGlow.value = S.floor * (typeof S.glow === 'number' ? S.glow : 1); table.visible = S.floor > 0.01
    uTable.uCol.value.set(0.36 + 0.4 * light.night, 0.3 + 0.36 * light.night, 0.68 + 0.3 * light.night, 0.3)
    uHaze.value.set(0.5, 0.4, 0, light.sun[0] > 0.01 ? clamp(1 - light.alt / 30) * S.haze : 0)
    if (light.sun[0] > 0.01) { tmp.set(S.tx + light.dir[0] * 200, S.ty + light.dir[1] * 200, S.tz + light.dir[2] * 200).project(camera); const f = tmp.z > 1 ? -1 : 1; uHaze.value.x = clamp(0.5 + 0.5 * f * tmp.x, -0.3, 1.3); uHaze.value.y = clamp(0.5 + 0.5 * f * tmp.y, 0, 1.2) }
    uStars.value = light.night
    for (const h of hooks) h(dt, time, light)
  }
  function render(dt) {
    renderer.info.reset()
    update(dt); frame++
    const on = S.fade > 0.003
    if (on) {
      scene.updateMatrixWorld()
      if (ready && house.visible && (light.sun[0] > 0.004 || shadowDirty)) shadows(frame)
      else if (!ready && shadowDirty) { renderer.setRenderTarget(shadowRT); renderer.clear(true, true, false) }
      renderer.setRenderTarget(main); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, false)
      renderer.render(scene, camera)
      if (S.tilt > 0.01) {
        const pw = blurA.width, ph = blurA.height
        for (const [src, dst, x, y] of [[main, blurA, 1.4 / pw, 0], [blurA, blurB, 0, 1.4 / ph], [blurB, blurA, 2.2 / pw, 0], [blurA, blurB, 0, 2.2 / ph]]) {
          uBlur.uT.value = src.texture; uBlur.uDir.value.set(x, y); renderer.setRenderTarget(dst); renderer.render(blurPass, dummy)
        }
      }
    }
    F.uWin.value.set(S.wx * px, S.wy * px, S.ww * px, S.wh * px); F.uRad.value.set(S.r0 * px, S.r1 * px, S.r2 * px, S.r3 * px)
    S.notches.forEach((n, i) => (n ? F.uNotch.value[i].set(n.x * px, n.y * px, n.w * px, n.h * px) : F.uNotch.value[i].set(0, 0, 0, 0)))
    F.uBg.value.set(...S.bg); F.uFish.value = S.fish; F.uTilt.value = S.tilt; F.uFocus.value = S.focus; F.uNotchR.value = S.notchR * px; F.uRim.value = S.rim; F.uFade.value = S.fade; F.uDim.value = S.dim
    renderer.setRenderTarget(null)
    renderer.render(finalPass, dummy)
    for (const o of overlays) if (o.visible()) o.render(renderer, W, H, px)
  }
  const overlays = []
  return { renderer, scene, camera, house, parts, U, S, mat, load, resize, render, project, hooks, overlays, casters, dirty: () => { shadowDirty = true }, get light() { return light }, get model() { return model }, get size() { return { W, H, px } }, info: renderer.info }
}
