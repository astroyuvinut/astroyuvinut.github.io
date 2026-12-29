import gsap from 'gsap'
import { cue } from '../sound/sound'
import { beginDawn, dawn, endDawn, stepDawn } from '../world/dawn'

const canHighlight = typeof CSS !== 'undefined' && 'highlights' in CSS
const sleep = (s) => new Promise((r) => gsap.delayedCall(s, r))
const pageRect = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }
}

function textNodes(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const list = []
  let total = 0
  while (walk.nextNode()) {
    list.push({ node: walk.currentNode, from: total })
    total += walk.currentNode.length
  }
  return { list, total }
}

export function createCrew({ stage, blueprint, onChange }) {
  const small = innerWidth < 760
  const size = small ? 8 : 18
  const untyped = canHighlight ? new Highlight() : null
  if (untyped) CSS.highlights.set('untyped', untyped)

  const layers = () => [...document.querySelectorAll('[data-l]')]
  const total = layers().length
  const agents = Array.from({ length: size }, (_, i) => {
    const el = document.createElement('i')
    el.className = 'agent'
    el.innerHTML = '<svg viewBox="0 0 16 18" aria-hidden="true"><path d="M1 1l13 8.2-6 1.2-3.4 5.6z"/></svg>'
    stage.appendChild(el)
    return { el, i, x: innerWidth / 2, y: scrollY + innerHeight / 2, busy: false, seed: Math.random() * 100, set: gsap.quickSetter(el, 'css') }
  })

  const ropes = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  ropes.setAttribute('class', 'ropes')
  const rope = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  ropes.appendChild(rope)
  stage.prepend(ropes)

  const pointer = { x: -999, y: -999 }
  const groups = new Map()
  let phase = 'orbit'
  let run = 0
  let startedAt = 0
  let lastCheck = 0
  let dead = false

  const report = () => {
    const done = document.querySelectorAll('[data-l][data-built]').length
    onChange({ phase, done, total, size, seconds: (performance.now() - startedAt) / 1000 })
  }

  const finishLayer = (el) => el.setAttribute('data-built', '')

  function finishGroup(group) {
    group.querySelectorAll('[data-l]:not([data-built])').forEach(finishLayer)
    if (group.matches('[data-l]')) finishLayer(group)
    if (groups.get(group) !== 'done') {
      groups.set(group, 'done')
      group.dispatchEvent(new CustomEvent('built', { detail: { live: false } }))
    }
  }

  const move = (a, x, y, duration, ease = 'power3.inOut') =>
    new Promise((r) => gsap.to(a, { x, y, duration, ease, overwrite: true, onComplete: r, onInterrupt: r }))

  function type(el, a, box) {
    const { list, total: chars } = textNodes(el)
    if (!untyped || !chars) return gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.35, clearProps: 'opacity', onStart: () => finishLayer(el) }).then()
    const last = list[list.length - 1].node
    let range = null
    const at = (n) => {
      const spot = [...list].reverse().find((t) => t.from <= n) || list[0]
      const offset = Math.min(n - spot.from, spot.node.length)
      const next = document.createRange()
      next.setStart(spot.node, offset)
      next.setEnd(last, last.length)
      if (range) untyped.delete(range)
      range = next
      untyped.add(range)
      const caret = document.createRange()
      caret.setStart(spot.node, offset)
      caret.setEnd(spot.node, Math.min(offset + 1, spot.node.length))
      const c = caret.getBoundingClientRect()
      if (c.width || c.height) { a.x = c.left + scrollX + 3; a.y = c.bottom + scrollY - 4 }
    }
    at(0)
    finishLayer(el)
    const state = { n: 0 }
    box.classList.add('is-typing')
    return gsap.to(state, {
      n: chars, duration: gsap.utils.clamp(0.25, 1.15, chars * 0.018), ease: 'none', overwrite: true,
      onUpdate: () => (el.isConnected ? at(Math.floor(state.n)) : null),
    }).then(() => { if (range) untyped.delete(range) })
  }

  function reveal(el, a, box) {
    const kind = el.dataset.l
    if (kind === 'type') return type(el, a, box)
    finishLayer(el)
    if (kind === 'image') {
      return gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'power2.inOut', clearProps: 'clipPath' }).then()
    }
    if (kind === 'sign') {
      return gsap.fromTo(el, { '--pen': 0 }, { '--pen': 1, duration: 2.6, ease: 'sine.inOut' }).then()
    }
    return gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none', clearProps: 'opacity' }).then()
  }

  async function work(a, el, token) {
    const r = pageRect(el)
    if (r.w < 2 || r.h < 2 || getComputedStyle(el).visibility === 'hidden') { finishLayer(el); return }
    const gap = Math.hypot(a.x - r.x, a.y - r.y)
    await move(a, r.x, r.y, gsap.utils.clamp(0.18, 0.55, gap / 1500))
    if (token !== run) return
    const box = document.createElement('div')
    box.className = 'sel'
    box.style.left = `${r.x}px`
    box.style.top = `${r.y}px`
    box.innerHTML = `<b></b><b></b><b></b><b></b><span>${Math.round(r.w)} × ${Math.round(r.h)}</span>`
    blueprint.appendChild(box)
    const draw = { duration: 0.32, ease: 'power2.inOut' }
    gsap.fromTo(box, { width: 0, height: 0 }, { width: r.w, height: r.h, ...draw })
    await move(a, r.x + r.w, r.y + r.h, draw.duration, draw.ease)
    if (token === run) {
      cue('tick', { pan: ((a.x - scrollX) / innerWidth) * 2 - 1 })
      await reveal(el, a, box)
      report()
    }
    gsap.to(box, { opacity: 0, duration: 0.3, onComplete: () => box.remove() })
  }

  async function buildGroup(group) {
    const token = run
    groups.set(group, 'live')
    const queue = [...group.querySelectorAll('[data-l]:not([data-built])')]
    if (group.matches('[data-l]:not([data-built])')) queue.unshift(group)
    const crew = async (a) => {
      a.busy = true
      while (queue.length && token === run) await work(a, queue.shift(), token)
      a.busy = false
    }
    const free = agents.filter((a) => !a.busy)
    const wanted = Math.min(queue.length, Math.max(1, Math.ceil(free.length * 0.75)))
    if (!free.length) { await sleep(0.2); if (token === run) return buildGroup(group); return }
    await Promise.all(free.slice(0, wanted).map((a, i) => sleep(i * 0.07).then(() => crew(a))))
    if (token !== run) return
    groups.set(group, 'done')
    group.dispatchEvent(new CustomEvent('built', { detail: { live: true } }))
    if ([...groups.values()].every((s) => s === 'done')) leave()
  }

  async function leave() {
    if (phase !== 'build') return
    phase = 'done'
    report()
    const token = run
    const bar = document.querySelector('.bar')?.getBoundingClientRect()
    const x = bar ? Math.min(bar.right + 16, innerWidth - 24) : innerWidth / 2
    const y = (bar ? bar.top : innerHeight) + scrollY
    await Promise.all(agents.map((a, i) => { a.busy = true; return move(a, x, y - i * 12, 0.7 + i * 0.03) }))
    if (token !== run) return
    gsap.to(agents.map((a) => a.el), { opacity: 0, duration: 0.25, stagger: 0.04 })
  }

  function check() {
    for (const [group, state] of groups) {
      if (state !== 'wait') continue
      const r = group.getBoundingClientRect()
      if (r.bottom < 0) finishGroup(group)
      else if (r.top < innerHeight * 0.82) buildGroup(group)
    }
    if (phase === 'build' && [...groups.values()].every((s) => s === 'done')) leave()
  }

  function tick(time, delta) {
    stepDawn(delta / 1000)
    let lines = ''
    const cx = innerWidth / 2
    const cy = innerHeight / 2
    for (const a of agents) {
      if (phase === 'orbit' && a.i === 0 && dawn.pen) {
        a.x = dawn.pen.x
        a.y = dawn.pen.y + scrollY
      } else if (phase === 'orbit') {
        const s = dawn.sun || { x: cx, y: cy, r: 12 }
        const ang = -Math.PI / 2 + ((a.i + 0.5) / size - 0.5) * 2.5
        const heave = Math.max(0, Math.sin(time * 3.1 + (a.i % 3) * 0.5)) ** 3
        const rad = (small ? 64 : 96) + (a.i % 3) * (small ? 16 : 26) + heave * 18
        a.x += (s.x + Math.cos(ang) * rad * 1.35 - a.x) * 0.14
        a.y += (s.y + scrollY + Math.sin(ang) * rad - a.y) * 0.14
        if (dawn.sun) {
          const x = a.x + 2
          const y = a.y - scrollY + 3
          const k = s.y > dawn.horizon && y < dawn.horizon ? (dawn.horizon - y) / (s.y - y) : 1 - (s.r + 3) / Math.max(s.r + 4, Math.hypot(s.x - x, s.y - y))
          lines += `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + (s.x - x) * k).toFixed(1)} ${(y + (s.y - y) * k).toFixed(1)}`
        }
      } else if (!a.busy) {
        const gx = cx + Math.sin(time * 0.23 + a.seed) * cx * 0.86
        const gy = cy + Math.cos(time * 0.19 + a.seed * 1.9) * cy * 0.8 + scrollY
        a.x += (gx - a.x) * 0.02
        a.y += (gy - a.y) * 0.035
        const dx = a.x - pointer.x
        const dy = a.y - scrollY - pointer.y
        const d = Math.hypot(dx, dy)
        if (d < 110 && d > 0) { a.x += (dx / d) * (110 - d) * 0.12; a.y += (dy / d) * (110 - d) * 0.12 }
      }
      const idle = phase === 'build' && !a.busy
      if (idle !== a.idle) { a.idle = idle; a.el.classList.toggle('is-idle', idle) }
      a.set({ x: a.x, y: a.y - scrollY })
    }
    if (lines !== rope.dataset.d) { rope.dataset.d = lines; rope.setAttribute('d', lines) }
    if (phase === 'build' && time - lastCheck > 0.12) { lastCheck = time; check() }
  }

  const onPointer = (e) => { pointer.x = e.clientX; pointer.y = e.clientY }
  const onFocus = (e) => { const g = e.target.closest?.('[data-build]'); if (g && groups.get(g) !== 'done') finishGroup(g) }

  async function start() {
    const token = ++run
    phase = 'orbit'
    startedAt = performance.now()
    blueprint.replaceChildren()
    untyped?.clear()
    groups.clear()
    document.querySelectorAll('[data-build]').forEach((g) => groups.set(g, 'wait'))
    layers().forEach((el) => el.removeAttribute('data-built'))
    document.documentElement.classList.add('is-building')
    agents.forEach((a) => { a.busy = false; gsap.killTweensOf(a); gsap.set(a.el, { opacity: 1 }) })
    report()
    document.documentElement.classList.add('is-dawn')
    await Promise.all([beginDawn(), document.fonts.ready])
    if (dead || token !== run) return
    document.documentElement.classList.remove('is-dawn')
    cue('sunrise')
    phase = 'build'
    report()
  }

  function skip() {
    run++
    endDawn(false)
    document.documentElement.classList.remove('is-dawn')
    blueprint.replaceChildren()
    untyped?.clear()
    agents.forEach((a) => gsap.killTweensOf(a))
    phase = 'build'
    document.querySelectorAll('[data-build]').forEach(finishGroup)
    leave()
  }

  async function lend(el, act) {
    const a = agents.find((x) => !x.busy)
    if (!a || phase === 'done') return
    a.busy = true
    const r = pageRect(el)
    await move(a, r.x + r.w / 2, r.y + r.h / 2, 0.6)
    gsap.fromTo(a.el.firstChild, { scale: 0.7 }, { scale: 1, duration: 0.25 })
    await act?.(() => { const n = pageRect(el); a.x = n.x + n.w / 2; a.y = n.y + n.h / 2 })
    a.busy = false
  }

  gsap.ticker.add(tick)
  addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('focusin', onFocus)

  return {
    start, skip, lend,
    destroy() {
      dead = true
      run++
      endDawn(false)
      ropes.remove()
      document.documentElement.classList.remove('is-dawn')
      gsap.ticker.remove(tick)
      removeEventListener('pointermove', onPointer)
      document.removeEventListener('focusin', onFocus)
      agents.forEach((a) => { gsap.killTweensOf(a); a.el.remove() })
      blueprint.replaceChildren()
      if (untyped) CSS.highlights.delete('untyped')
      document.documentElement.classList.remove('is-building')
    },
  }
}
