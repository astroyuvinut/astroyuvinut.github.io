import * as THREE from 'three'

const SATS = [
  { r: 7.75, tilt: 0.55, turn: 0.4, speed: 0.05, at: 0.35 },
  { r: 7.75, tilt: 0.55, turn: 0.4, speed: 0.05, at: 1.35 },
  { r: 7.75, tilt: 0.55, turn: 0.4, speed: 0.05, at: 2.4 },
  { r: 8.5, tilt: -0.6, turn: 1.2, speed: -0.04, at: 0.7 },
  { r: 8.5, tilt: -0.6, turn: 1.2, speed: -0.04, at: 1.75 },
  { r: 8.5, tilt: -0.6, turn: 1.2, speed: -0.04, at: 2.7 },
]
const LINKS = [[0, 1], [1, 2], [3, 4], [4, 5], [1, 4], [0, 3], [2, 5]]
const THIEF = { r: 9.4, tilt: 0.15, turn: 0, speed: 0.03, at: 0.95 }
const TAPS = [1, 4, 5]

const ribbonVertex = `
in float side;
in float along;
in vec3 other;
in float kind;
uniform vec2 uSize;
out float vAlong;
out float vSide;
out float vKind;
void main() {
  vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  vec4 b = projectionMatrix * modelViewMatrix * vec4(other, 1.);
  vec2 dir = (b.xy / b.w - a.xy / a.w) * uSize;
  dir = normalize(dir + 1e-5) * (along > .5 ? -1. : 1.);
  a.xy += vec2(-dir.y, dir.x) * side * 5. / uSize * a.w;
  vAlong = along; vSide = side; vKind = kind;
  gl_Position = a;
}`
const ribbonFragment = `
precision highp float;
in float vAlong;
in float vSide;
in float vKind;
out vec4 outColor;
uniform float uTime;
uniform float uFade;
uniform float uThreat;
uniform float uSafe;
void main() {
  float core = smoothstep(.34, .08, abs(vSide));
  float glow = pow(1. - abs(vSide), 3.) * .35;
  float p = fract(vAlong * 2. - uTime * .35);
  float pulse = smoothstep(.86, .97, p) * smoothstep(1., .98, p);
  vec3 col = mix(vec3(.45, .78, 1.), vec3(1., .18, .1), uThreat * (1. - uSafe));
  col = mix(col, vec3(.72, 1., .86), uSafe);
  float a = (core * .5 + glow) * .7 + pulse * (core + glow * 2.);
  if (vKind > .5) {
    float reach = mix(1., .32, uSafe);
    float dash = step(.4, fract(vAlong * 26. + uTime * 1.6));
    a = (core * .9 + glow) * dash * uThreat * smoothstep(reach, reach - .04, 1. - vAlong) * mix(1., .55, uSafe);
    col = vec3(1., .2, .1);
  }
  outColor = vec4(col, a * uFade);
}`

const bodyShade = `
varying vec3 vN; varying vec2 vUv2; varying vec3 vP;
void main() { vN = normalize(mat3(modelMatrix) * normal); vUv2 = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const bodyPaint = `
varying vec3 vN; varying vec2 vUv2; varying vec3 vP;
uniform vec3 uSun; uniform vec3 uTint; uniform float uPanel; uniform float uFade; uniform float uGlow;
void main() {
  float day = max(0., dot(normalize(vN), uSun));
  vec3 c = uTint;
  if (uPanel > .5) {
    vec2 g = abs(fract(vUv2 * vec2(6., 3.)) - .5);
    c = mix(c, c * .25 + vec3(.1), smoothstep(.42, .47, max(g.x, g.y)));
  }
  gl_FragColor = vec4(c * (.2 + day * 1.25) + uGlow * vec3(1., .12, .05), uFade);
}`

export function createSats() {
  const group = new THREE.Group()
  const shared = { uSun: { value: new THREE.Vector3() }, uFade: { value: 0 } }
  const paint = (tint, panel, glow = 0) => new THREE.ShaderMaterial({
    vertexShader: bodyShade, fragmentShader: bodyPaint, transparent: true,
    uniforms: { ...shared, uTint: { value: new THREE.Color(tint) }, uPanel: { value: panel }, uGlow: { value: glow } },
  })
  const gold = paint('#d9a45a', 0)
  const white = paint('#e9e4da', 0)
  const cell = paint('#2f5f9e', 1)
  const dark = paint('#3a2523', 0, 0.05)
  const darkCell = paint('#5a1a14', 1, 0.08)
  const boxes = [new THREE.BoxGeometry(0.15, 0.15, 0.2), new THREE.BoxGeometry(0.34, 0.012, 0.15), new THREE.BoxGeometry(0.62, 0.012, 0.012)]
  const dishShape = new THREE.SphereGeometry(0.09, 20, 8, 0, Math.PI * 2, 0, 0.9)
  const build = (body, panel) => {
    const g = new THREE.Group()
    const add = (geo, mat, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geo, mat); n.position.set(x, y, z); g.add(n); return n }
    add(boxes[0], body)
    add(boxes[2], white)
    add(boxes[1], panel, 0.3)
    add(boxes[1], panel, -0.3)
    const dish = add(dishShape, white, 0, 0, 0.19)
    dish.rotation.x = -Math.PI / 2
    group.add(g)
    return g
  }
  const bodies = SATS.map(() => build(gold, cell))
  const thief = build(dark, darkCell)
  thief.scale.setScalar(1.3)

  const globe = new THREE.Mesh(new THREE.SphereGeometry(6.38, 64, 48), new THREE.MeshBasicMaterial({ colorWrite: false }))
  globe.renderOrder = -1
  group.add(globe)

  const total = LINKS.length + TAPS.length
  const g = new THREE.BufferGeometry()
  const pos = new THREE.BufferAttribute(new Float32Array(total * 12), 3)
  const other = new THREE.BufferAttribute(new Float32Array(total * 12), 3)
  const side = []
  const along = []
  const kind = []
  const index = []
  for (let i = 0; i < total; i++) {
    side.push(-1, 1, -1, 1)
    along.push(0, 0, 1, 1)
    const k = i < LINKS.length ? 0 : 1
    kind.push(k, k, k, k)
    const o = i * 4
    index.push(o, o + 1, o + 2, o + 2, o + 1, o + 3)
  }
  g.setAttribute('position', pos)
  g.setAttribute('other', other)
  g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1))
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1))
  g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1))
  g.setIndex(index)
  const ribbons = new THREE.Mesh(g, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: ribbonVertex, fragmentShader: ribbonFragment,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uSize: { value: new THREE.Vector2() }, uTime: { value: 0 }, uFade: shared.uFade, uThreat: { value: 0 }, uSafe: { value: 0 } },
  }))
  ribbons.frustumCulled = false
  ribbons.renderOrder = 2
  group.add(ribbons)

  const spots = SATS.map(() => new THREE.Vector3())
  const den = new THREE.Vector3()
  const turn = new THREE.Euler()
  const place = (s, t, out) => {
    const a = s.at + Math.sin(t * s.speed) * 0.55
    return out.set(Math.cos(a) * s.r, 0, Math.sin(a) * s.r).applyEuler(turn.set(0, 0, 0))
      .set(Math.cos(a) * s.r * Math.cos(s.tilt * 0.5), Math.sin(a) * s.r, Math.cos(a) * s.r * Math.sin(s.tilt) + Math.sin(s.turn + a) * 0.6)
      .setLength(s.r)
  }
  const put = (i, a, b) => {
    for (let k = 0; k < 4; k++) {
      const [p, q] = k < 2 ? [a, b] : [b, a]
      pos.setXYZ(i * 4 + k, p.x, p.y, p.z)
      other.setXYZ(i * 4 + k, q.x, q.y, q.z)
    }
  }

  let state = 'today'
  return {
    group, shared,
    set(next) { state = next },
    update(t, dt, size) {
      SATS.forEach((s, i) => {
        place(s, t, spots[i])
        bodies[i].position.copy(spots[i])
        bodies[i].lookAt(group.localToWorld(den.set(0, 0, 0)))
      })
      place(THIEF, t, den)
      thief.position.copy(den)
      thief.lookAt(group.position)
      LINKS.forEach(([a, b], i) => put(i, spots[a], spots[b]))
      TAPS.forEach((a, i) => put(LINKS.length + i, spots[a], den))
      pos.needsUpdate = other.needsUpdate = true
      const u = ribbons.material.uniforms
      u.uTime.value = t
      u.uSize.value.copy(size)
      const k = 1 - Math.exp(-dt * 4)
      u.uThreat.value += ((state === 'today' ? 0 : 1) - u.uThreat.value) * k
      u.uSafe.value += ((state === 'safe' ? 1 : 0) - u.uSafe.value) * k
      thief.visible = u.uThreat.value > 0.02
      thief.scale.setScalar(1.3 * u.uThreat.value)
    },
    dispose() { group.traverse((n) => { n.geometry?.dispose(); n.material?.dispose() }) },
  }
}
