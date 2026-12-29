import { sunrise } from './dawn'

export const RISE = sunrise()
export const REST = 18
export const FROM = -50
export const TO = 170
const PACE = 0.215
const heard = new Set()
export const dial = { at: REST, now: REST, moved: false }

export const clock = (m) => { const t = Math.floor(RISE + m); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
export function setDial(m) {
  dial.at = Math.min(TO, Math.max(FROM, m))
  dial.moved = true
  heard.forEach((fn) => fn(dial.at))
}
export const watchDial = (fn) => { heard.add(fn); return () => heard.delete(fn) }
export const toMinutes = (degrees) => degrees / PACE
export const toDegrees = (minutes) => minutes * PACE
