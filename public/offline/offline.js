(() => {
  const LINES = [
    ['From', 'Yuvaraju Bondada'],
    ['Work', 'AI engineer and researcher'],
    ['Building', 'Akasha, quantum-safe satellite links'],
    ['GitHub', 'github.com/astroyuvinut', 'https://github.com/astroyuvinut'],
    ['Résumé', 'Saved here, open it now', '/Yuvaraj-Resume.pdf'],
  ]
  const $ = (id) => document.getElementById(id)
  const lost = document.documentElement.dataset.kind === 'lost'
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas = $('sky')
  const c = canvas.getContext('2d')
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const mix = (a, b, k) => a + (b - a) * k

  if (lost) {
    document.title = 'Page not found | Yuvaraju Bondada'
    $('title').textContent = 'Wrong orbit'
    $('lead').textContent = 'There’s no page at this address, but a satellite is passing over. Keep your dish on it to pull down its message.'
    $('back').textContent = 'Go to the site'
  }

  const rows = LINES.map(([name, text, href]) => {
    const li = document.createElement('li')
    const s = document.createElement('span')
    const b = document.createElement('b')
    s.textContent = name
    li.append(s, b)
    $('message').append(li)
    return { li, b, text, href, done: false }
  })
  const total = LINES.reduce((n, l) => n + l[1].length, 0)
  const NOISE = '0123456789abcdef<>/=+*'
  const fuzz = () => NOISE[Math.floor(Math.random() * NOISE.length)]

  let w = 0
  let h = 0
  let stars = []
  let aim = -Math.PI / 2
  let want = aim
  let signal = 0
  let got = 0
  let light = 0
  let done = false
  let touched = false
  let time = 0
  let before = 0
  let typed = 0
  const keys = { left: false, right: false }

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2)
    w = innerWidth
    h = innerHeight
    canvas.width = w * d
    canvas.height = h * d
    c.setTransform(d, 0, 0, d, 0, 0)
    let s = 9
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
    stars = Array.from({ length: Math.round(w * h / 5200) }, () => [rnd() * w, rnd() * h * 0.8, rnd() ** 6 * 1.2 + 0.35, rnd() * 6])
  }
  const narrow = () => w < 760
  const sea = () => h * (narrow() ? 0.82 : 0.8)
  const base = () => ({ x: w * (narrow() ? 0.7 : 0.72), y: sea() - (narrow() ? 6 : 12), r: narrow() ? 34 : Math.min(92, h * 0.1) })
  function craft() {
    const b = base()
    const a = -Math.PI / 2 + Math.sin(time * 0.21) * 0.95 + Math.sin(time * 0.47 + 1) * 0.2
    const reach = narrow() ? h * 0.24 : Math.min(h * 0.56, w * 0.36)
    const p = { x: b.x + Math.cos(a) * reach, y: b.y - b.r * 1.5 + Math.sin(a) * reach }
    return { ...p, a }
  }

  function backdrop() {
    const y0 = sea()
    const g = c.createLinearGradient(0, 0, 0, y0)
    g.addColorStop(0, `rgb(${mix(4, 26, light)},${mix(7, 42, light)},${mix(20, 84, light)})`)
    g.addColorStop(0.62, `rgb(${mix(11, 92, light)},${mix(18, 72, light)},${mix(46, 108, light)})`)
    g.addColorStop(1, `rgb(${mix(34, 240, light)},${mix(34, 128, light)},${mix(66, 66, light)})`)
    c.fillStyle = g
    c.fillRect(0, 0, w, y0 + 1)
    c.fillStyle = '#fff'
    for (const [x, y, r, o] of stars) {
      c.globalAlpha = (0.35 + 0.35 * Math.sin(time * 1.4 + o)) * (1 - light * 0.9)
      c.beginPath()
      c.arc(x, y * (y0 / h), r, 0, 7)
      c.fill()
    }
    c.globalAlpha = 1
    if (light > 0) {
      const sx = w * 0.5
      const sy = y0 + 26 - light * 46
      const glow = c.createRadialGradient(sx, sy, 0, sx, sy, w * 0.34)
      glow.addColorStop(0, `rgba(255,190,110,${0.75 * light})`)
      glow.addColorStop(1, 'rgba(255,140,70,0)')
      c.save()
      c.beginPath()
      c.rect(0, 0, w, y0)
      c.clip()
      c.fillStyle = glow
      c.fillRect(0, 0, w, y0)
      c.fillStyle = '#fff0cf'
      c.beginPath()
      c.arc(sx, sy, 20, 0, 7)
      c.fill()
      c.restore()
    }
    const s = c.createLinearGradient(0, y0, 0, h)
    s.addColorStop(0, `rgb(${mix(16, 120, light)},${mix(22, 74, light)},${mix(46, 74, light)})`)
    s.addColorStop(1, '#04060f')
    c.fillStyle = s
    c.fillRect(0, y0, w, h - y0)
    for (let i = 0; i < 54; i++) {
      const k = i / 54
      const y = y0 + 3 + k * k * (h - y0)
      const x = w * 0.5 + Math.sin(i * 12.9 + time * 0.5) * (30 + k * w * 0.46)
      const l = (6 + k * 60) * (0.5 + 0.5 * Math.sin(i * 7.7 + time * 0.8))
      c.strokeStyle = `rgba(${mix(150, 255, light)},${mix(180, 196, light)},${mix(230, 120, light)},${0.1 + light * 0.3})`
      c.lineWidth = 1 + k * 1.4
      c.beginPath()
      c.moveTo(x - l / 2, y)
      c.lineTo(x + l / 2, y)
      c.stroke()
    }
  }

  function waves(sat, lock, b, hub) {
    const far = Math.hypot(w, h) * 0.62
    const tint = lock > 0.02 ? '255,150,90' : '120,170,255'
    const beam = c.createRadialGradient(hub.x, hub.y, b.r, hub.x, hub.y, far)
    beam.addColorStop(0, `rgba(${tint},${0.2 + lock * 0.34})`)
    beam.addColorStop(1, `rgba(${tint},0)`)
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(hub.x, hub.y)
    c.arc(hub.x, hub.y, far, aim - 0.075, aim + 0.075)
    c.closePath()
    c.fill()
    if (lock <= 0.02) return
    const dist = Math.hypot(sat.x - hub.x, sat.y - hub.y)
    c.strokeStyle = `rgba(255,214,170,${lock})`
    c.lineWidth = 2
    for (let i = 0; i < 6; i++) {
      const r = dist * (1 - ((time * 0.55 + i / 6) % 1))
      c.beginPath()
      c.arc(hub.x, hub.y, Math.max(1, r), sat.a - 0.05, sat.a + 0.05)
      c.stroke()
    }
  }

  function satellite(sat, lock) {
    const z = narrow() ? 0.72 : 1
    c.save()
    c.translate(sat.x, sat.y)
    c.rotate(Math.sin(time * 0.3) * 0.3)
    c.scale(z, z)
    c.fillStyle = '#3f74c4'
    c.fillRect(-46, -9, 32, 18)
    c.fillRect(14, -9, 32, 18)
    c.strokeStyle = '#a9c6f5'
    c.lineWidth = 1
    for (const x of [-46, -35.3, -24.6, 14, 24.6, 35.3]) c.strokeRect(x, -9, 10.7, 18)
    c.fillStyle = '#e9b765'
    c.fillRect(-10, -11, 20, 22)
    c.strokeStyle = '#f6eee4'
    c.beginPath()
    c.moveTo(-14, 0)
    c.lineTo(-10, 0)
    c.moveTo(10, 0)
    c.lineTo(14, 0)
    c.stroke()
    c.fillStyle = Math.sin(time * 5) > 0.3 ? '#ff5a1f' : '#5b2413'
    c.beginPath()
    c.arc(0, -15, 3, 0, 7)
    c.fill()
    c.restore()
    if (lock <= 0.02) return
    c.strokeStyle = `rgba(255,120,60,${lock})`
    c.lineWidth = 2
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + time * 0.6
      c.beginPath()
      c.arc(sat.x, sat.y, 62 * z, a, a + 0.7)
      c.stroke()
    }
  }

  function station(lock, b, hub) {
    const y0 = sea()
    const R = b.r
    c.fillStyle = '#02040a'
    c.beginPath()
    c.moveTo(b.x - R * 3.4, y0 + 8)
    c.quadraticCurveTo(b.x - R * 1.4, y0 - R * 0.26, b.x, y0 - R * 0.24)
    c.quadraticCurveTo(b.x + R * 1.8, y0 - R * 0.2, b.x + R * 4, y0 + 10)
    c.closePath()
    c.fill()
    c.strokeStyle = '#8290b3'
    c.lineWidth = Math.max(2, R * 0.045)
    c.lineJoin = 'round'
    c.beginPath()
    for (const k of [-1, 1]) { c.moveTo(b.x + k * R * 0.62, y0 - R * 0.18); c.lineTo(hub.x, hub.y) }
    c.moveTo(b.x - R * 0.36, b.y - R * 0.62)
    c.lineTo(b.x + R * 0.36, b.y - R * 0.62)
    c.stroke()
    c.save()
    c.translate(hub.x, hub.y)
    c.rotate(aim)
    const dish = c.createLinearGradient(0, -R, 0, R)
    dish.addColorStop(0, '#f1ece4')
    dish.addColorStop(1, '#6f7c9f')
    c.fillStyle = dish
    c.beginPath()
    c.moveTo(R * 0.42, -R)
    c.quadraticCurveTo(-R * 0.62, 0, R * 0.42, R)
    c.quadraticCurveTo(-R * 0.16, 0, R * 0.42, -R)
    c.fill()
    c.strokeStyle = '#c4cde3'
    c.lineWidth = Math.max(1.4, R * 0.03)
    c.beginPath()
    c.moveTo(R * 0.36, -R * 0.86)
    c.lineTo(R * 0.92, 0)
    c.lineTo(R * 0.36, R * 0.86)
    c.moveTo(-R * 0.06, 0)
    c.lineTo(R * 0.92, 0)
    c.stroke()
    c.fillStyle = lock > 0.02 ? '#ff5a1f' : '#8fa0c8'
    c.beginPath()
    c.arc(R * 0.92, 0, R * 0.09, 0, 7)
    c.fill()
    c.restore()
  }

  function text() {
    let left = Math.floor(got * total + 1e-6)
    rows.forEach((r) => {
      if (r.done) { left -= r.text.length; return }
      const n = clamp(left, 0, r.text.length)
      left -= n
      if (n < r.text.length) {
        r.b.textContent = r.text.slice(0, n) + [...r.text.slice(n)].map((x) => (x === ' ' ? ' ' : fuzz())).join('')
        return
      }
      r.done = true
      r.li.className = 'is-in'
      r.b.textContent = ''
      if (r.href) {
        const a = document.createElement('a')
        a.href = r.href
        a.textContent = r.text
        r.b.append(a)
      } else r.b.textContent = r.text
      blip()
    })
  }

  let said = ''
  function say(t) { if (t !== said) { said = t; $('state').textContent = t } }
  function finish() {
    if (done) return
    got = 1
    done = true
    text()
    $('reveal').hidden = true
    say('Message received')
  }

  function loop(now) {
    requestAnimationFrame(loop)
    const dt = Math.min(0.05, (now - before) / 1000)
    before = now
    if (document.hidden) return
    time += dt * (still ? 0.25 : 1)
    const sat = craft()
    if (keys.left) want -= dt * 1.3
    if (keys.right) want += dt * 1.3
    want = clamp(want, -Math.PI + 0.12, -0.12)
    aim += (want - aim) * (1 - Math.exp(-dt * 11))
    const hit = touched && Math.abs(aim - sat.a) < 0.12
    signal += ((hit ? 1 : 0) - signal) * (1 - Math.exp(-dt * (hit ? 7 : 4)))
    if (!done) {
      got = Math.min(1, got + (hit ? dt / 11 : 0))
      if (got >= 1) finish()
      else say(hit ? `Receiving, ${Math.floor(got * 100)}%` : got > 0 ? 'Signal lost, find it again' : 'Searching')
    }
    light += ((done ? 1 : got * 0.5) - light) * (1 - Math.exp(-dt * 0.9))
    typed += dt
    if (typed > (still ? 0.6 : 0.07)) { typed = 0; if (!done) text() }
    const b = base()
    const hub = { x: b.x, y: b.y - b.r * 1.5 }
    backdrop()
    waves(sat, signal, b, hub)
    satellite(sat, signal)
    station(signal, b, hub)
    hum(signal)
  }

  const point = (e) => {
    const b = base()
    touched = true
    const a = Math.atan2(e.clientY - (b.y - b.r * 1.5), e.clientX - b.x)
    want = a > 0 ? (a > Math.PI / 2 ? -Math.PI : 0) : a
  }
  canvas.addEventListener('pointermove', point)
  canvas.addEventListener('pointerdown', point)
  const key = (down) => (e) => {
    const side = { ArrowLeft: 'left', ArrowRight: 'right' }[e.key]
    if (!side) return
    keys[side] = down
    if (down) { touched = true; e.preventDefault() }
  }
  addEventListener('keydown', key(true))
  addEventListener('keyup', key(false))
  addEventListener('resize', size)

  let ctx = null
  let hiss = null
  let tone = null
  let loud = false
  function hum(k) {
    if (!loud) return
    hiss.gain.setTargetAtTime(done ? 0.004 : 0.05 * (1 - k * 0.85), ctx.currentTime, 0.08)
    tone.gain.setTargetAtTime(done ? 0 : 0.045 * k, ctx.currentTime, 0.08)
  }
  function blip() {
    if (!loud) return
    ;[660, 990].forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const t = ctx.currentTime + i * 0.09
      o.frequency.value = f
      g.gain.setValueAtTime(0.09, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      o.connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.5)
    })
  }
  function tune() {
    ctx = new AudioContext()
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = buffer.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.7 + 0.3 * Math.sin(i / 900))
    const n = ctx.createBufferSource()
    n.buffer = buffer
    n.loop = true
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1700
    f.Q.value = 0.5
    hiss = ctx.createGain()
    tone = ctx.createGain()
    hiss.gain.value = tone.gain.value = 0
    n.connect(f).connect(hiss).connect(ctx.destination)
    n.start()
    ;[440, 554.4].forEach((x) => { const o = ctx.createOscillator(); o.frequency.value = x; o.connect(tone); o.start() })
    tone.connect(ctx.destination)
  }
  $('sound').onclick = () => {
    loud = !loud
    $('sound').textContent = loud ? 'Sound on' : 'Sound off'
    $('sound').setAttribute('aria-pressed', loud)
    if (!ctx) tune()
    if (loud) ctx.resume()
    else ctx.suspend()
  }

  const reachable = () => fetch(`/offline/ping.txt?${Date.now()}`, { cache: 'no-store' }).then((r) => r.ok).catch(() => false)
  const home = () => { location.href = lost || location.pathname.includes('offline') ? '/' : location.pathname }
  $('back').onclick = async () => {
    if (lost) { location.href = '/'; return }
    $('back').textContent = 'Checking'
    if (await reachable()) home()
    else $('back').textContent = 'Still offline, try again'
  }
  async function online() {
    if (lost || !(await reachable())) return
    $('lead').textContent = 'You’re back online. The full site is ready when you are.'
    $('back').textContent = 'Open the site'
    if (!touched) setTimeout(home, 1200)
  }
  addEventListener('online', online)
  if (!lost) setInterval(() => { if (navigator.onLine && !document.hidden) online() }, 15000)
  $('reveal').onclick = finish
  if ('caches' in window && !lost) caches.match('/').then((r) => { $('saved').hidden = !r }).catch(() => {})

  size()
  text()
  requestAnimationFrame((t) => { before = t; loop(t) })
})()
