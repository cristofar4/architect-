/* Photo cards that start as leaves. Drawn straight on to the finished picture, one unit is one css pixel. */
import * as THREE from 'three'
import { grab } from './model.js'
const VS = /* glsl */ `
in vec3 position; in vec2 uv; uniform vec2 uSize; uniform float uCurl, uTwist, uWave, uT; out vec2 vUv; out vec3 vN, vP;
vec3 bend(vec2 q){
  vec3 p = vec3(q * uSize, 0.); float c = uCurl / uSize.x; float a = p.x * c;
  if (abs(c) > 1e-5) { p.z = (cos(a) - 1.) / c; p.x = sin(a) / c; }
  float w = uWave * uSize.y; p.z += sin(q.x * 5. + q.y * 3. + uT * 2.2) * w * (.35 + abs(q.x)) ; p.y += sin(q.x * 4. + uT * 1.7) * w * .35;
  float t = uTwist * q.x; float s = sin(t), k = cos(t); p.yz = mat2(k, s, -s, k) * p.yz; return p;
}
void main(){ vec2 q = position.xy; vec3 p = bend(q), dx = bend(q + vec2(.02, 0.)) - p, dy = bend(q + vec2(0., .02)) - p; vN = normalize(mat3(modelMatrix) * cross(dx, dy)); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`
const FS = /* glsl */ `
in vec2 vUv; in vec3 vN, vP; out vec4 o; uniform sampler2D uMap; uniform vec2 uSize, uMouse; uniform float uAspect, uFocus, uLeaf, uReady, uAlpha, uR, uShade; uniform vec3 uSunDir, uTone;
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
void main(){
  vec2 p = (vUv - .5) * uSize; float d = rbox(p, uSize * .5, uR);
  // a leaf is where two circles overlap
  vec2 l = p / uSize.y; l = mat2(.819, .574, -.574, .819) * l; float R = .72; float leaf = max(length(l - vec2(R - .27, 0.)) - R, length(l + vec2(R - .27, 0.)) - R) * uSize.y;
  d = mix(d, leaf, uLeaf); float aa = max(fwidth(d), 1e-4), a = 1. - smoothstep(-aa * .5, aa * .5, d); if (a <= .002) discard;
  float ca = uSize.x / uSize.y; vec2 s = ca > uAspect ? vec2(1., uAspect / ca) : vec2(ca / uAspect, 1.); vec2 uv = (vUv - .5) * s + .5; uv.x = clamp(uv.x + (uFocus - .5) * (1. - s.x), 0., 1.);
  vec3 V = normalize(cameraPosition - vP), n = normalize(vN); bool back = !gl_FrontFacing; if (dot(n, V) < 0.) n = -n;
  vec3 c = texture(uMap, uv).rgb;
  float vein = smoothstep(.012, .004, abs(l.x)) + .6 * smoothstep(.02, .006, abs(fract((l.y + abs(l.x) * .8) * 9.) - .5) * .11) * step(.012, abs(l.x)); vec3 lc = mix(vec3(1., .42, .25), vec3(.93, .29, .2), smoothstep(-.4, .5, l.y)) - vein * .1;
  c = mix(mix(uTone, c, uReady), lc, back ? 1. : smoothstep(.15, .75, uLeaf));
  vec3 L = normalize(vec3(-.35, .55, .8)); float k = dot(n, L); c *= mix(1., .62 + .46 * clamp(k, 0., 1.), uShade); vec3 h = normalize(L + V); c += pow(max(dot(n, h), 0.), 46.) * .34 * uShade;
  float g = exp(-dot(vUv - uMouse, vUv - uMouse) * 9.); c += g * .1 * (1. - uLeaf) * step(0., uMouse.x);
  c = mix(c, vec3(1.), smoothstep(-2.6, -1.1, d) * .5 * (1. - uLeaf)); o = vec4(c, a * uAlpha);
}`
export function createCards(stage, list) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 10, 9000), geo = new THREE.PlaneGeometry(1, 1, 36, 18), blank = new THREE.DataTexture(new Uint8Array([120, 110, 160, 255]), 1, 1)
  blank.needsUpdate = true
  let on = false
  const cards = list.map((p) => {
    const u = { uSize: { value: new THREE.Vector2(100, 100) }, uCurl: { value: 0 }, uTwist: { value: 0 }, uWave: { value: 0 }, uT: { value: 0 }, uMap: { value: blank }, uMouse: { value: new THREE.Vector2(-9, -9) }, uAspect: { value: p.w / p.h }, uFocus: { value: p.focus ?? 0.5 }, uLeaf: { value: 0 }, uReady: { value: 0 }, uAlpha: { value: 1 }, uR: { value: 20 }, uShade: { value: 1 }, uTone: { value: new THREE.Vector3(0.62, 0.58, 0.74) } }
    const m = new THREE.Mesh(geo, stage.mat(VS, FS, u, { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }))
    m.frustumCulled = false; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m)
    return { mesh: m, u, loaded: false }
  })
  async function load(i, url) {
    const c = cards[i]; if (!c || c.loaded) return
    c.loaded = true; c.url = url
    try {
      const b = await createImageBitmap(await (await grab(url)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'default' })
      const t = new THREE.Texture(b); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { b.close?.(); t.onUpdate = null }
      stage.renderer.initTexture(t); c.u.uMap.value = t; c.ready = true
    } catch { c.loaded = false }
  }
  stage.renderer.domElement.addEventListener('webglcontextrestored', () => cards.forEach((c, i) => { if (c.url) { c.loaded = c.ready = false; load(i, c.url) } }))
  stage.overlays.push({ visible: () => on, render(renderer, W, H) {
    const d = H / 2 / Math.tan((16 * Math.PI) / 180); cam.aspect = W / H; cam.position.set(W / 2, -H / 2, d); cam.near = 20; cam.far = d + 5000; cam.updateProjectionMatrix(); renderer.render(scene, cam)
  } })
  return { cards, load, set on(v) { on = v } }
}
