import { twoline2satrec, propagate, gstime, eciToEcf, eciToGeodetic, ecfToLookAngles, degreesLat, degreesLong, degreesToRadians } from 'satellite.js'

const URL = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE'
const KEEP = 6 * 3600e3
const STALE = 14 * 864e5
const LEAST = 10
const DEG = 180 / Math.PI

const quiet = (act) => { try { return act() } catch { return null } }

async function read(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error('orbit data unavailable')
  const lines = (await res.text()).split('\n').map((l) => l.trim()).filter((l) => /^[12] /.test(l))
  if (lines.length !== 2) throw new Error('orbit data unreadable')
  return lines
}

const epoch = (line) => Date.UTC(2000 + Number(line.slice(18, 20)), 0, 1) + (Number(line.slice(20, 32)) - 1) * 864e5

async function elements() {
  const saved = quiet(() => JSON.parse(localStorage.getItem('iss-tle')))
  if (saved && Date.now() - saved.at < KEEP) return saved.lines
  try {
    const lines = await read(URL)
    quiet(() => localStorage.setItem('iss-tle', JSON.stringify({ at: Date.now(), lines })))
    return lines
  } catch {
    const lines = saved?.lines ?? await read('/iss.txt')
    if (Date.now() - epoch(lines[0]) > STALE) throw new Error('orbit data too old')
    return lines
  }
}

export async function loadStation() {
  const [a, b] = await elements()
  const rec = twoline2satrec(a, b)

  const look = (city, time) => {
    const date = new Date(time)
    const at = propagate(rec, date)
    if (!at?.position) return null
    const seen = ecfToLookAngles({ latitude: degreesToRadians(city.lat), longitude: degreesToRadians(city.lon), height: 0 }, eciToEcf(at.position, gstime(date)))
    return { time, az: seen.azimuth * DEG, el: seen.elevation * DEG }
  }

  return {
    measured: epoch(a),
    now(time = Date.now()) {
      const date = new Date(time)
      const at = propagate(rec, date)
      if (!at?.position) return null
      const g = eciToGeodetic(at.position, gstime(date))
      const v = at.velocity
      return { lat: degreesLat(g.latitude), lon: degreesLong(g.longitude), height: g.height, speed: Math.hypot(v.x, v.y, v.z) }
    },
    look,
    passes(city, from = Date.now(), hours = 48) {
      const found = []
      let open = null
      for (let t = from; t < from + hours * 3600e3 && found.length < 3; t += 20e3) {
        const s = look(city, t)
        if (!s) break
        if (s.el >= LEAST) {
          open ??= { path: [] }
          open.path.push(s)
        } else if (open) {
          const peak = open.path.reduce((m, p) => (p.el > m.el ? p : m))
          found.push({ start: open.path[0].time, end: t, peak, path: open.path })
          open = null
        }
      }
      return found
    },
  }
}

