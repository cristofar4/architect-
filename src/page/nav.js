/* The bar. Up top it is the reference's Menu pill. Once the first screen has gone, the same pill
   grows into a street: one small building per section, a sun that crosses behind the roofs as you read. */
import { $, $$, Spring, clamp, mix, smooth, calm, svg, seen } from './lib.js'

export const ROOMS = [
  { id: 'houses', name: 'Houses', roof: 'gable', w: 96 },
  { id: 'evening', name: 'Evening', roof: 'stack', w: 102 },
  { id: 'inside', name: 'Inside', roof: 'saw', w: 98 },
  { id: 'light', name: 'Light', roof: 'arch', w: 88 },
  { id: 'studio', name: 'Studio', roof: 'shed', w: 92 },
  { id: 'visit', name: 'Start a house', roof: 'tower', w: 142 },
]
/* roofs: each gives the outline above the wall from x to x+w, for a height h, plus small windows [x, y, w, h] in shares */
export const ROOFS = {
  gable: (x, w, h) => [`L${x + 6} 0L${x + w / 2} ${-h}L${x + w - 6} 0`, [[w / 2 - 3.5, -h * 0.5, 7, h * 0.3]]],
  stack: (x, w, h) => [`L${x + 5} 0V${-h * 0.42}H${x + w * 0.62}V${-h * 1.02}H${x + w * 0.76}V${-h * 0.42}H${x + w - 5}V0`, [0.2, 0.34, 0.48].map((k) => [w * k, -h * 0.28, 6, h * 0.24])],
  saw: (x, w, h) => { const s = (w - 12) / 3; return [[0, 1, 2].map((i) => `L${x + 6 + s * i} 0V${-h * 0.86}L${x + 6 + s * (i + 1)} 0`).join(''), [0, 1, 2].map((i) => [6 + s * i + 4, -h * 0.4, 5, h * 0.32])] },
  arch: (x, w, h) => [`L${x + 8} 0C${x + 8} ${-h * 1.24} ${x + w - 8} ${-h * 1.24} ${x + w - 8} 0`, [[w / 2 - 12, -h * 0.4, 5, h * 0.3], [w / 2 - 2.5, -h * 0.56, 5, h * 0.46], [w / 2 + 7, -h * 0.4, 5, h * 0.3]]],
  shed: (x, w, h) => [`L${x + 5} 0V${-h * 0.96}L${x + w - 5} ${-h * 0.26}V0`, [[14, -h * 0.5, 6, h * 0.34], [26, -h * 0.44, 6, h * 0.28]]],
  tower: (x, w, h) => [`L${x + w * 0.2} 0V${-h * 0.5}H${x + w * 0.34}V${-h * 1.04}H${x + w * 0.66}V${-h * 0.5}H${x + w * 0.8}V0`, [[w * 0.42, -h * 0.76, 6, h * 0.24], [w * 0.53, -h * 0.76, 6, h * 0.24]]],
}

export function createNav({ scrollTo, data }) {
  const bar = $('#bar'), street = $('#street'), line = $('.line', street), menu = $('.menu', street), here = $('.here', street), rooms = $('#rooms'), tower = $('#tower'), spot = $('#menu-spot')
  const phone = matchMedia('(max-width:1023px),(orientation:portrait)'), H = 40, UP = 21
  rooms.innerHTML = ROOMS.map((r) => `<a href="#${r.id}"${r.id === 'visit' ? ' class="cta"' : ''}>${r.name}</a>`).join('')
  $('ol', tower).innerHTML = [...ROOMS].reverse().map((r, i, a) => `<li style="--d:${(a.length - 1 - i) * 70}ms;--x:${[14, -6, 10, -10, 6, 0][i]}px"><a href="#${r.id}">${r.name}<i>${'<b></b>'.repeat(r.id === 'visit' ? 1 : 3)}</i></a></li>`).join('')
  const links = $$('a', rooms)

  const sun = svg('circle', { r: 8.5, class: 'sun', fill: '#ffb63c' }, line), ground = svg('path', { class: 'ground' }, line), cta = svg('path', { class: 'cta' }, line), edges = svg('path', { class: 'edge' }, line)
  const wins = ROOMS.map(() => svg('g', {}, line))
  const box = { x: new Spring(0, 120, 17), y: new Spring(0, 120, 17), w: new Spring(100, 130, 17), g: new Spring(0, 90, 14) }
  const roofs = ROOMS.map(() => new Spring(0, 210, 12)), wide = ROOMS.map((r) => r.w).reduce((a, b) => a + b, 0) + 16
  let beat = 0, open = false, forced = false, active = -1, prog = 0, hover = -1, ready = false, mouse = null, night = false, roofPhone = 0, ptr = 0

  const offsets = []; { let x = 8; for (const r of ROOMS) { offsets.push(x); x += r.w } }
  links.forEach((a, i) => { a.style.left = `${offsets[i]}px`; a.style.width = `${ROOMS[i].w}px` })

  function anchor() {                                                // where the pill belongs right now
    const vw = document.documentElement.clientWidth, W = innerWidth
    if (phone.matches) { const w = here.scrollWidth + 62; return { x: vw - w - Math.max(14, parseFloat(getComputedStyle(bar).getPropertyValue('--sar')) || 0), y: 14, w, h: 44 } }
    const r = spot.getBoundingClientRect(), o = $('#home').getBoundingClientRect()
    return open ? { x: (vw - wide) / 2, y: 34, w: wide, h: H } : { x: r.left, y: r.top - o.top, w: r.width, h: r.height }
  }
  let last = '', lastH = 0
  function draw(dt) {
    const a = anchor()
    box.x.to = a.x; box.y.to = a.y; box.w.to = a.w; box.g.to = open && !phone.matches ? 1 : 0
    if (!ready || calm.matches) { box.x.jump(a.x); box.y.jump(a.y); box.w.jump(a.w); box.g.jump(box.g.to); ready = true }
    const x = box.x.step(dt), y = box.y.step(dt), w = box.w.step(dt), g = clamp(box.g.step(dt), 0, 1.15), h = mix(a.h, a.h, 1)
    lastH += (h - lastH) * (lastH ? 0.3 : 1)
    street.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; street.style.width = `${w.toFixed(2)}px`; street.style.height = `${lastH.toFixed(2)}px`
    const on = phone.matches ? 0 : g
    rooms.style.opacity = smooth((on - 0.55) / 0.4); menu.style.opacity = 1 - smooth(on / 0.4); menu.style.visibility = on > 0.5 ? 'hidden' : ''
    street.classList.toggle('street', on > 0.6)

    /* roofs grow one after another, the ones near the pointer grow a little more */
    roofs.forEach((r, i) => {
      const cx = x + offsets[i] + ROOMS[i].w / 2, pull = mouse && on > 0.8 ? Math.max(0, 1 - Math.abs(mouse - cx) / 110) : 0
      r.to = phone.matches ? 0 : (open && box.g.v > 0.45 + i * 0.07 ? 0.74 + pull * 0.42 + (i === active ? 0.16 : 0) : 0); r.step(dt)
    })
    const rad = mix(lastH / 2, 9, clamp(on)), top = mix(lastH / 2, 5, clamp(on)), b = lastH
    let d = `M${rad} ${b}A${rad} ${rad} 0 0 1 0 ${b - rad}V${top}A${top} ${top} 0 0 1 ${top} 0`, e = '', c = ''
    if (on > 0.02) {
      const k = w / wide
      ROOMS.forEach((r, i) => {
        const h1 = Math.max(0, UP * roofs[i].v), px = offsets[i] * k, pw = r.w * k, [p, ws] = ROOFS[r.roof](px, pw, h1)
        d += p; if (i) e += `M${px.toFixed(1)} 6V${b - 6}`
        if (i === ROOMS.length - 1) c = `M${px + 3} ${b - 4}V4L${px + 3} 0${p}L${w - 5} 0A5 5 0 0 1 ${w - 0.01} 5V${b - rad}A${rad} ${rad} 0 0 1 ${w - rad} ${b}H${px + 7}A4 4 0 0 1 ${px + 3} ${b - 4}Z`
        while (wins[i].children.length < ws.length) svg('rect', { class: 'win', rx: 1 }, wins[i])
        ws.forEach((q, j) => { const s = wins[i].children[j]; s.setAttribute('x', (px + q[0]).toFixed(1)); s.setAttribute('y', q[1].toFixed(1)); s.setAttribute('width', q[2]); s.setAttribute('height', Math.max(0, q[3]).toFixed(1)) })
        wins[i].style.opacity = h1 > 6 ? 1 : 0; wins[i].classList.toggle('lit', i === active || i === hover)
      })
    } else if (phone.matches && roofPhone > 0.02) {                    // on a phone the pill is a single house, its roof belongs to the section you are in
      const r = ROOMS[Math.max(0, active)]; d += ROOFS[r.roof](w / 2 - 30, 60, 13 * roofPhone)[0]
    }
    d += `L${w - top} 0A${top} ${top} 0 0 1 ${w} ${top}V${b - rad}A${rad} ${rad} 0 0 1 ${w - rad} ${b}Z`
    if (d !== last) { ground.setAttribute('d', last = d); edges.setAttribute('d', e); cta.setAttribute('d', on > 0.3 ? c : '') }
    if (!phone.matches) wins.forEach((q) => { if (on < 0.02) q.style.opacity = 0 })
    cta.style.opacity = smooth((on - 0.3) / 0.4); edges.style.opacity = on
    const sx = mix(26, w - 26, prog); sun.setAttribute('cx', sx.toFixed(1)); sun.setAttribute('cy', (12 - (28 + Math.sin(prog * Math.PI) * 5) * smooth((on - 0.7) / 0.3)).toFixed(1)); sun.style.opacity = on > 0.5 ? 1 : 0
  }

  function setActive(i) {
    if (i === active) return
    active = i; links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
    $$('a', tower).forEach((a) => (i >= 0 && a.hash === `#${ROOMS[i].id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
    if (!tower.classList.contains('on')) say(phone.matches && i >= 0 ? ROOMS[i].name : 'Menu')
  }
  function say(t) { if (here.textContent === t) return; here.textContent = t; if (!calm.matches) here.animate([{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }) }

  /* phone tower */
  let closing = 0
  function toggleTower(to = !tower.classList.contains('on')) {
    clearTimeout(closing); menu.setAttribute('aria-expanded', to); tower.setAttribute('aria-hidden', !to); document.documentElement.classList.toggle('tower-open', to)
    if (to) { tower.classList.add('on'); tower.getBoundingClientRect(); tower.classList.add('up'); say('Close'); data?.lock(true) } else { tower.classList.remove('up'); closing = setTimeout(() => tower.classList.remove('on'), calm.matches ? 0 : 480); say(active >= 0 ? ROOMS[active].name : 'Menu'); data?.lock(false) }
  }
  menu.addEventListener('click', () => { if (phone.matches) toggleTower(); else { forced = true; ptr = scrollY; update(); links[0].focus({ preventScroll: true }) } })
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (tower.classList.contains('on')) { toggleTower(false); menu.focus() } else if (forced) { forced = false; update(); menu.focus({ preventScroll: true }) } } })
  addEventListener('pointerdown', (e) => { if (forced && !street.contains(e.target)) { forced = false; update() } })
  const go = (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; const t = document.getElementById(a.hash.slice(1)); if (!t) return; e.preventDefault(); if (tower.classList.contains('on')) toggleTower(false); forced = false; scrollTo(t); history.replaceState(null, '', a.hash) }
  document.addEventListener('click', go)
  street.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { mouse = e.clientX; hover = links.findIndex((a) => a.contains(e.target)) } })
  street.addEventListener('pointerleave', () => { mouse = null; hover = -1 })
  rooms.addEventListener('focusin', (e) => { hover = links.indexOf(e.target) }); rooms.addEventListener('focusout', () => { hover = -1 })
  phone.addEventListener('change', () => { if (tower.classList.contains('on')) toggleTower(false); ready = false; say(phone.matches && active >= 0 ? ROOMS[active].name : 'Menu') })

  const storm = $('#storm'), parts = $$('[data-name]').map((el) => ({ el, room: ROOMS.findIndex((r) => r.id === (el.dataset.room || el.id)), dark: 'dark' in el.dataset }))
  function update() {
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh, home = $('#home').getBoundingClientRect()
    const st = storm?.getBoundingClientRect(), gone = home.bottom < vh * 0.62 || (st && st.height && st.top < -vh * 0.2)
    if (forced && Math.abs(scrollY - ptr) > 160) forced = false
    open = gone || forced; bar.classList.toggle('away', phone.matches ? gone || scrollY > 56 : open)          // on a phone the hero is longer than the screen: the logo gets its own tile at once
    const mid = vh * 0.5; let found = -1, dark = false
    for (const p of parts) { const r = p.el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { found = p.el.id === 'home' && st?.top < -vh * 0.2 ? 0 : p.room } if (r.top <= 45 && r.bottom > 45) dark = p.dark || p.el.classList.contains('now-dark') }          // the colour follows what lies right under the bar
    setActive(found); prog = clamp(scrollY / Math.max(1, max))
    if (dark !== night) { night = dark; street.classList.toggle('night', dark); bar.classList.toggle('dusk', dark); sun.setAttribute('fill', dark ? '#f3ece4' : '#ffb63c') }
  }

  /* search: jumps to any part of the page */
  const find = $('#find'), hits = $('.hits', bar), form = find.form, LIST = data.places; let pick = 0, shown = []
  const show = () => {
    const q = find.value.trim().toLowerCase()
    shown = (q ? LIST.filter((p) => `${p.name} ${p.words}`.toLowerCase().includes(q)) : LIST).slice(0, 5); pick = 0
    hits.innerHTML = shown.length ? shown.map((p, i) => `<a href="${p.to}"${i ? '' : ' class="on"'}>${p.name}<span>${p.hint}</span></a>`).join('') : '<p>Nothing by that name here.</p>'; hits.classList.add('on')
  }
  find.addEventListener('input', show); find.addEventListener('focus', show)
  find.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % Math.max(1, shown.length); $$('a', hits).forEach((a, i) => a.classList.toggle('on', i === pick)) } })
  hits.addEventListener('pointerdown', (e) => e.preventDefault())
  hits.addEventListener('click', () => find.blur())
  const lookUp = () => { bar.classList.add('seek'); requestAnimationFrame(() => find.focus({ preventScroll: true })) }
  find.addEventListener('blur', () => bar.classList.remove('seek'))
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!hits.classList.contains('on')) show(); const p = shown[pick]; if (p) { find.blur(); scrollTo(document.getElementById(p.to.slice(1))) } })

  return {
    search() { if (phone.matches) return toggleTower(true); forced = false; lookUp() },
    frame(dt) { if (++beat % 10 === 0) update(); roofPhone += ((phone.matches && active >= 0 && !tower.classList.contains('on') ? 1 : 0) - roofPhone) * Math.min(1, dt * 9); draw(dt) },
    update, resize() { ready = false },
    get still() { return [box.x, box.y, box.w, box.g, ...roofs].every((s) => s.still) },
  }
}
