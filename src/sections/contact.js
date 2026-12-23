/* Knock, and the door opens on a letter. */
const KEEP = ['A tree', 'A slope', 'An old wall', 'A view', 'Water', 'Bad weather', 'Nothing yet'], TO = 'hello@storey.example'
export function createContact({ reduce, layout }) {
  const sec = document.getElementById('contact'), wrap = sec.querySelector('.door-wrap'), door = document.getElementById('door'), form = document.getElementById('form'), note = form.querySelector('.form-note'), peep = sec.querySelector('.peep'), chips = form.querySelector('.chips')
  chips.insertAdjacentHTML('beforeend', KEEP.map((k, i) => `<label style="--i:${i}"><input type="checkbox" id="keep-${i}" name="keep" value="${k}"><span>${k}</span></label>`).join(''))
  let open = false, x = 0, y = 0, tx = 0, ty = 0
  function knock() { // three knocks, made of filtered noise
    navigator.vibrate?.([16, 110, 16, 110, 24])
    try {
      const A = window.AudioContext || window.webkitAudioContext, a = (knock.a ||= new A()), n = Math.floor(a.sampleRate * 0.09), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0)
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.12))
      ;[0, 0.27, 0.54].forEach((t, i) => { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 210 - i * 14; f.Q.value = 2.2; g.gain.value = 1.1; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t + 0.03) })
    } catch { /* a silent door is still a door */ }
  }
  door.addEventListener('click', () => {
    if (open) return
    open = true; sec.classList.add('knock'); knock()
    setTimeout(() => { sec.classList.remove('knock'); sec.classList.add('open'); door.setAttribute('aria-expanded', 'true'); door.tabIndex = -1; sec.querySelector('.greet-a').setAttribute('aria-hidden', 'true'); sec.querySelector('.greet-b').removeAttribute('aria-hidden'); setTimeout(() => form.elements.keep[0].focus({ preventScroll: true }), reduce ? 0 : 620); if (layout.phone || layout.short) wrap.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }) }, reduce ? 0 : 860)
  })
  addEventListener('pointermove', (e) => { const r = peep.getBoundingClientRect(); if (r.bottom < 0 || r.top > layout.H) return; const dx = e.clientX - r.left - 32, dy = e.clientY - r.top - 32, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 220); tx = (dx / l) * 9 * k; ty = (dy / l) * 8 * k }, { passive: true })

  const rules = { name: (v) => (v.trim() ? '' : 'Add your name so we know who to ask for.'), email: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? '' : v.trim() ? 'That email address looks incomplete.' : 'Add an email address so we can write back.') }
  function check(n) {
    const i = form.elements[n], m = rules[n](i.value); let e = i.parentNode.querySelector('.err')
    if (m && !e) { e = document.createElement('span'); e.className = 'err'; e.id = 'err-' + n; i.after(e) }
    if (e) { e.textContent = m; e.hidden = !m } m ? (i.setAttribute('aria-invalid', 'true'), i.setAttribute('aria-describedby', 'err-' + n)) : (i.removeAttribute('aria-invalid'), i.removeAttribute('aria-describedby'))
    return !m
  }
  for (const n in rules) { form.elements[n].addEventListener('input', () => { if (form.elements[n].hasAttribute('aria-invalid')) check(n) }) }
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const bad = Object.keys(rules).filter((n) => !check(n)); if (bad.length) { form.elements[bad[0]].focus(); return }
    const f = new FormData(form), keep = f.getAll('keep'), text = `Hello Storey,\n\n${keep.length ? 'Already on the land: ' + keep.join(', ').toLowerCase() + '.\n\n' : ''}${(f.get('about') || '').trim()}\n\n${f.get('name')}\n${f.get('email')}\n`
    location.href = `mailto:${TO}?subject=${encodeURIComponent('A place for ' + f.get('name'))}&body=${encodeURIComponent(text)}`
    note.innerHTML = 'Your mail app should have a draft open. If nothing happened, <button type="button" class="under">copy the letter</button> and send it to ' + TO + '.'
    note.querySelector('button').addEventListener('click', async (ev) => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(text); b.textContent = 'copied' } catch { const t = document.createElement('textarea'); t.value = text; t.rows = 6; t.readOnly = true; t.setAttribute('aria-label', 'Your letter'); note.after(t); t.select() } })
  })
  function update(dt) { if (Math.abs(tx - x) + Math.abs(ty - y) > 0.05) { x += (tx - x) * Math.min(1, dt * 9); y += (ty - y) * Math.min(1, dt * 9); peep.style.setProperty('--ex', x.toFixed(1) + 'px'); peep.style.setProperty('--ey', y.toFixed(1) + 'px') } }
  return { update, resize() {}, ready() { sec.classList.add('drawn') } }
}
