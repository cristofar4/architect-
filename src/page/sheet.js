/* The empty drawing sheet between the plot and the building plan: frame, crosses, centre lines, zone letters, scale bar and title block.
   The same sheet lies on the growing paper (plot.js) and under the first lines of the house (inside.js), so the change from one to the other cannot be seen. */
const N = 'http://www.w3.org/2000/svg'
/* where the model will stand: the middle of the place inside.js gives it */
const middle = (W, H, small, low) => low ? [W * 0.5, H * 0.47] : small ? [W * 0.5, H * (0.15 + Math.min(0.5, Math.max(0.385, 0.85 - 392 / H)) / 2)] : [W * 0.51, H * 0.45]

export function ruled(box, before = null) {
  const svg = document.createElementNS(N, 'svg'); svg.setAttribute('class', 'ruled'); svg.setAttribute('aria-hidden', 'true'); box.insertBefore(svg, before)
  return { svg, draw(W, H) {
    const low = H <= 500 && W > H, small = W < 1024 || H > W, tight = small && !low, m = tight ? 18 : low ? 20 : Math.round(W / 48), T = tight ? 74 : low ? 62 : Math.round(W / 14), B = H - m - 16, L = m + (tight ? 14 : 18), R = W - m
    const cols = tight ? 4 : 8, rows = tight ? 6 : low ? 3 : 5, X = (i) => (L + (R - L) * i / cols).toFixed(1), Y = (j) => (T + (B - T) * j / rows).toFixed(1), [cx, cy] = middle(W, H, tight, low), t = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`
    let c = '', w = ''
    for (let i = 1; i < cols; i++) for (let j = 1; j < rows; j++) c += `M${X(i) - 5} ${Y(j)}h10M${X(i)} ${Y(j) - 5}v10`
    for (let i = 0; i < cols; i++) w += t((+X(i) + +X(i + 1)) / 2, B + 14, 'ABCDEFGH'[i]); for (let j = 0; j < rows; j++) w += t(L - 10, (+Y(j) + +Y(j + 1)) / 2 + 4, j + 1)
    const bw = tight ? 200 : 252, bh = tight ? 58 : 76, bx = R - bw, by = B - bh, n = tight ? 13 : 17, nx = R - bh / 2, ny = by + bh / 2, u = tight ? 16 : 24, sx = L + 16, sy = B - 20
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
    svg.innerHTML = `<path class="fine" d="M${L} ${T}H${R}V${B}H${L}Z${c}"/><path class="axis" d="M${L} ${cy.toFixed(1)}H${R}M${cx.toFixed(1)} ${T}V${B}"/>`
      + `<path class="fine" d="M${bx} ${B}V${by}H${R}M${R - bh} ${by}V${B}M${bx} ${ny}H${R - bh}"/><circle class="fine" cx="${nx}" cy="${ny}" r="${n}"/><path class="full" d="M${nx} ${ny - n}l${n * 0.42} ${n * 1.3}l${-n * 0.42} ${-n * 0.36}l${-n * 0.42} ${n * 0.36}Z"/>`
      + `<path class="full" d="M${sx} ${sy}h${u}v5h${-u}ZM${sx + u * 2} ${sy}h${u}v5h${-u}Z"/><path class="fine" d="M${sx} ${sy}h${u * 5}v5h${-u * 5}Z"/>` + t(sx, sy - 6, '0', 'start') + t(sx + u * 5, sy - 6, '5 m', 'end')
      + t(bx + 12, by + bh / 4 + 4, 'House 14, sheet 1', 'start') + t(bx + 12, by + bh * 0.75 + 4, 'Scale 1:50', 'start') + w
  } }
}
