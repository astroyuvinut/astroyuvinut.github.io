import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { cue } from '../sound/sound'
import glb from '../assets/superposed/lock.glb?url'
import data from '../assets/superposed/lock.json'

const clamp = (v) => Math.min(1, Math.max(0, v))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const out = (x) => 1 - (1 - clamp(x)) ** 3
const over = (x) => { const t = clamp(x) - 1; return 1 + 2.5 * t ** 3 + 1.5 * t ** 2 }

function studio(renderer) {
  const s = new THREE.Scene()
  const panel = (w, h, x, y, z, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  s.background = new THREE.Color(0.012, 0.016, 0.028)
  panel(2.4, 7, -7, 5, 5, '#ffe9d2', 13)
  panel(1.6, 9, 8, 2, -3, '#8fc3ff', 16)
  panel(8, 2, 0, 9, 0, '#dfe9ff', 6)
  panel(12, 7, -1.5, 4.5, 11, '#b9c6de', 0.62)
  panel(3, 1.4, 3, 1.5, 11, '#ffe2bd', 2.4)
  panel(9, 3, 0, -7, 6, '#7a93c4', 0.8)
  const make = new THREE.PMREMGenerator(renderer)
  const map = make.fromScene(s, 0.03).texture
  make.dispose()
  s.traverse((n) => { n.geometry?.dispose(); n.material?.dispose() })
  return map
}

export function createLock(renderer) {
  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const key = new THREE.DirectionalLight('#ffe6cf', 3)
  key.position.set(-3.6, 3.6, 3.4)
  const rim = new THREE.DirectionalLight('#9ec8ff', 2.6)
  rim.position.set(4, 1.5, -2)
  const heat = new THREE.PointLight('#ff6a1f', 0, 9, 1.6)
  scene.add(key, rim, heat)
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
  const root = new THREE.Group()
  scene.add(root)

  const metal = new THREE.MeshStandardMaterial({ color: '#98a0b0', metalness: 1, roughness: 0.34 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#cfd3da', metalness: 1, roughness: 0.15 })
  const brass = new THREE.MeshStandardMaterial({ color: '#e8b25a', metalness: 1, roughness: 0.25 })
  const hole = new THREE.MeshStandardMaterial({ color: '#010101', roughness: 0.6 })
  const glow = { value: 0 }
  const ember = new THREE.MeshStandardMaterial({ color: '#140a06', metalness: 0.2, roughness: 0.65 })
  ember.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRock; uniform float uGlow;
      float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 q = vRock * 7.; q += n3(q * .7) * 1.6;
      float fire = n3(q) * .55 + n3(q * 2.3) * .3 + n3(q * 5.1) * .15;
      vec3 lava = mix(vec3(.05, .004, 0.), vec3(1., .1, .008), smoothstep(.36, .58, fire));
      lava = mix(lava, vec3(1., .42, .07), smoothstep(.6, .82, fire));
      totalEmissiveRadiance += lava * uGlow;`)
  }
  const node = new THREE.MeshStandardMaterial({ color: '#dff6ff', emissive: '#4fd2ff', emissiveIntensity: 1.5, roughness: 0.3 })
  const strut = new THREE.MeshStandardMaterial({ color: '#8fc3d0', metalness: 0.9, roughness: 0.25, emissive: '#1a8fa6', emissiveIntensity: 0.55 })

  const count = data.nodes.length
  const nodes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), node, count)
  const rod = new THREE.CylinderGeometry(1, 1, 1, 8, 1)
  rod.translate(0, 0.5, 0)
  const struts = new THREE.InstancedMesh(rod, strut, data.edges.length)
  nodes.frustumCulled = struts.frustumCulled = false
  root.add(nodes, struts)

  const shards = []
  let shackle = null
  let plate = null
  let latticeKey = null
  let ready = false
  let gone = false
  new GLTFLoader().loadAsync(glb).then(({ scene: made }) => {
    if (gone) return
    const parts = []
    made.traverse((n) => parts.push(n))
    const dress = (n) => n.traverse((m) => {
      if (!m.isMesh) return
      const name = m.material.name
      m.material = { inner: ember, shackle: chrome, plate: brass, key: hole, node }[name] || metal
    })
    data.shards.forEach((s, i) => {
      const n = parts.find((p) => p.name === `shard${i}`)
      if (!n) return
      shards.push({ n, c: new THREE.Vector3(...s.c), dir: new THREE.Vector3(...s.dir), ax: new THREE.Vector3(...s.ax), d: s.d, sp: s.sp })
    })
    shackle = parts.find((p) => p.name === 'shackle')
    plate = parts.find((p) => p.name === 'plate')
    latticeKey = parts.find((p) => p.name === 'latticekey')
    ;[...shards.map((s) => s.n), shackle, plate, latticeKey].forEach((n) => { dress(n); root.add(n) })
    shackle.userData.home = shackle.position.clone()
    plate.userData.home = plate.position.clone()
    ready = true
  }).catch(() => {})

  const at = data.nodes.map(() => new THREE.Vector3())
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3()
  const size = new THREE.Vector3()
  const late = Math.max(...data.delay)
  let p = 0
  let turn = 0
  let tilt = 0

  function pose(time) {
    const crack = ss(0.1, 0.3, p)
    glow.value = crack * 1.55 * (1 - ss(0.52, 0.68, p) * 0.7) + (p > 0.1 ? Math.sin(time * 5) * 0.12 * crack : 0)
    heat.intensity = crack * 26 * (1 - ss(0.5, 0.66, p))
    for (const s of shards) {
      const e = out((p - 0.31 - s.d * 0.022) / 0.34)
      const f = e * 3.5 * s.sp
      s.n.position.copy(s.c).addScaledVector(s.dir, crack * 0.035 + f)
      s.n.position.y -= e * e * 0.7
      s.n.quaternion.setFromAxisAngle(s.ax, e * 3.4 * s.sp + e * time * 0.12)
      s.n.scale.setScalar(Math.max(0.0001, 1 - ss(0.5, 0.68, p)))
    }
    const lift = out((p - 0.34) / 0.32)
    shackle.position.copy(shackle.userData.home)
    shackle.position.y += lift * 2.6
    shackle.position.x += lift * 0.7
    shackle.rotation.set(lift * 0.5, 0, -lift * 1.1)
    const shrink = Math.max(0.0001, 1 - ss(0.52, 0.66, p))
    shackle.scale.setScalar(shrink)
    plate.position.copy(plate.userData.home)
    plate.position.z += lift * 2
    plate.position.y -= lift * 1.7
    plate.rotation.set(lift * 2.4, lift * 0.8, 0)
    plate.scale.setScalar(shrink)

    const build = clamp((p - 0.52) / 0.36) * (late + 0.62)
    const seen = build > 0
    nodes.visible = struts.visible = latticeKey.visible = seen
    if (!seen) return
    for (let i = 0; i < count; i++) {
      const x = (build - data.delay[i]) / 0.62
      const k = x <= 0 ? 0 : over(x)
      const a = data.from[i]
      const b = data.nodes[i]
      at[i].set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)
      const r = (0.034 + 0.028 * Math.exp(-Math.max(0, x - 0.8) * 4) * (x > 0.8 ? 1 : 0)) * ss(0, 0.25, build)
      nodes.setMatrixAt(i, m.makeScale(r, r, r).setPosition(at[i]))
    }
    data.edges.forEach(([a, b], i) => {
      const g = out((build - Math.max(data.delay[a], data.delay[b]) - 0.42) / 0.2)
      dir.subVectors(at[b], at[a])
      const len = dir.length()
      q.setFromUnitVectors(up, dir.divideScalar(len || 1))
      const w = g > 0 ? 0.0135 : 0
      struts.setMatrixAt(i, m.compose(at[a], q, size.set(w, Math.max(0.0001, len * g), w)))
    })
    nodes.instanceMatrix.needsUpdate = struts.instanceMatrix.needsUpdate = true
    latticeKey.scale.setScalar(Math.max(0.0001, over((p - 0.86) / 0.08)))
  }

  return {
    draw(rect, goal, time, dt, mouse, still) {
      if (!ready || rect.bottom < 0 || rect.top > innerHeight || rect.width < 2) return false
      const was = p
      p = still ? goal : p + (goal - p) * (1 - Math.exp(-dt * 7))
      const passed = (v) => was < v && p >= v
      if (passed(0.12)) cue('crack')
      if (passed(0.325)) cue('shatter')
      if (passed(0.92)) cue('latch')
      const note = Math.floor((p - 0.56) * 34)
      if (p > was && p > 0.56 && p < 0.88 && note !== Math.floor((was - 0.56) * 34)) cue('lattice', { n: note })
      turn += ((mouse.on ? mouse.x * 0.45 : 0) - turn) * Math.min(1, dt * 3)
      tilt += ((mouse.on ? -mouse.y * 0.16 : 0) - tilt) * Math.min(1, dt * 3)
      root.rotation.set(0.1 + tilt, -0.42 + p * 0.85 + turn + (still ? 0 : Math.sin(time * 0.35) * 0.07), 0)
      root.position.y = -0.42 + (still ? 0 : Math.sin(time * 0.6) * 0.03)
      pose(time)
      const w = innerWidth
      const h = renderer.domElement.clientHeight || innerHeight
      const far = 9.4 / Math.min(1, (rect.width / rect.height) * 1.02)
      const tall = (Math.tan(0.262) * h) / rect.height
      const sx = ((rect.left + rect.width / 2) / w) * 2 - 1
      const sy = 1 - ((rect.top + rect.height / 2) / h) * 2
      camera.position.set(0, 0.15, far)
      camera.updateMatrixWorld()
      camera.projectionMatrix.set(h / (w * tall), 0, -sx, 0, 0, 1 / tall, -sy, 0, 0, 0, -60.1 / 59.9, -12 / 59.9, 0, 0, -1, 0)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      const mapping = renderer.toneMapping
      const space = renderer.outputColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.clearDepth()
      renderer.render(scene, camera)
      renderer.toneMapping = mapping
      renderer.outputColorSpace = space
      return true
    },
    dispose() {
      gone = true
      scene.environment.dispose()
      scene.traverse((n) => { n.geometry?.dispose(); if (n.material) [].concat(n.material).forEach((x) => x.dispose()) })
    },
  }
}
