import data from '../data/signature.json'

const STEPS = 60
const [X, Y, W, H] = data.box.split(' ').map(Number)
let trail = null

function measure(svg) {
  trail ??= [...svg.querySelectorAll('path')].map((p) => {
    const long = p.getTotalLength()
    return Array.from({ length: STEPS + 1 }, (_, i) => { const q = p.getPointAtLength((long * i) / STEPS); return [(q.x - X) / W, (q.y - Y) / H] })
  })
  return trail
}

export function holdPen(svg) {
  const lines = measure(svg)
  const paths = [...svg.querySelectorAll('path')]
  const shown = paths.map(() => -1)
  return (pen) => {
    data.strokes.forEach((s, i) => {
      const k = Math.min(1, Math.max(0, (pen - s.from) / s.span))
      if (k === shown[i]) return
      shown[i] = k
      paths[i].style.strokeDashoffset = 1 - k
      paths[i].style.opacity = k > 0 ? 1 : 0
    })
    const at = data.strokes.findLastIndex((s) => pen >= s.from)
    if (at < 0 || pen <= 0 || pen >= 1) return null
    const s = data.strokes[at]
    const f = Math.min(1, (pen - s.from) / s.span) * STEPS
    const i = Math.min(STEPS - 1, Math.floor(f))
    const [a, b] = [lines[at][i], lines[at][i + 1]]
    return { u: a[0] + (b[0] - a[0]) * (f - i), v: a[1] + (b[1] - a[1]) * (f - i), stroke: at }
  }
}

export function onScreen(svg, at) {
  const r = svg.getBoundingClientRect()
  return { x: r.left + at.u * r.width, y: r.top + at.v * r.height }
}
