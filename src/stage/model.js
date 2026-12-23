/* Unpacks house.json (geometry, baked light, drafting lines, leaves) into GPU buffers. */
import * as THREE from 'three'

const TYPES = { int8: Int8Array, uint8: Uint8Array, int16: Int16Array, uint16: Uint16Array }

/* mobile connections drop requests: ask again before giving up */
export async function grab(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`${url} ${res.status}`)
      return res
    } catch (e) {
      if (i === tries) throw e
      await new Promise((ok) => setTimeout(ok, 600 * i))
    }
  }
}

async function gunzip(buf) {
  if ('DecompressionStream' in window) {
    try {
      return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    } catch { /* fall through to the script version */ }
  }
  const { gunzipSync } = await import('fflate')
  return gunzipSync(buf).buffer
}

/* numbers were stored as differences, one component after another: add them back up and interleave */
function undelta(src, comps, stride, extra) {
  const n = src.length / comps, out = new Uint16Array(n * stride)
  for (let c = 0; c < comps; c++) {
    let v = 0, o = c * n
    for (let i = 0; i < n; i++) { v = (v + src[o + i]) & 65535; out[i * stride + c] = v }
  }
  if (extra) for (let i = 0; i < n; i++) out[i * stride + stride - 1] = extra[i]
  return out
}
function weave(src, comps, stride, extra, k = 1) {
  const n = src.length / comps, out = new src.constructor(n * stride)
  for (let c = 0; c < comps; c++) { const o = c * n; for (let i = 0; i < n; i++) out[i * stride + c] = src[o + i] }
  if (extra) for (let i = 0; i < n; i++) out[i * stride + stride - 1] = extra[i] * k
  return out
}

export async function unpack(url) {
  const text = atob((await (await grab(url)).json()).gzip), bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  const raw = await gunzip(bytes)
  const len = new DataView(raw).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)))
  return { head, get: ([o, n, t]) => new TYPES[t](raw, 4 + len + o, n) }
}

export async function loadModel(url) {
  const { head, get } = await unpack(url)
  const parts = {}
  for (const [name, h] of Object.entries(head.parts)) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('aPos', new THREE.BufferAttribute(undelta(get(h.pos), 3, 4, get(h.pal)), 4, true))
    g.setAttribute('aNor', new THREE.BufferAttribute(weave(get(h.nor), 3, 4, get(h.shell), 127), 4, true))
    g.setAttribute('aUv', new THREE.BufferAttribute(undelta(get(h.uv), 2, 2), 2, true))
    g.setAttribute('aLit', new THREE.BufferAttribute(weave(get(h.lit), 4, 4), 4, true))
    g.setIndex(new THREE.BufferAttribute(undelta(get(h.idx), 1, 1), 1))
    const p = { lo: new THREE.Vector3(...h.lo), hi: new THREE.Vector3(...h.hi), solid: g, maps: h.maps }
    if (h.line) {
      const l = undelta(get(h.line), 6, 6), n = l.length / 6, a = new Uint16Array(n * 4), b = new Uint16Array(n * 4)
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { a[i * 4 + c] = l[i * 6 + c]; b[i * 4 + c] = l[i * 6 + 3 + c] }
      const q = new THREE.InstancedBufferGeometry()
      q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
      q.setIndex([0, 1, 2, 0, 2, 3])
      q.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4, true))
      q.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4, true))
      q.instanceCount = n
      p.lines = q
    }
    if (h.gpos) {
      const src = get(h.gpos), nor = get(h.gnor), n = src.length / 3, a = new Uint16Array(n * 4), b = new Int8Array(n * 4)
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { a[i * 4 + c] = src[i * 3 + c]; b[i * 4 + c] = nor[i * 3 + c] }
      const q = new THREE.BufferGeometry()
      q.setAttribute('aPos', new THREE.BufferAttribute(a, 4, true))
      q.setAttribute('aNor', new THREE.BufferAttribute(b, 4, true))
      q.setIndex(new THREE.BufferAttribute(get(h.gidx), 1))
      p.glass = q
    }
    parts[name] = p
  }
  const L = head.leaves, lg = new THREE.InstancedBufferGeometry(), pad = (src, comps, T) => {
    const n = src.length / comps, o = new T(n * 4)
    for (let i = 0; i < n; i++) for (let c = 0; c < comps; c++) o[i * 4 + c] = src[i * comps + c]
    return o
  }
  // a leaf is five points: tip, stem, two sides and a dipped middle
  lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -0.5, 0, 0.34, -0.05, 0.06, 0, 0.62, 0, -0.34, -0.05, 0.06, 0, 0, -0.05]), 3))
  lg.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4])
  lg.setAttribute('iPos', new THREE.InstancedBufferAttribute(pad(get(L.pos), 3, Uint16Array), 4, true))
  lg.setAttribute('iNor', new THREE.InstancedBufferAttribute(pad(get(L.nor), 3, Int8Array), 4, true))
  lg.setAttribute('iMisc', new THREE.InstancedBufferAttribute(new Uint8Array(get(L.misc)), 4, true))
  lg.instanceCount = L.n
  const leaves = { geo: lg, lo: new THREE.Vector3(...L.lo), hi: new THREE.Vector3(...L.hi) }
  return { parts, leaves, palette: head.pal.map((p) => new THREE.Vector4(...p)), rooms: head.rooms, floors: head.floors }
}

/* light maps are greyscale: keep only one channel on the GPU, a quarter of the memory */
export async function loadLight(url) {
  const bmp = await createImageBitmap(await (await grab(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const t = new THREE.Texture(bmp)
  t.format = THREE.RedFormat
  t.flipY = false
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.unpackAlignment = 1
  t.needsUpdate = true
  t.onUpdate = () => { bmp.close?.(); t.onUpdate = null }
  return t
}
