const PARTS = { scene: 0.25, frame: 0.2, maps: 0.4, fonts: 0.15 }
const done = new Set()
let started = 0
let settle = null
export const dawn = { on: false, p: 1, sun: null, letters: null, water: 0, degree: 18 }

export const arrive = (part) => { done.add(part) }
export const arriveAll = () => Object.keys(PARTS).forEach(arrive)

export function beginDawn() {
  settle?.(false)
  dawn.on = true
  dawn.p = 0
  started = performance.now()
  document.fonts.ready.then(() => arrive('fonts'))
  return new Promise((r) => { settle = r })
}
export function endDawn(reached = true) {
  dawn.on = false
  dawn.p = 1
  settle?.(reached)
  settle = null
}
export function stepDawn(dt) {
  if (!dawn.on) return
  const waited = performance.now() - started
  const goal = waited > 8000 ? 1 : Object.entries(PARTS).reduce((s, [k, v]) => s + (done.has(k) ? v : 0), 0)
  dawn.p = Math.min(goal, dawn.p + Math.min(dt, 0.05) / 3.4)
  if (dawn.p > 0.999) endDawn()
}

export function sunrise(date = new Date()) {
  const lat = 17.69 * Math.PI / 180
  const day = Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5)
  const g = (2 * Math.PI / 365) * (day - 1)
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const tilt = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const turn = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(tilt)) - Math.tan(lat) * Math.tan(tilt)) * 180 / Math.PI
  return 720 - 4 * (83.3 + turn) - eq + 330
}
