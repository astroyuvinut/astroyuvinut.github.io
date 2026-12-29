import * as THREE from 'three'
import dayUrl from '../assets/earth-day.webp'
import maskUrl from '../assets/earth-mask.webp'
import { AHEAD, createCity } from './city'
import { dial, toDegrees, REST } from './dial'
import { createLock } from './lock'
import { createName } from './name'
import { makeNoise } from './noise'
import { cue, follow } from '../sound/sound'
import { arrive, dawn } from './dawn'
import { describe, readPath, sample } from './path'
import { createSats } from './sats'
import { finish, quad, sky } from './sky.glsl'

const RAD = Math.PI / 180
const LAT = 17.69 * RAD
const LON = 83.3 * RAD
const SCALES = [1, 0.8, 0.64, 0.5, 0.4, 0.32]

export function createWorld({ canvas, sim, still, onAltitude, onHover }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.autoClear = false
  const touch = matchMedia('(pointer: coarse)').matches
  let level = touch ? 3 : 2

  const size = new THREE.Vector2()
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
  const noise = makeNoise()
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 255, 255]), 1, 1)
  blank.needsUpdate = true

  const cam = new THREE.Matrix3()
  const site = new THREE.Matrix3().set(
    Math.cos(LON), Math.sin(LON) * Math.cos(LAT), -Math.sin(LON) * Math.sin(LAT),
    0, Math.sin(LAT), Math.cos(LAT),
    -Math.sin(LON), Math.cos(LON) * Math.cos(LAT), -Math.cos(LON) * Math.sin(LAT),
  )
  const sun = new THREE.Vector3()
  const tan = new THREE.Vector2()
  const shift = new THREE.Vector2()
  const part = new THREE.Vector2(1, 1)
  const view = { uCam: { value: cam }, uTan: { value: tan }, uShift: { value: shift }, uTime: { value: 0 }, uNoise: { value: noise } }

  const skyMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: quad, fragmentShader: sky, depthTest: false, depthWrite: false,
    uniforms: { ...view, uSite: { value: site }, uSun: { value: sun }, uH: { value: 0.01 }, uMaps: { value: 0 }, uCover: { value: 0 }, uSteps: { value: touch ? 22 : 42 }, uDay: { value: blank }, uMask: { value: blank } },
  })
  const endMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: quad, fragmentShader: finish, depthTest: false, depthWrite: false,
    uniforms: { ...view, uSky: { value: target.texture }, uPart: { value: part }, uSize: { value: size }, uExpo: { value: 0.4 }, uStars: { value: 1 }, uLimb: { value: 0 }, uLeft: { value: 0 }, uFoot: { value: 0 }, uWide: { value: 1 }, uSoft: { value: 1 }, uHigh: { value: 0 } },
  })
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat)
  plane.frustumCulled = false
  const screen = new THREE.Scene().add(plane)

  const camera = new THREE.PerspectiveCamera()
  camera.matrixAutoUpdate = false
  const city = createCity(sim)
  const cityScene = new THREE.Scene().add(city.group)
  const sats = createSats()
  const name = createName(noise)
  const nameScene = new THREE.Scene().add(name.group)
  const lock = createLock(renderer)
  const satScene = new THREE.Scene().add(sats.group)

  let keys = []
  let raf = 0
  let before = performance.now()
  let time = still ? 40 : 0
  let maps = 0
  let gone = false
  let shown = ''
  let slow = 0
  let fast = 0
  let busy = 0
  let lastY = -1
  let skipped = 0
  let lean = 0
  let dirty = true
  let frames = 0
  let taken = 0
  const mouse = { x: 0, y: 0, on: false, tx: 0 }

  const loader = new THREE.TextureLoader()
  const load = (url) => loader.loadAsync(url).then((t) => {
    t.wrapS = THREE.ClampToEdgeWrapping
    t.minFilter = THREE.LinearFilter
    t.generateMipmaps = false
    t.anisotropy = 4
    return t
  })
  Promise.all([load(dayUrl), load(maskUrl)]).then(([day, mask]) => {
    if (gone) { day.dispose(); mask.dispose(); return }
    skyMat.uniforms.uDay.value = day
    skyMat.uniforms.uMask.value = mask
    maps = 1
    dirty = true
  }).catch(() => {}).finally(() => arrive('maps'))

  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 1.75))
    renderer.setSize(w, h, false)
    renderer.getDrawingBufferSize(size)
    target.setSize(w, h)
    const fov = (w / h < 0.9 ? 62 : 46) * RAD
    tan.set(Math.tan(fov / 2) * (w / h), Math.tan(fov / 2))
    camera.aspect = w / h
    keys = readPath()
    if (keys[0]) name.fit(keys[0], tan, renderer.getPixelRatio())
    dirty = true
  }

  function aim(s) {
    const p = s.pitch * RAD
    const g = s.head * RAD
    const f = [Math.cos(p) * Math.cos(g), Math.sin(p), Math.cos(p) * Math.sin(g)]
    const u = [-Math.sin(p) * Math.cos(g), Math.cos(p), -Math.sin(p) * Math.sin(g)]
    const r = [Math.sin(g), 0, -Math.cos(g)]
    cam.set(r[0], u[0], f[0], r[1], u[1], f[1], r[2], u[2], f[2])
    camera.matrixWorld.set(r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, -r[2], -u[2], f[2], 0, 0, 0, 0, 1)
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
    shift.set(s.x, s.y)
    const e = s.sun * RAD
    const south = 7 * RAD
    sun.set(Math.cos(e) * Math.cos(south), Math.sin(e), -Math.cos(e) * Math.sin(south))
  }

  function lens(near, far) {
    const p = camera.projectionMatrix
    p.set(1 / tan.x, 0, -shift.x, 0, 0, 1 / tan.y, -shift.y, 0, 0, 0, -(far + near) / (far - near), (-2 * far * near) / (far - near), 0, 0, -1, 0)
    camera.projectionMatrixInverse.copy(p).invert()
  }

  const haze = new THREE.Color()
  function draw(dt) {
    const s = sample(keys, scrollY)
    dial.now += (dial.at - dial.now) * (still ? 1 : 1 - Math.exp(-dt * 9))
    const near = 1 - THREE.MathUtils.smoothstep(s.h, 0.05, 0.5)
    const night = dawn.on ? 1 - dawn.p : 0
    if (near > 0) {
      const was = s.sun
      s.sun += toDegrees(dial.now - REST) * near
      s.expo += Math.max(0, was - s.sun) * 0.1
      s.expo /= 1 + Math.max(0, s.sun - was) * 0.045
    }
    if (night) {
      const k = 1 - (1 - night) ** 1.6
      s.sun -= k * 10.5
      s.expo += k * 1.2
      s.left *= 1 - k
      s.foot *= 1 - k * 0.6
    }
    mouse.tx += ((mouse.on ? mouse.x : 0) - mouse.tx) * Math.min(1, dt * 2)
    lean = mouse.tx
    s.head -= lean * 1.6 * Math.min(1, 3 / Math.max(s.h, 0.01))
    aim(s)
    const u = skyMat.uniforms
    u.uH.value = s.h
    u.uTime.value = time
    u.uMaps.value = maps
    u.uCover.value = THREE.MathUtils.smoothstep(s.h, 1.1, 5) * 0.115
    endMat.uniforms.uLeft.value = s.left
    endMat.uniforms.uSoft.value = 1 - THREE.MathUtils.smoothstep(s.h, 40, 90)
    endMat.uniforms.uHigh.value = s.h > 1.6 ? 1 : 0
    endMat.uniforms.uFoot.value = s.foot
    endMat.uniforms.uWide.value = camera.aspect < 0.9 ? 0 : 1
    endMat.uniforms.uExpo.value = s.expo
    endMat.uniforms.uLimb.value = s.limb
    endMat.uniforms.uStars.value = Math.min(1, Math.max(0, (s.h - 14) / 60)) + (s.h < 1 ? 0.35 + Math.min(1.5, Math.max(0, -s.sun) * 0.25) : 0)

    const scale = SCALES[level] * (s.h > 90 ? 1.6 : 1)
    const k = Math.min(1, scale)
    const w = Math.max(2, Math.round(target.width * k))
    const h = Math.max(2, Math.round(target.height * k))
    part.set(w / target.width, h / target.height)
    target.viewport.set(0, 0, w, h)
    target.scissor.set(0, 0, w, h)
    target.scissorTest = true
    plane.material = skyMat
    renderer.setRenderTarget(target)
    renderer.clear()
    if (s.h < 3e6) renderer.render(screen, flat)
    renderer.setRenderTarget(null)
    plane.material = endMat
    renderer.clear()
    renderer.render(screen, flat)

    let hover = null
    if (s.h < 1.7) {
      const e = Math.max(0, Math.min(1, s.sun / 8))
      haze.setRGB(0.32 + e * 0.1, 0.24 + e * 0.12, 0.26 + e * 0.16)
      city.group.position.set(AHEAD, -s.h, 0)
      city.group.updateMatrixWorld(true)
      city.shared.uSun.value.set(sun.x, sun.y + 0.35, -sun.z)
      city.shared.uHaze.value.copy(haze).multiplyScalar(0.8)
      city.shared.uExpo.value = 0.75
      city.shared.uFade.value = 1 - THREE.MathUtils.smoothstep(s.h, 1.15, 1.55)
      lens(0.02, 40)
      if (mouse.on && s.h > 0.3) city.pick(camera, mouse.x, mouse.y)
      else city.unpick()
      hover = city.update(still ? 1 : dt)
      renderer.clearDepth()
      renderer.render(cityScene, camera)
    }
    if (s.h < 0.6) {
      lens(0.02, 4)
      const tops = name.update(s, sun, dawn.on ? dawn.p : 1, time, dt, mouse, still, camera)
      const toY = (y) => (0.5 - y * 0.5) * canvas.clientHeight
      dawn.letters = tops.map((q) => ({ x: (q.x * 0.5 + 0.5) * canvas.clientWidth, y: toY(q.y) }))
      dawn.water = toY(name.water(camera))
      renderer.clearDepth()
      renderer.render(nameScene, camera)
    }
    onHover(hover, mouse)
    if (s.h < 0.05) {
      const e = cam.elements
      const f = sun.x * e[6] + sun.y * e[7] + sun.z * e[8]
      const px = (sun.x * e[0] + sun.y * e[1] + sun.z * e[2]) / f / tan.x + shift.x
      const py = (sun.x * e[3] + sun.y * e[4] + sun.z * e[5]) / f / tan.y + shift.y
      const tall = canvas.clientHeight
      dawn.sun = { x: (px * 0.5 + 0.5) * canvas.clientWidth, y: (0.5 - py * 0.5) * tall, r: 13 }
      dawn.degree = (tall / 2 / tan.y) * RAD
      if (dawn.on) arrive('frame')
    } else dawn.sun = null
    follow(s.h, s.limb)

    if (s.h > 900 && s.h < 120000) {
      const v = THREE.MathUtils.smoothstep(s.h, 2600, 6400) * (1 - THREE.MathUtils.smoothstep(s.h, 22000, 60000))
      if (v > 0.01) {
        sats.group.position.set(0, -(6371 + s.h) / 1000, 0)
        sats.group.updateMatrixWorld(true)
        sats.shared.uFade.value = v
        sats.shared.uSun.value.set(sun.x, sun.y + 0.25, -sun.z)
        lens(0.05, 200)
        sats.update(time, dt, size)
        renderer.clearDepth()
        renderer.render(satScene, camera)
      }
    }

    const view = document.getElementById('lock-view')
    const track = document.getElementById('lockup')
    if (view && track) {
      const t = track.getBoundingClientRect()
      if (t.top < innerHeight && t.bottom > 0) lock.draw(view.getBoundingClientRect(), Math.min(1, Math.max(0, -t.top / Math.max(1, t.height - innerHeight))), time, dt, mouse, still)
    }

    const text = describe(s.h)
    const key = text.join()
    if (key !== shown) { shown = key; onAltitude(text) }
    return s
  }

  function govern(ms) {
    if (ms > 200) return
    if (ms > 23) { slow++; fast = 0 } else if (ms < 17.5) { fast++; slow = Math.max(0, slow - 1) }
    if (slow > 14 && level < SCALES.length - 1) { level++; slow = 0; fast = 0; busy++ }
    if (fast > 240 && level > (busy > 1 ? 9 : 1)) { level--; fast = 0 }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop)
    const gap = Math.max(0, now - before)
    const y = scrollY
    const moving = y !== lastY
    if (document.hidden || !keys.length) { before = now; return }
    if (still) {
      if (moving || dial.now !== dial.at) frames = 0
      if (!moving && !dirty && frames++ > 90 && !sim.read().live && !mouse.on) { before = now; return }
    } else {
      const calm = !moving && !sim.read().live && y > (keys[5]?.pos ?? 0)
      if (calm && skipped++ < 1) return
      if (skipped < 1) govern(gap)
      skipped = 0
    }
    before = now
    lastY = y
    dirty = false
    const dt = Math.min(0.05, Math.max(0, gap / 1000))
    if (!still) time += dt
    const low = y < (keys[5]?.pos ?? 0)
    if (low) { if (!still) sim.idle(); sim.tick(Math.min(0.1, gap / 1000), sim.read().live ? 1 : 0.12); if (sim.taken !== taken) { taken = sim.taken; if (sim.read().live) cue('tower', { pan: 0.1 + Math.random() * 0.7 }) } }
    draw(dt)
  }

  const onPointer = (e) => {
    if (e.pointerType === 'touch') return
    mouse.x = (e.clientX / innerWidth) * 2 - 1
    mouse.y = 1 - (e.clientY / innerHeight) * 2
    mouse.px = e.clientX
    mouse.py = e.clientY
    mouse.on = true
  }
  const onLeave = () => { mouse.on = false }
  const watch = new ResizeObserver(resize)
  watch.observe(canvas)
  watch.observe(document.body)
  addEventListener('pointermove', onPointer, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  resize()
  if (still) { for (let i = 0; i < 12; i++) sim.idle(); for (let i = 0; i < 60; i++) sim.tick(0.05, 0.3) }
  raf = requestAnimationFrame(loop)

  return {
    sats,
    poke(px, py) { if (scrollY < innerHeight * 0.6 && !dawn.on) { lens(0.02, 4); name.poke((px / canvas.clientWidth) * 2 - 1, 1 - (py / canvas.clientHeight) * 2, camera) } },
    get quality() { return SCALES[level] },
    destroy() {
      gone = true
      cancelAnimationFrame(raf)
      watch.disconnect()
      removeEventListener('pointermove', onPointer)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      city.dispose()
      sats.dispose()
      name.dispose()
      lock.dispose()
      noise.dispose()
      target.dispose()
      skyMat.dispose()
      endMat.dispose()
      renderer.dispose()
    },
  }
}
