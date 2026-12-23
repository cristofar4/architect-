/* The big letters and Gable. */
import * as THREE from 'three'
import * as sh from './shaders.js'
import { unpack } from './model.js'
import { S } from './stage.js'

export async function loadCast(stage, url, layout) {
  const { head, get } = await unpack(url)
  const base = { uGlow: { value: 1 }, uGround: { value: 1 }, uTall: { value: 1 }, uClip: { value: -99 } }
  const make = (name, u, o = {}) => {
    const h = head[name], q = get(h.pos), n = q.length / 3, pos = new Float32Array(n * 3), c = get(h.col), col = new Float32Array(n * 4)
    for (let i = 0; i < n * 3; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * (h.hi[i % 3] - h.lo[i % 3])
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) col[i * 4 + k] = (c[i * 4 + k] / 255) ** 2; col[i * 4 + 3] = c[i * 4 + 3] / 255 }
    const g = new THREE.BufferGeometry(), nor = get(h.nor), nf = new Float32Array(nor.length)
    for (let i = 0; i < nor.length; i++) nf[i] = nor[i] / 127
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(new THREE.BufferAttribute(get(h.idx), 1))
    const m = new THREE.Mesh(g, stage.mat(sh.bodyVS, sh.bodyFS, u, { side: THREE.DoubleSide })), d = new THREE.Mesh(g, stage.mat(sh.bodyVS, sh.bodyDepthFS, u, { side: THREE.DoubleSide, colorWrite: false }))
    m.frustumCulled = d.frustumCulled = false
    return { mesh: m, depth: d, head: h, ...o }
  }

  // --- letters stand on an arc behind the house, or two storeys high on a phone ------------------------------------------
  const FLOOR = -2.24, lu = { ...base, uGround: { value: 0 }, uGlow: { value: 0.35 }, uTall: { value: 9 }, uClip: { value: FLOOR } }
  const letters = [0, 1, 2, 3, 4, 5].map((i) => make(`L${i}`, lu, { tilt: 0, v: 0, up: 0 }))
  const set = new THREE.Group()
  stage.scene.add(set)
  for (const l of letters) { l.pivot = new THREE.Group(); l.pivot.add(l.mesh); set.add(l.pivot); stage.casters.push([l.mesh, l.depth, () => S.letters > 0.01]) }
  let slab = null
  function arrange() {
    const tall = layout.phone, k = tall ? 1.06 : 1, AZ = tall ? 142 : 144, a = (AZ * Math.PI) / 180, d = [Math.sin(a), -Math.cos(a)], r = [d[1], -d[0]], back = tall ? 19 : 25.5, R = tall ? 40 : 50, c = [0.7 + d[0] * (R - back), 0.9 + d[1] * (R - back)]
    const rows = tall ? [[0, 1, 2], [3, 4, 5]] : [[0, 1, 2, 3, 4, 5]]
    rows.forEach((row, ri) => {
      const w = row.map((i) => letters[i].head.adv * k * (tall ? 1 : 0.98)), sum = w.reduce((x, y) => x + y, 0)
      let run = -sum / 2
      row.forEach((i, j) => {
        const th = (run + w[j] / 2) / R; run += w[j]
        const l = letters[i], cx = Math.cos(th), sx = Math.sin(th)
        l.pivot.position.set(c[0] + R * (-d[0] * cx + r[0] * sx), FLOOR + (tall && ri === 0 ? 11.9 * k : 0), c[1] + R * (-d[1] * cx + r[1] * sx))
        l.pivot.rotation.y = Math.atan2(d[0] * cx - r[0] * sx, d[1] * cx - r[1] * sx)
        l.mesh.scale.setScalar(k); l.row = ri
      })
    })
    if (slab) { set.remove(slab); slab.geometry.dispose(); slab = null; const i = stage.casters.findIndex((x) => x[3] === 'slab'); if (i >= 0) stage.casters.splice(i, 1) }
    if (tall) { // the floor between the two storeys
      const half = 0.43, N = 28, pos = [], nor = [], col = [], idx = [], y0 = FLOOR + 10.75 * k, y1 = FLOOR + 11.85 * k, r0 = R - 1.9, r1 = R + 1.9
      const pt = (th, rr, y) => [c[0] + rr * (-d[0] * Math.cos(th) + r[0] * Math.sin(th)), y, c[1] + rr * (-d[1] * Math.cos(th) + r[1] * Math.sin(th))]
      const strip = (A, B, nf) => { const b = pos.length / 3; for (let i = 0; i <= N; i++) { const th = -half + (2 * half * i) / N, n = nf(th); pos.push(...A(th), ...B(th)); nor.push(...n, ...n); col.push(0.92, 0.9, 0.95, 1, 0.92, 0.9, 0.95, 1); if (i < N) idx.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2) } }
      const inn = (th) => [d[0] * Math.cos(th) - r[0] * Math.sin(th), 0, d[1] * Math.cos(th) - r[1] * Math.sin(th)]
      strip((t) => pt(t, r0, y0), (t) => pt(t, r0, y1), inn); strip((t) => pt(t, r0, y1), (t) => pt(t, r1, y1), () => [0, 1, 0]); strip((t) => pt(t, r1, y0), (t) => pt(t, r1, y1), (t) => inn(t).map((v) => -v)); strip((t) => pt(t, r0, y0), (t) => pt(t, r1, y0), () => [0, -1, 0])
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx)
      const su = { ...lu, uTall: { value: 0.01 } }
      slab = new THREE.Mesh(g, stage.mat(sh.bodyVS, sh.bodyFS, su, { side: THREE.DoubleSide })); slab.frustumCulled = false; set.add(slab)
      const sd = new THREE.Mesh(g, stage.mat(sh.bodyVS, sh.bodyDepthFS, su, { side: THREE.DoubleSide, colorWrite: false })); sd.frustumCulled = false
      stage.casters.push([slab, sd, () => S.letters > 0.01, 'slab'])
    }
  }
  arrange()

  // --- Gable ------------------------------------------------------------------------------------------------------------
  const gu = { ...base, uGround: { value: 1 }, uTall: { value: 0.5 } }, gable = new THREE.Group(), limb = {}
  for (const n of ['head', 'body', 'armL', 'armR', 'legL', 'legR', 'pencil']) { const p = make(n, gu); limb[n] = p.mesh; p.mesh.position.set(...p.head.at); gable.add(p.mesh); stage.casters.push([p.mesh, p.depth, () => gable.visible]) }
  limb.pencil.rotation.x = -0.35
  gable.scale.setScalar(1.35)
  stage.house.add(gable)
  const T = [3.2, 3.2], g = { a: 0.4, r: 3.75, v: 0, mode: 'walk', t: 6, phase: 0, hop: 0, hv: 0, look: 0 }
  const kick = () => { if (g.hop <= 0.001) { g.hv = 5.2; g.spin = 1 } }

  const at = {}
  function update(dt, time) {
    // letters
    set.visible = S.letters > 0.004
    if (set.visible) letters.forEach((l, i) => {
      const k = Math.min(1, Math.max(0, S.letters * 1.9 - i * 0.18)), e = 1 - (1 - k) ** 3
      l.mesh.position.y = -11.4 * (1 - e) * l.mesh.scale.y
      l.v += (-l.tilt * 46 - l.v * 3.4) * dt; l.tilt += l.v * dt
      l.mesh.rotation.x = l.tilt
      if (S.lens > 0.3) { const p = stage.project(l.pivot.position.x, l.pivot.position.y + 6, l.pivot.position.z, at); if (Math.hypot(p.x - S.lensX, p.y - S.lensY) < S.lensR * 0.8 && Math.abs(l.tilt) < 0.03 && Math.abs(l.v) < 0.2) l.v = -0.95 }
    })
    if (slab) slab.visible = S.letters > 0.45
    // the resident
    gable.visible = S.build > 0.6 && stage.house.visible
    if (!gable.visible) return
    g.t -= dt
    if (g.t < 0) { g.mode = g.mode === 'walk' ? 'look' : 'walk'; g.t = g.mode === 'walk' ? 7 + Math.random() * 6 : 2.6 + Math.random() * 2 }
    g.v += ((g.mode === 'walk' ? 1.05 : 0) - g.v) * Math.min(1, dt * 5)
    g.a -= (g.v * dt) / g.r; g.phase += g.v * dt * 6.4
    const x = T[0] + Math.cos(g.a) * g.r, z = T[1] + Math.sin(g.a) * g.r, face = Math.atan2(-Math.sin(g.a), Math.cos(g.a)), inward = Math.atan2(Math.cos(g.a), Math.sin(g.a))
    g.look += ((g.mode === 'look' ? 1 : 0) - g.look) * Math.min(1, dt * 4)
    let da = inward - face; da = Math.atan2(Math.sin(da), Math.cos(da))
    g.hv -= 14 * dt; g.hop = Math.max(0, g.hop + g.hv * dt); if (g.hop === 0) g.hv = 0
    if (g.spin > 0) g.spin = Math.max(0, g.spin - dt * 1.5)
    gable.position.set(x, 0.07 + g.hop + Math.abs(Math.sin(g.phase)) * 0.05 * g.v, z)
    gable.rotation.y = face + da * g.look + (g.spin || 0) * Math.PI * 2
    const s = Math.sin(g.phase) * 0.62 * Math.min(1, g.v)
    limb.legL.rotation.x = s; limb.legR.rotation.x = -s; limb.armL.rotation.x = -s * 0.8 - g.hop * 1.6; limb.armR.rotation.x = s * 0.8 - g.hop * 1.6
    limb.head.rotation.x = 0.32 * g.look + Math.max(0, Math.sin(time * 6.2)) * 0.09; limb.head.rotation.z = Math.sin(g.phase) * 0.05
    limb.pencil.position.y = limb.head.position.y + 0.16
  }
  stage.hooks.push(update)
  return { arrange, gable, letters, kick, where: () => stage.project(gable.position.x, gable.position.y + 1, gable.position.z, {}) }
}
