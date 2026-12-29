import { useMemo, useRef, useState } from 'react'
import { WAREHOUSE } from '../data/site'
import { cue } from '../sound/sound'
import { DOCK, bestRoute, routeDistance } from '../data/route'

const START = [[78, 22], [22, 74], [64, 82], [34, 18], [90, 62], [48, 46], [14, 30], [72, 48]].map(([x, y], id) => ({ id, x, y }))
const W = 1000
const H = 560
const px = (p) => 60 + (p.x / 100) * 880
const py = (p) => 44 + (p.y / 100) * 472
const line = (stops) => `M${[DOCK, ...stops, DOCK].map((p) => `${px(p).toFixed(1)} ${py(p).toFixed(1)}`).join('L')}`
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export default function Warehouse() {
  const [stops, setStops] = useState(START)
  const svg = useRef(null)
  const drag = useRef(null)
  const route = useMemo(() => bestRoute(stops), [stops])
  const before = routeDistance(stops)
  const after = routeDistance(route)
  const saved = Math.round((1 - after / before) * 100)
  const move = (id, to) => setStops((all) => all.map((s) => (s.id === id ? { ...s, x: clamp(to.x, 5, 98), y: clamp(to.y, 4, 96) } : s)))

  const spot = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
    return { x: ((p.x - 60) / 880) * 100, y: ((p.y - 44) / 472) * 100 }
  }
  const key = (e, s) => {
    const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]
    if (!step) return
    e.preventDefault()
    move(s.id, { x: s.x + step[0], y: s.y + step[1] })
  }

  return (
    <article className="ware" data-build aria-labelledby="ware-h">
      <div className="ware__text">
        <h2 id="ware-h" data-l="type">WarehouseOS</h2>
        <p data-l="type">Decides which orders go first, who gets scarce stock and how to walk the picks. On its demo dataset, pickers walk 42% less.</p>
        <p data-l="type">This is its real routing code. Drag a stop and it plans again.</p>
        <p className="ware__num" data-l="box" aria-live="polite"><strong>{saved}%</strong><span>shorter than walking the stops in the order they came in</span></p>
        <p className="project__stack" data-l="type">Next.js, TypeScript, SQLite</p>
        <p className="project__links"><a className="link" href={WAREHOUSE.href} target="_blank" rel="noreferrer" data-l="type" aria-label="WarehouseOS: Source">Source</a></p>
      </div>
      <div className="ware__floor" data-l="image">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Warehouse floor with eight pick stops">
          <g className="ware__racks" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => [60, 310].map((y) => <rect key={`${i}-${y}`} x={122 + i * 92} y={y} width="34" height="190" />))}
          </g>
          <path className="ware__old" d={line(stops)} />
          <path className="ware__new" d={line(route)} />
          <circle className="ware__walker" r="9" style={{ offsetPath: `path("${line(route)}")` }} aria-hidden="true" />
          <g transform={`translate(${px(DOCK)} ${py(DOCK)})`} aria-hidden="true"><rect className="ware__dock" x="-46" y="-34" width="46" height="68" /><text x="-23" y="5" textAnchor="middle">Dock</text></g>
          {stops.map((s) => {
            const n = route.indexOf(s) + 1
            return (
              <g
                key={s.id} className="ware__stop" transform={`translate(${px(s)} ${py(s)})`}
                role="button" tabIndex={0} aria-label={`Stop ${n} of ${stops.length}. Use arrow keys to move it.`}
                onKeyDown={(e) => key(e, s)}
                onPointerDown={(e) => { drag.current = s.id; e.currentTarget.setPointerCapture(e.pointerId) }}
                onPointerMove={(e) => { if (drag.current === s.id) move(s.id, spot(e)) }}
                onPointerUp={() => { drag.current = null; cue('drop', { pan: s.x / 50 - 0.6 }) }}
                onPointerCancel={() => { drag.current = null }}
              >
                <circle className="ware__hit" r="40" /><circle r="21" /><text y="7" textAnchor="middle">{n}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </article>
  )
}
