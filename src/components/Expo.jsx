import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CITIES, EXPO } from '../data/site'

const R = 200
const spot = ({ az, el }) => {
  const r = ((90 - el) / 90) * R
  const a = (az * Math.PI) / 180
  return [Math.sin(a) * r, -Math.cos(a) * r]
}
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
const wind = (az) => WINDS[Math.round(az / 45) % 8]
const clock = (time, zone) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(time)
const day = (time, zone) => {
  const f = (t) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: zone }).format(t)
  return f(time) === f(Date.now()) ? 'today' : f(time)
}
const minutes = (p) => { const n = Math.max(1, Math.round((p.end - p.start) / 60000)); return n === 1 ? 'about a minute' : `${n} minutes` }
const place = (n) => `${Math.abs(n.lat).toFixed(1)}° ${n.lat < 0 ? 'south' : 'north'}, ${Math.abs(n.lon).toFixed(1)}° ${n.lon < 0 ? 'west' : 'east'}`

export default function Expo() {
  const root = useRef(null)
  const [station, setStation] = useState(null)
  const [failed, setFailed] = useState(false)
  const [pick, setPick] = useState(0)
  const [tick, setTick] = useState(() => Date.now())

  const load = useCallback(() => {
    setFailed(false)
    import('../data/passes').then((m) => m.loadStation()).then(setStation).catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    let timer = 0
    const seen = new IntersectionObserver(([e]) => {
      clearInterval(timer)
      if (!e.isIntersecting) return
      if (!root.current.dataset.asked) { root.current.dataset.asked = '1'; load() }
      timer = setInterval(() => setTick(Date.now()), 1000)
    }, { rootMargin: '600px' })
    seen.observe(root.current)
    return () => { seen.disconnect(); clearInterval(timer) }
  }, [load])

  const city = CITIES[pick]
  const minute = Math.floor(tick / 60000)
  const passes = useMemo(() => station?.passes(CITIES[pick], minute * 60000) ?? [], [station, pick, minute])
  const next = passes[0]
  const now = station?.now(tick)
  const above = station?.look(city, tick)
  const arc = next && `M${next.path.map((p) => spot(p).map((v) => v.toFixed(1)).join(' ')).join('L')}`

  return (
    <section className="wrap expo" id="expo" data-build ref={root} aria-labelledby="expo-h">
      <div className="expo__text">
        <h2 id="expo-h" data-l="type">Space Expo</h2>
        <p data-l="type">My satellite pass predictor. It takes live orbit data and works out when the International Space Station will cross your sky.</p>
        <p className="expo__city" data-l="box">
          <label htmlFor="expo-city">Looking up from</label>
          <select id="expo-city" value={pick} onChange={(e) => setPick(Number(e.target.value))}>
            {CITIES.map((c, i) => <option key={c.name} value={i}>{c.name}</option>)}
          </select>
        </p>
        <div className="expo__next" data-l="box" aria-live="polite">
          {next && (
            <>
              <strong>{clock(next.start, city.zone)}</strong>
              <span>{day(next.start, city.zone)}, for {minutes(next)}. Face {wind(next.path[0].az)}; it climbs to {Math.round(next.peak.el)}° and leaves to the {wind(next.path.at(-1).az)}.</span>
            </>
          )}
          {station && !next && <span>No pass over {city.name} in the next 48 hours.</span>}
          {!station && !failed && <span>Fetching the station’s orbit</span>}
          {failed && <span>Couldn’t reach the live orbit data. <button type="button" className="link" onClick={load}>Try again</button></span>}
        </div>
        {passes.length > 1 && <p className="expo__later">Then {passes.slice(1).map((p) => `${clock(p.start, city.zone)} ${day(p.start, city.zone)}`).join(' and ')}. Times are local to {city.name}, from orbit data measured {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(station.measured)}.</p>}
        <p className="project__stack" data-l="type">Python, Skyfield, Streamlit</p>
        <p className="project__links"><a className="link" href={EXPO.href} target="_blank" rel="noreferrer" data-l="type" aria-label="Space Expo: Source">Source</a></p>
      </div>
      <figure className="dome" data-l="box">
        <svg viewBox="-250 -250 500 500" aria-hidden="true">
          <circle className="dome__sky" r={R} />
          <circle r={R * 2 / 3} /><circle r={R / 3} />
          <path d={`M0 ${-R}V${R}M${-R} 0H${R}`} />
          {[['North', 0, -216], ['South', 0, 230], ['East', 228, 5], ['West', -228, 5]].map(([t, x, y]) => <text key={t} x={x} y={y} textAnchor="middle">{t}</text>)}
          {next && (
            <g key={`${pick}-${next.path[0].time}`}>
              <path className="dome__arc" d={arc} pathLength="1" />
              <circle className="dome__iss" r="8" style={{ offsetPath: `path("${arc}")` }} />
            </g>
          )}
          {above?.el > 0 && <circle className="dome__now" r="10" cx={spot(above)[0]} cy={spot(above)[1]} />}
        </svg>
        <figcaption>
          {now ? `Right now it’s over ${place(now)}, ${Math.round(now.height)} km up, moving at ${now.speed.toFixed(2)} km/s.` : 'The whole sky, as seen lying on your back.'}
        </figcaption>
      </figure>
    </section>
  )
}
