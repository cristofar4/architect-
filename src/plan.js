/* The navbar is the floor plan of the site. Pages are rooms, and Gable walks through them as you scroll. */
import { gsap } from 'gsap'
export const ROOMS = [['home', 'Home', 1], ['house', 'House', 1.02], ['work', 'Work', 0.98], ['light', 'Light', 0.96], ['studio', 'Studio', 1.08], ['contact', 'Contact', 1.22]]
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), f1 = (n) => n.toFixed(1)

/* furniture, drawn the way it is drawn on a plan. x runs from the left wall, r is measured from the right wall */
const FURNITURE = [
  (x, r, H) => `<path d="M${x + 5} ${H - 27}h9v20h-9zM${x + 5} ${H - 22}h9M${x + 5} ${H - 17}h9M${x + 5} ${H - 12}h9"/><circle cx="${r - 12}" cy="13" r="5.5"/><path d="M${r - 12} 7.5v11M${r - 17.5} 13h11"/>`,
  (x, r) => `<path d="M${r - 28} 5h23v13h-23zM${r - 28} 9.500h23M${r - 16.500} 9.500v8.500"/><circle cx="${x + 12}" cy="12" r="5"/><circle cx="${x + 12}" cy="12" r="2"/>`,
  (x, r) => `<path d="M${x + 7} 6h12v20h-12z"/><path d="M${x + 21} 9.500h3v5h-3zM${x + 21} 18h3v5h-3z"/><path d="M${r - 16} 5h11v8h-11zM${r - 16} 7h11"/>`,
  (x, r, H) => `<path d="M${x + 14} 4l-8 22M${x + 24} 4l-8 22M${r - 14} 4l-8 22M${r - 6} 4l-8 22" stroke-dasharray="3 3"/>`,
  (x, r) => `<path d="M${r - 30} 5h25v9h-25z"/><circle cx="${r - 17}" cy="20" r="3.600"/><circle cx="${r - 9}" cy="9.500" r="2.400"/><path d="M${x + 6} 5h7v15h-7zM${x + 6} 12.500h7"/>`,
  (x, r, H) => `<path d="M${r - 15} ${H - 28}h9v21h-9zM${r - 15} ${H - 23}h9M${r - 15} ${H - 18}h9M${r - 15} ${H - 13}h9"/><path d="M${x + 7} 6h14v7h-14z"/>`,
]

export function createPlan(el, calm) {
  const W3 = 'http://www.w3.org/2000/svg'
  let W = 0, H = 0, rooms = [], doors = [], phone = false, drawn = 0, svg, ref = {}
  const st = { x: 0, target: 0, dir: 1, turn: 0, phase: 0, speed: 0, active: -1, hover: -1, idle: 0, inside: 0 }
  el.innerHTML = ROOMS.map(([id, name], i) => `<a href="#${id}" style="--i:${i}">${name}</a>`).join('')
  const links = [...el.querySelectorAll('a')]
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') st.hover = i })
    a.addEventListener('pointerleave', () => { st.hover = -1 })
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) st.hover = i })
    a.addEventListener('blur', () => { st.hover = -1 })
  })

  function build(width, isPhone, isShort) {
    phone = isPhone || isShort; W = Math.round(width); H = isShort ? 50 : phone ? 58 : 62
    el.style.setProperty('--plan-w', W + 'px'); el.style.setProperty('--plan-h', H + 'px')
    const pad = 2, inner = W - pad * 2, sum = ROOMS.reduce((a, r) => a + r[2], 0)
    let x = pad
    rooms = ROOMS.map(([id, , w]) => { const a = x; x += (inner * w) / sum; return { id, a, b: x, w: x - a, c: (a + x) / 2 } })
    rooms.forEach((r, i) => { links[i].style.left = r.a + 'px'; links[i].style.width = r.w + 'px' })
    const top = H - 31, bot = H - 7, T = 2, B = H - 2, win = [], wall = []
    // top wall with a window in every room, bottom wall, two outer walls with a door each
    let cur = pad
    rooms.forEach((r, i) => { const hw = Math.min(phone ? 12 : 20, r.w * 0.2), a = r.c - hw + (i % 2 ? -4 : 4), b = a + hw * 2; wall.push(`M${f1(cur)} ${T}H${f1(a)}`); win.push(`M${f1(a)} ${T - 1.8}H${f1(b)}M${f1(a)} ${T}H${f1(b)}M${f1(a)} ${T + 1.8}H${f1(b)}`); cur = b })
    wall.push(`M${f1(cur)} ${T}H${W - pad}`)
    const xL = pad, xR = W - pad, mid = rooms[2].b
    wall.push(`M${xL} ${T}V${top}`, `M${xL} ${bot}V${B}`, `M${xL} ${B}H${f1(rooms[1].c - 16)}`, `M${f1(rooms[1].c + 16)} ${B}H${f1(rooms[4].c - 16)}`, `M${f1(rooms[4].c + 16)} ${B}H${xR}`, `M${xR} ${T}V${top}`, `M${xR} ${bot}V${B}`)
    for (const c of [rooms[1].c, rooms[4].c]) win.push(`M${f1(c - 16)} ${B - 1.8}H${f1(c + 16)}M${f1(c - 16)} ${B}H${f1(c + 16)}M${f1(c - 16)} ${B + 1.8}H${f1(c + 16)}`)
    for (let i = 0; i < 5; i++) wall.push(`M${f1(rooms[i].b)} ${T}V${top}`, `M${f1(rooms[i].b)} ${bot}V${B}`)
    doors = [xL, ...rooms.map((r) => r.b)].map((dx, i) => ({ x: i === 6 ? xR : dx, up: i % 2 === 0, a: 0, v: 0, t: 0 }))
    svg?.remove()
    svg = document.createElementNS(W3, 'svg')
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('aria-hidden', 'true')
    svg.innerHTML = `<defs><radialGradient id="pl-g"><stop offset="0" stop-color="#ffb14a" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc678" stop-opacity=".62"/><stop offset="1" stop-color="#ffd9a4" stop-opacity=".16"/></radialGradient>${rooms.map((r, i) => `<clipPath id="pl-c${i}"><rect x="${f1(r.a)}" y="${T}" width="${f1(r.w)}" height="${B - T}"/></clipPath>`).join('')}</defs>
      <g class="pl-light">${rooms.map((r, i) => `<g clip-path="url(#pl-c${i})"><circle cx="${f1(r.c)}" cy="${H * 0.6}" r="0" fill="url(#pl-g)"/></g>`).join('')}</g>
      ${phone ? '' : rooms.map((r, i) => `<g class="pl-fur">${FURNITURE[i](r.a + 2, r.b - 2, H)}</g>`).join('')}
      <path class="pl-win" d="${win.join('')}" pathLength="1"/>
      <g>${wall.map((d) => `<path class="pl-wall" d="${d}" pathLength="1"/>`).join('')}</g>
      <g>${doors.map(() => '<path class="pl-arc"/><path class="pl-leaf"/>').join('')}</g>
      <g class="walker"><ellipse class="shade" rx="8" ry="8.500" fill="#1d1830" opacity=".2"/><g class="turn"><rect class="foot" x="-3.500" y="-6.200" width="8" height="4.400" rx="2"/><rect class="foot" x="-3.500" y="1.800" width="8" height="4.400" rx="2"/><ellipse class="body" rx="4.600" ry="8.600"/><g class="head"><rect class="cup" x="-2.600" y="-9.300" width="5.200" height="3" rx="1.400"/><rect class="cup" x="-2.600" y="6.300" width="5.200" height="3" rx="1.400"/><rect class="roof-a" x="-7" y="-7.400" width="14" height="7.400"/><rect class="roof-b" x="-7" width="14" height="7.400"/><path class="ridge" d="M-7 0H7"/><rect x="-4.600" y="2.400" width="3" height="3" fill="#fff"/></g></g></g>`
    el.prepend(svg)
    const q = (s) => [...svg.querySelectorAll(s)]
    ref = { lights: q('.pl-light circle'), fur: q('.pl-fur'), walls: q('.pl-wall'), win: q('.pl-win')[0], arcs: q('.pl-arc'), leaves: q('.pl-leaf'), walker: q('.walker')[0], turn: q('.turn')[0], head: q('.head')[0], feet: q('.foot'), shade: q('.shade')[0], hingeT: top, hingeB: bot, len: bot - top - 1 }
    st.y = (top + bot) / 2
    ref.walls.forEach((w) => { w.style.strokeDasharray = 1 })
    ref.win.style.strokeDasharray = 1
    draw(drawn); place(true)
  }
  /* the plan is drafted while the model loads */
  function draw(p) {
    drawn = p
    if (!ref.walls) return
    const n = ref.walls.length
    ref.walls.forEach((w, i) => { const k = clamp(p * (n + 6) - i, 0, 6) / 6; w.style.strokeDashoffset = 1 - k; w.style.opacity = k > 0 ? 1 : 0 })
    ref.win.style.strokeDashoffset = 1 - clamp(p * 2 - 1, 0, 1)
    ref.fur.forEach((g, i) => { g.style.opacity = p > 0.98 ? '' : 0 })
  }
  /* t: which room (integer part) and how far through it (fraction) */
  function goTo(t) {
    const i = clamp(Math.floor(t), 0, 5), k = clamp(t - i, 0, 1), r = rooms[i], n = rooms[i + 1]
    const a = r.a + r.w * (i ? 0.26 : 0.3), b = r.a + r.w * 0.74, c = n ? n.a + n.w * 0.26 : r.a + r.w * 0.8
    st.target = k < 0.86 ? a + ((b - a) * k) / 0.86 : b + ((c - b) * (k - 0.86)) / 0.14
  }
  function place(snap) { if (snap && rooms.length) { const i = Math.max(0, st.active); st.x = st.x || (st.inside ? rooms[i].c : -26) } }
  function enter() { st.inside = 1; el.classList.add('open') }

  function update(dt, light) {
    if (!rooms.length) return
    const tx = st.inside ? st.target : -26, px = st.x
    st.x += (tx - st.x) * (calm ? 1 : 1 - Math.exp(-dt * 6.5))
    const v = (st.x - px) / Math.max(dt, 0.001)
    st.speed += (Math.abs(v) - st.speed) * Math.min(1, dt * 10)
    if (Math.abs(v) > 4) { st.dir = Math.sign(v); st.idle = 0 } else st.idle += dt
    const want = st.dir > 0 ? 0 : 180
    st.turn += (want - st.turn) * (calm ? 1 : 1 - Math.exp(-dt * 9))
    st.phase += Math.min(Math.abs(st.x - px), 9) * 0.3
    const s = calm ? 0 : Math.min(1, st.speed / 40), stride = Math.sin(st.phase) * 4.2 * s, sway = Math.sin(st.phase) * 5 * s
    const nod = st.idle > 0.4 && !calm ? 1 - 0.07 * Math.max(0, Math.sin(performance.now() / 190)) : 1
    ref.walker.setAttribute('transform', `translate(${f1(st.x)} ${f1(st.y + Math.sin(st.phase * 0.5) * 0.8 * s)}) scale(${phone ? 0.92 : 1.08})`)
    ref.turn.setAttribute('transform', `rotate(${f1(st.turn + sway)})`)
    ref.head.setAttribute('transform', `scale(${nod.toFixed(3)} 1) rotate(${f1(-sway * 0.7 + (st.idle > 3 && !calm ? Math.sin(performance.now() / 900) * 16 : 0))})`)
    ref.feet[0].setAttribute('transform', `translate(${f1(stride)} 0)`); ref.feet[1].setAttribute('transform', `translate(${f1(-stride)} 0)`)
    if (light) { const k = 5 * clamp(1.5 - light.alt / 45, 0.3, 1.4); ref.shade.setAttribute('transform', `translate(${f1(-light.dir[0] * k)} ${f1(-light.dir[2] * k)})`); ref.shade.setAttribute('opacity', (0.22 * clamp(light.alt / 6, 0, 1)).toFixed(2)) }
    // who is where
    let act = rooms.findIndex((r) => st.x >= r.a && st.x < r.b)
    if (act !== st.active && act >= 0) { st.active = act; links.forEach((a, i) => (i === act ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))) }
    rooms.forEach((r, i) => {
      const on = i === st.active ? 1 : i === st.hover ? 0.62 : 0
      r.l = (r.l || 0) + (on - (r.l || 0)) * (1 - Math.exp(-dt * (on ? 5 : 8)))
      const c = ref.lights[i]
      c.setAttribute('r', f1(r.w * 0.95 * r.l)); c.setAttribute('cx', f1(i === st.active ? st.x : r.c)); c.style.opacity = Math.min(1, r.l * 1.4).toFixed(2)
      if (ref.fur[i]) ref.fur[i].classList.toggle('lit', on > 0)
    })
    doors.forEach((d, i) => {
      const near = Math.abs(st.x - d.x) < (phone ? 17 : 24), peek = st.hover >= 0 && st.hover !== st.active && (st.hover > st.active ? i === st.hover : i === st.hover + 1)
      if (near && !d.near) d.t = st.dir
      d.near = near
      const goal = near ? d.t : peek ? 0.34 : 0
      d.v += ((goal - d.a) * 150 - d.v * 15) * Math.min(dt, 0.033); d.a += d.v * Math.min(dt, 0.033)
      if (Math.abs(d.a - (d.old ?? 9)) < 0.002) return
      d.old = d.a
      const y0 = d.up ? ref.hingeT + 1 : ref.hingeB - 1, sg = d.up ? 1 : -1, th = d.a * 1.5, L = ref.len, ex = d.x + Math.sin(th) * L, ey = y0 + sg * Math.cos(th) * L
      ref.leaves[i].setAttribute('d', `M${f1(d.x)} ${f1(y0)}L${f1(ex)} ${f1(ey)}`)
      ref.arcs[i].setAttribute('d', `M${f1(d.x)} ${f1(y0 + sg * L)}A${f1(L)} ${f1(L)} 0 0 ${(d.a > 0) === d.up ? 0 : 1} ${f1(ex)} ${f1(ey)}`)
      ref.arcs[i].style.opacity = Math.min(1, Math.abs(d.a) * 1.6).toFixed(2)
    })
  }
  return { build, draw, goTo, update, enter, el, links, st, get height() { return H }, get width() { return W } }
}
