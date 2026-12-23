/* Headlines arrive like people through a door: each word rises from behind a sill and widens into place. */
export function splitWords(root, sel = 'h2,h3,.big') {
  for (const h of root.querySelectorAll(sel)) {
    if (h.dataset.split) continue
    h.dataset.split = 1
    let w = 0
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment()
          for (const t of n.textContent.split(/(\s+)/)) {
            if (!t) continue
            if (/^\s+$/.test(t)) { f.append(' '); continue }
            f.append(wrap(t, w++))
          }
          n.replaceWith(f)
        } else if (n.nodeType === 1 && !n.matches('.w')) {
          const o = document.createElement('span'); o.className = 'w'; const i = document.createElement('span'); i.className = 'wi'; o.style.setProperty('--w', w++)
          n.replaceWith(o); i.append(n); o.append(i)
        }
      }
    }
    walk(h)
  }
}
function wrap(t, w) {
  const o = document.createElement('span'), i = document.createElement('span')
  o.className = 'w'; i.className = 'wi'; i.textContent = t; o.style.setProperty('--w', w); o.append(i)
  return o
}
/* words change width as they arrive, so the line breaks are fixed first at their final width */
export function fixLines(root, sel = 'h2') {
  for (const h of root.querySelectorAll(sel)) {
    if (!h.dataset.split) continue
    const words = [...h.querySelectorAll('.w')]
    h.replaceChildren(...words.flatMap((w) => [w, ' ']))
    h.classList.add('measure')
    if (!h.offsetWidth) { h.classList.remove('measure'); continue }
    const lines = []
    let top = null
    for (const w of words) { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 6) { lines.push([]); top = t } lines[lines.length - 1].push(w) }
    h.classList.remove('measure')
    h.replaceChildren(...lines.flatMap((l, n) => { const s = document.createElement('span'); s.className = 'ln'; s.append(...l.flatMap((w, i) => (i ? [' ', w] : [w]))); return n ? [' ', s] : [s] }))
  }
}
