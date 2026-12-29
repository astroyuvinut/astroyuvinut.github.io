export const COLS = 40
export const ROWS = 30
export const FLOORS = 16
const POOL = COLS * ROWS
const MAX = 64

const SPEED = {
  continuous: [[1, 169], [8, 171], [16, 158], [32, 143], [64, 146.5]],
  static: [[1, 18.6], [8, 18.5], [16, 18.5], [32, 18.4], [64, 17.3]],
}
const stepsPerSecond = (mode, running) => {
  const t = SPEED[mode]
  for (let i = 1; i < t.length; i++) {
    if (running <= t[i][0]) {
      const [a, va] = t[i - 1]
      const [b, vb] = t[i]
      return va + ((vb - va) * Math.max(0, running - a)) / (b - a)
    }
  }
  return t[t.length - 1][1]
}

export function createBatching() {
  const owner = new Int32Array(POOL).fill(-1)
  const fill = new Float32Array(POOL)
  const held = new Uint8Array(POOL)
  const free = []
  let requests = []
  let waiting = []
  let running = []
  let mode = 'continuous'
  let carry = 0
  let serial = 0
  let job = null
  let last = null
  let seed = 7
  let taken = 0
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }

  const shuffle = () => {
    free.length = 0
    for (let i = 0; i < POOL; i++) free.push(i)
    for (let i = POOL - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [free[i], free[j]] = [free[j], free[i]] }
  }
  shuffle()

  const take = (r) => {
    const b = free.pop()
    if (b === undefined) return false
    taken++
    owner[b] = r.id
    held[b] = 1
    fill[b] = 0
    r.blocks.push(b)
    return true
  }
  const put = (r, n) => {
    for (let i = 0; i < n; i++) {
      const at = Math.floor(r.tokens / FLOORS)
      if (!r.blocks[at] && r.blocks[at] !== 0 && !take(r)) return
      fill[r.blocks[at]] = (r.tokens % FLOORS) + 1
      r.tokens++
    }
  }
  const release = (r) => {
    r.blocks.forEach((b) => { held[b] = 0; owner[b] = -1; fill[b] = 0; free.unshift(b) })
    r.gone = true
  }
  const make = (out, prompt = 24 + Math.floor(rnd() * 35)) => ({ id: serial++, prompt, out, made: 0, tokens: 0, blocks: [], hue: Math.floor(rnd() * 5) })

  const admit = () => {
    if (mode === 'static' && running.length) return
    while (waiting.length && running.length < MAX) {
      const r = waiting.shift()
      if (mode === 'static') for (let i = 0; i < Math.min(18, Math.ceil((r.prompt + 256) / FLOORS)); i++) take(r)
      put(r, r.prompt)
      running.push(r)
    }
  }

  const step = () => {
    admit()
    let made = 0
    for (const r of running) {
      if (r.made >= r.out) continue
      put(r, 1)
      r.made++
      made++
      if (r.made === r.out && r.job) r.job.finished++
    }
    if (mode === 'continuous') {
      running.forEach((r) => { if (r.made >= r.out) release(r) })
      running = running.filter((r) => !r.gone)
    } else if (running.every((r) => r.made >= r.out)) {
      running.forEach(release)
      running = []
    }
    if (job) job.tokens += made
  }

  const clear = () => {
    owner.fill(-1); fill.fill(0); held.fill(0); shuffle()
    requests = []; waiting = []; running = []; carry = 0; job = null
  }

  return {
    owner, fill, held,
    get mode() { return mode },
    get taken() { return taken },
    send(count, next = mode) {
      if (count > 1 || next !== mode || job?.count > 1) clear()
      mode = next
      if (count > 1) seed = 7
      job = { count, mode, time: 0, tokens: 0, finished: 0 }
      last = null
      for (let i = 0; i < count; i++) {
        const r = make(count === 1 ? 160 : 32 + Math.floor(rnd() * 225))
        r.job = job
        requests.push(r)
        waiting.push(r)
      }
    },
    idle() {
      if (job || running.length + waiting.length >= 14) return
      mode = 'continuous'
      waiting.push(make(120 + Math.floor(rnd() * 130)))
    },
    stop() { clear(); last = null },
    tick(dt, slow = 1) {
      if (!running.length && !waiting.length) { carry = 0; return }
      const rate = stepsPerSecond(mode, Math.max(1, Math.min(MAX, running.length || waiting.length))) * slow
      carry += dt * rate
      let n = Math.min(40, Math.floor(carry))
      carry -= n
      if (job) job.time += dt
      while (n-- > 0 && (running.length || waiting.length)) step()
      if (job && job.finished >= job.count) { last = { ...job }; job = null }
    },
    request(block) {
      const id = owner[block]
      const r = id < 0 ? null : running.find((x) => x.id === id)
      return r ? { id, tokens: r.tokens, blocks: r.blocks.length } : null
    },
    hueOf(id) { return running.find((x) => x.id === id)?.hue ?? 0 },
    running: () => running,
    read() {
      const now = job || last
      let used = 0
      let reserved = 0
      for (let i = 0; i < POOL; i++) if (held[i]) { used += fill[i]; reserved += FLOORS }
      return {
        mode, live: Boolean(job), running: running.length, waiting: waiting.length,
        time: now?.time || 0, tokens: now?.tokens || 0, finished: now?.finished || 0, count: now?.count || 0,
        waste: reserved ? 1 - used / reserved : 0,
      }
    },
  }
}
