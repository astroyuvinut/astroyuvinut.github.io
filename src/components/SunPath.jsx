import { useEffect, useState } from 'react'
import { FROM, REST, RISE, TO, clock, setDial, watchDial } from '../world/dial'

const W = 320
const LINE = 70
const xOf = (m) => 10 + ((m - FROM) / (TO - FROM)) * (W - 20)
const yOf = (m) => (m > 0 ? LINE - 54 * Math.sin((m / TO) * (Math.PI / 2)) : LINE + 20 * Math.sin((m / FROM) * (Math.PI / 2)))
const trace = (a, b) => {
  const n = Math.max(2, Math.ceil((b - a) / 4))
  return `M${Array.from({ length: n + 1 }, (_, i) => { const m = a + ((b - a) * i) / n; return `${xOf(m).toFixed(1)} ${yOf(m).toFixed(1)}` }).join('L')}`
}
const HOURS = [6, 7, 8, 9].map((h) => [h, h * 60 - RISE]).filter(([, m]) => m > FROM && m < TO)
const NIGHT = trace(FROM, 0)
const DAY = trace(0, TO)
const phase = (m) => (m < -34 ? 'Night' : m < -3 ? 'First light' : m < 42 ? 'Sunrise' : 'Morning')

function Digit({ value }) {
  return <span className="roll"><i style={{ transform: `translateY(${-value * 10}%)` }}>{Array.from({ length: 10 }, (_, n) => <b key={n}>{n}</b>)}</i></span>
}

export default function SunPath(props) {
  const [at, setAt] = useState(REST)
  useEffect(() => watchDial(setAt), [])
  const time = clock(at)
  const up = at > 0

  return (
    <div className={`sunpath ${up ? 'is-up' : ''}`} {...props}>
      <p className="sunpath__time" aria-hidden="true">
        <span className="sunpath__clock">{[...time].map((c, i) => (c === ':' ? <em key={i}>:</em> : <Digit key={i} value={Number(c)} />))}</span>
        <span>{phase(at)}</span>
      </p>
      <div className="sunpath__sky">
        <svg viewBox={`0 0 ${W} 108`} aria-hidden="true">
          <path className="sunpath__night" d={NIGHT} />
          <path className="sunpath__day" d={DAY} />
          {up && <path className="sunpath__done" d={trace(0, at)} />}
          <path className="sunpath__sea" d={`M0 ${LINE}H${W}`} />
          {HOURS.map(([h, m]) => <g key={h}><path className="sunpath__sea" d={`M${xOf(m)} ${LINE}v5`} /><text x={xOf(m)} y={LINE + 21} textAnchor="middle">{h}</text></g>)}
          <g className="sunpath__sun" style={{ transform: `translate(${xOf(at)}px, ${yOf(at)}px)` }}><circle r="17" /><circle r="8" /></g>
        </svg>
        <input type="range" min={FROM} max={TO} value={at} aria-label="Time of day" aria-valuetext={`${time}, ${phase(at)}`} onChange={(e) => setDial(Number(e.target.value))} />
      </div>
    </div>
  )
}
