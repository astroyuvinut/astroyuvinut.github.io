const wide = [
  { sel: '#top', at: 0, h: 0.009, pitch: 6, head: 0, sun: 3.1, expo: 0.31, x: 0.12, y: -0.16, left: 0.3, foot: 0.8 },
  { sel: '#sign', at: 0, h: 0.03, pitch: 11, head: 0, sun: 3.3, expo: 0.23, x: 0, y: -0.3 },
  { sel: '#sign', at: 1, h: 0.2, pitch: 3, head: 0, sun: 3.7, expo: 0.23, x: 0, y: -0.3 },
  { sel: '#work', at: 0, h: 0.72, pitch: -20, head: 0, sun: 4, expo: 0.34, x: 0.3, y: 0, left: 0.72 },
  { sel: '#work', at: 1, h: 0.86, pitch: -23, head: 0, sun: 6, expo: 0.3, x: 0.3, y: 0, left: 0.72 },
  { sel: '#projects', at: 0, h: 5.2, pitch: -4, head: 8, sun: 7, expo: 0.24, x: 0, y: 0.1, left: 0.45 },
  { sel: '#projects', at: 1, h: 12, pitch: -5, head: 22, sun: 9, expo: 0.21, x: 0, y: 0.1, left: 0.62 },
  { sel: '#reelrag', at: 0, h: 34, pitch: -6, head: 34, sun: 10, expo: 0.2, x: 0, y: 0, left: 0.45 },
  { sel: '#expo', at: 0, h: 418, pitch: -17, head: 48, sun: 9, expo: 0.14, x: 0, y: 0, left: 0.35 },
  { sel: '#more', at: 0, h: 640, pitch: -21, head: 56, sun: 8, expo: 0.115, x: 0, y: 0.1, left: 0.3 },
  { sel: '#more', at: 1, h: 1300, pitch: -34, head: 66, sun: 7, expo: 0.125, x: 0, y: 0.3, left: 0.4 },
  { sel: '#akasha', at: 0, h: 7600, pitch: -80, head: 90, sun: 7, expo: 0.4, x: 0.46, y: -0.1, left: 0.4 },
  { sel: '#akasha', at: 1, h: 9200, pitch: -84, head: 90, sun: 12, expo: 0.4, x: 0.46, y: -0.04, left: 0.4 },
  { sel: '#superposed', at: 0, h: 150000, pitch: -90, head: 90, sun: 20, expo: 0.5, x: 0.74, y: 0.6 },
  { sel: '#about', at: 0, h: 384400, pitch: -90, head: 90, sun: 30, expo: 0.5, x: 0.74, y: 0.6 },
  { sel: '#about', at: 1, h: 4e6, pitch: -88, head: 90, sun: 40, expo: 0.62, x: 0.62, y: 0.52 },
  { sel: '#contact', at: 0, h: 1.496e8, pitch: -40, head: 90, sun: 40, expo: 0.62, x: 0.62, y: 0.52, limb: 1 },
]
const narrow = {
  0: { x: 0.42, y: 0.2, pitch: 7, foot: 0.86, left: 0.1 },
  3: { x: 0, y: -0.42, h: 0.95, pitch: -20, left: 1 },
  4: { x: 0, y: -0.42, h: 1.05, pitch: -22, left: 1 },
  11: { x: 0.1, y: 0.56, h: 19000, left: 0.1 },
  12: { x: 0.1, y: 0.6, h: 21000, left: 1 },
}

export function readPath() {
  const tall = innerWidth / innerHeight < 0.9
  return wide.map((k, i) => {
    const el = document.querySelector(k.sel)
    if (!el) return null
    const r = el.getBoundingClientRect()
    const top = r.top + scrollY
    return { limb: 0, left: 0, foot: 0, ...k, ...(tall ? narrow[i] : null), lh: Math.log((tall && narrow[i]?.h) || k.h), pos: top + k.at * Math.max(0, r.height - innerHeight) }
  }).filter(Boolean)
}

export function sample(keys, y) {
  let i = 0
  while (i < keys.length - 2 && y > keys[i + 1].pos) i++
  const a = keys[i]
  const b = keys[i + 1]
  const f = Math.min(1, Math.max(0, (y - a.pos) / Math.max(1, b.pos - a.pos)))
  const s = f * f * (3 - 2 * f)
  const mix = (n, k = s) => a[n] + (b[n] - a[n]) * k
  return { h: Math.exp(mix('lh')), pitch: mix('pitch'), head: mix('head'), sun: mix('sun'), expo: mix('expo'), x: mix('x'), y: mix('y'), left: mix('left'), foot: mix('foot'), limb: mix('limb', f) }
}

const PLACES = [
  [0.1, 'Bay of Bengal, sunrise'], [1.15, 'Over the block city'], [2.75, 'In the clouds'], [9, 'Above the clouds'],
  [13, 'Where airliners cruise'], [50, 'Stratosphere'], [100, 'Mesosphere'], [160, 'Past the edge of space'],
  [395, 'Low Earth orbit'], [440, 'Where the space station flies'], [2000, 'Low Earth orbit'], [35786, 'Medium Earth orbit'], [300000, 'High Earth orbit'],
  [900000, 'As far as the Moon'], [1.2e8, 'On the way to the Sun'], [Infinity, 'The Sun'],
]
export function describe(h) {
  const place = PLACES.find(([top]) => h < top)[1]
  if (h < 1) return [`${Math.round(h * 1000)} m`, place]
  if (h < 10) return [`${h.toFixed(1)} km`, place]
  if (h < 1e6) return [`${Math.round(h).toLocaleString('en')} km`, place]
  return [`${(h / 1e6).toFixed(1)} million km`, place]
}
