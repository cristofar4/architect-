/* A picture change that builds up in storeys: strips slide in from both sides, the lowest first.
   A change that starts before the last one is done lays its strips over the ones still on their way, so quick scrolling never falls back to an old picture. */
import { calm } from './lib.js'
const EASE = 'cubic-bezier(.3,1.05,.4,1)'
export async function stack(box, img, src, { fx = 0.5, fy = 0.5, n = 4, down = false, zoom = 1, ms = 760 } = {}) {
  const id = (box._run = (box._run || 0) + 1), im = new Image(); im.src = src
  await im.decode().catch(() => {}); if (id !== box._run) return false
  const put = () => { img.src = src; img.style.objectPosition = `${fx * 100}% ${fy * 100}%` }
  if (calm.matches || !box.clientWidth) { put(); box.replaceChildren(); return true }
  const W = box.clientWidth, H = box.clientHeight, k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * zoom, w = im.naturalWidth * k, h = im.naturalHeight * k, x = (W - w) * fx, y = (H - h) * fy, s = H / n
  const strips = Array.from({ length: n }, (_, i) => { const e = document.createElement('i'); Object.assign(e.style, { top: `${i * s - 0.5}px`, height: `${s + 1}px`, backgroundImage: `url("${im.src}")`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${x}px ${y - i * s + 0.5}px` }); return e }); box.append(...strips)
  try { await Promise.all(strips.map((e, i) => e.animate([{ transform: `translateX(${i % 2 ? 101 : -101}%)` }, { transform: 'none' }], { duration: ms, delay: (down ? i : n - 1 - i) * 85, easing: EASE, fill: 'both' }).finished)) } catch { return false }
  if (id !== box._run) return false
  put(); await img.decode().catch(() => {}); if (id === box._run) box.replaceChildren()
  return true
}
export const stopStack = (box) => { box._run = (box._run || 0) + 1; box.replaceChildren() }
