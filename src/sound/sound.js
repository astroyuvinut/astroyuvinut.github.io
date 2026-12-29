const files = import.meta.glob('../assets/sound/*.mp3', { eager: true, query: '?url', import: 'default' })
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const band = (h, a, b, c, d) => {
  const x = Math.log10(Math.max(0.001, h))
  return clamp((x - a) / (b - a)) * (1 - clamp((x - c) / (d - c)))
}

let ctx = null
let master = null
let hall = null
let bed = null
let on = false
const clips = {}
const last = {}
const heard = new Set()

function noise(seconds, soft) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const d = buffer.getChannelData(0)
  let low = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    low = low * soft + w * (1 - soft)
    d[i] = low * (1 + soft * 5)
  }
  const fade = Math.floor(ctx.sampleRate * 0.5)
  for (let i = 0; i < fade; i++) {
    const k = i / fade
    d[i] = d[i] * k + d[d.length - fade + i] * (1 - k)
  }
  const node = ctx.createBufferSource()
  node.buffer = buffer
  node.loop = true
  node.loopEnd = seconds - 0.5
  node.start()
  return node
}

const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }
function sway(target, speed, depth) {
  const o = ctx.createOscillator()
  o.frequency.value = speed
  const g = ctx.createGain()
  g.gain.value = depth
  o.connect(g).connect(target)
  o.start()
}

function layers() {
  const sea = gain(0, master)
  const swell = gain(0.6, sea)
  sway(swell.gain, 0.09, 0.26)
  sway(swell.gain, 0.063, 0.16)
  noise(9, 0.97).connect(filter('lowpass', 520, 0.4, swell))
  const foam = gain(0.05, sea)
  sway(foam.gain, 0.09, 0.045)
  noise(7, 0.2).connect(filter('bandpass', 2600, 0.5, foam))

  const wind = gain(0, master)
  const gust = filter('bandpass', 480, 1.1, wind)
  sway(gust.frequency, 0.13, 190)
  sway(gust.frequency, 0.047, 120)
  noise(8, 0.9).connect(gust)

  const space = gain(0, master)
  const dark = filter('lowpass', 420, 0.6, space)
  sway(dark.frequency, 0.04, 180)
  ;[[55, 0.5], [82.6, 0.34], [110.3, 0.22], [164.6, 0.12], [220.9, 0.06]].forEach(([f, v], i) => {
    const o = ctx.createOscillator()
    o.type = i > 2 ? 'sine' : 'triangle'
    o.frequency.value = f
    const g = gain(v * 0.7, dark)
    sway(g.gain, 0.05 + i * 0.017, v * 0.3)
    o.connect(g)
    o.start()
  })

  const sun = gain(0, master)
  noise(6, 0.985).connect(filter('lowpass', 130, 0.7, sun))
  return { sea, wind, space, sun }
}

async function wake() {
  ctx = new AudioContext()
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -14
  limit.ratio.value = 6
  limit.connect(ctx.destination)
  master = gain(0, limit)
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = tail.getChannelData(c)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2
  }
  hall = ctx.createConvolver()
  hall.buffer = tail
  hall.connect(gain(0.35, master))
  bed = layers()
  await Promise.all(Object.entries(files).map(async ([path, url]) => {
    const name = path.split('/').pop().replace('.mp3', '')
    const data = await (await fetch(url)).arrayBuffer()
    clips[name] = await ctx.decodeAudioData(data)
  })).catch(() => {})
}

function play(name, { rate = 1, level = 0.5, pan = 0, wait = 0, wet = 0 } = {}) {
  const buffer = clips[name]
  if (!buffer) return
  const n = ctx.createBufferSource()
  n.buffer = buffer
  n.playbackRate.value = rate
  const g = ctx.createGain()
  g.gain.value = level
  const p = ctx.createStereoPanner()
  p.pan.value = clamp(pan, -0.9, 0.9)
  n.connect(g).connect(p).connect(master)
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; p.connect(w).connect(hall) }
  n.start(ctx.currentTime + wait)
}

function bell(f, { level = 0.12, wait = 0, pan = 0, long = 1.6, type = 'sine' } = {}) {
  const t = ctx.currentTime + wait
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  p.connect(master)
  p.connect(hall)
  ;[[1, 1], [2.01, 0.35], [3.02, 0.12]].forEach(([m, v]) => {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = f * m
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level * v, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + long / m)
    o.connect(g).connect(p)
    o.start(t)
    o.stop(t + long)
  })
}

function gush(pan, level, long) {
  const n = ctx.createBufferSource()
  const size = Math.floor(ctx.sampleRate * long)
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate)
  const d = buffer.getChannelData(0)
  for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 2.4
  n.buffer = buffer
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.setValueAtTime(2600, ctx.currentTime)
  f.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + long)
  const g = ctx.createGain()
  g.gain.value = level
  const p = ctx.createStereoPanner()
  p.pan.value = clamp(pan, -0.9, 0.9)
  n.connect(f).connect(g).connect(p).connect(master)
  n.start()
}

const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5]
const cues = {
  tick: ({ pan }) => play('toggle', { level: 0.16, rate: 1.3 + Math.random() * 0.4, pan }),
  press: () => play('place-b', { level: 0.5, rate: 0.9 }),
  drop: ({ pan }) => play('place-c', { level: 0.6, rate: 0.8, pan }),
  tower: ({ pan }) => play(`place-${'abcd'[Math.floor(Math.random() * 4)]}`, { level: 0.3, rate: 0.75 + Math.random() * 0.6, pan }),
  splash: ({ pan }) => { gush(pan, 0.5, 0.9); gush(pan, 0.22, 1.7) },
  done: () => { play('remove', { level: 0.35, rate: 0.8 }); [0, 2, 4].forEach((n, i) => bell(SCALE[n], { level: 0.07, wait: i * 0.09 })) },
  sunrise: () => [0, 2, 4, 5, 7].forEach((n, i) => bell(SCALE[n] / 2, { level: 0.11, wait: i * 0.16, long: 3.2, pan: (i - 2) * 0.25 })),
  crack: () => { play('crack1', { level: 0.5, rate: 0.7, pan: 0.25, wet: 0.4 }); play('crack2', { level: 0.4, rate: 0.55, pan: 0.35, wait: 0.12, wet: 0.4 }) },
  shatter: () => {
    play('slam', { level: 0.95, rate: 0.55, pan: 0.2, wet: 0.7 })
    play('break1', { level: 0.75, rate: 0.72, pan: 0.05, wet: 0.6 })
    play('break2', { level: 0.6, rate: 0.6, pan: 0.45, wait: 0.05, wet: 0.6 })
    play('fall', { level: 0.45, rate: 0.7, pan: 0.3, wait: 0.35, wet: 0.7 })
  },
  lattice: ({ n }) => bell(SCALE[n % SCALE.length], { level: 0.07, long: 1.4, pan: 0.2 + (n % 3) * 0.12 }),
  latch: () => { play('open', { level: 0.45, rate: 1.1, pan: 0.3, wet: 0.5 }); bell(523.25, { level: 0.1, long: 2.8, pan: 0.3 }); bell(783.99, { level: 0.08, wait: 0.08, long: 2.8, pan: 0.3 }) },
  attack: () => [0, 0.2, 0.4].forEach((w) => { bell(116.5, { level: 0.16, wait: w, long: 0.7, type: 'sawtooth' }); bell(123.5, { level: 0.12, wait: w, long: 0.7, type: 'sawtooth' }) }),
  safe: () => [0, 2, 4, 7].forEach((n, i) => bell(SCALE[n], { level: 0.09, wait: i * 0.08, long: 2.2 })),
}
const GAP = { tick: 0.05, tower: 0.045, lattice: 0.05 }

export function cue(name, about = {}) {
  if (!on || !ctx) return
  const t = ctx.currentTime
  if (t - (last[name] ?? -9) < (GAP[name] ?? 0.08)) return
  last[name] = t
  cues[name]({ pan: 0, n: 0, ...about })
}

export function follow(h, limb) {
  if (!on || !bed) return
  const t = ctx.currentTime
  if (t - (last.bed ?? -9) < 0.1) return
  last.bed = t
  const set = (g, v) => g.gain.setTargetAtTime(v, t, 0.5)
  set(bed.sea, 0.5 * (1 - clamp((Math.log10(Math.max(0.001, h)) + 1.2) / 1.7) ** 1.5))
  set(bed.wind, 0.26 * band(h, -1, 0.7, 1.4, 2.3))
  set(bed.space, 0.2 * band(h, 1.7, 3.2, 9, 10) * (1 - limb))
  set(bed.sun, 0.42 * clamp(limb * 1.4))
}

export const isOn = () => on
export function listen(fn) { heard.add(fn); return () => heard.delete(fn) }

export async function toggle() {
  on = !on
  heard.forEach((fn) => fn(on))
  if (on) {
    if (!ctx) { const ready = wake(); ctx.resume(); await ready } else await ctx.resume()
    if (!on) return
    last.bed = -9
    master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.25)
    cue('press')
  } else if (master) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
    setTimeout(() => { if (!on) ctx.suspend() }, 500)
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!on || !ctx) return
    if (document.hidden) ctx.suspend()
    else ctx.resume()
  })
}
