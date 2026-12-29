export const DOCK = { x: 0, y: 50 }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export function routeDistance(stops) {
  let cur = DOCK
  let sum = 0
  stops.forEach((s) => { sum += dist(cur, s); cur = s })
  return sum + dist(cur, DOCK)
}

export function bestRoute(stops) {
  const left = [...stops]
  let route = []
  let cur = DOCK
  while (left.length) {
    let at = 0
    left.forEach((s, i) => { if (dist(cur, s) < dist(cur, left[at])) at = i })
    cur = left.splice(at, 1)[0]
    route.push(cur)
  }
  let improved = true
  while (improved) {
    improved = false
    for (let i = 0; i < route.length - 1; i++) {
      for (let j = i + 1; j < route.length; j++) {
        const next = [...route.slice(0, i), ...route.slice(i, j + 1).reverse(), ...route.slice(j + 1)]
        if (routeDistance(next) < routeDistance(route) - 1e-9) { route = next; improved = true }
      }
    }
  }
  return route
}
