import * as THREE from 'three'
import { COLS, FLOORS, ROWS } from './batching'
import { tone } from './sky.glsl'

const COUNT = COLS * ROWS
const PITCH = 0.026
const SIDE = 0.0165
const FLOOR = 0.0062
export const AHEAD = 1.75

const vertex = `
in float aFill;
in float aHue;
in float aHeld;
in float aMark;
uniform float uFlip;
out vec3 vPos;
out vec3 vNor;
out float vFill;
out float vHue;
out float vHeld;
out float vMark;
out float vDist;
out vec3 vRay;
void main() {
  float tall = max(.0012 * aHeld, aFill * ${FLOOR.toFixed(5)});
  vec3 p = vec3(position.x * ${SIDE.toFixed(5)}, position.y * tall * uFlip, position.z * ${SIDE.toFixed(5)});
  vPos = vec3(position.x, position.y * aFill, position.z);
  vNor = normal;
  vFill = aFill; vHue = aHue; vHeld = aHeld; vMark = aMark;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.);
  vRay = w.xyz;
  vDist = length(w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const fragment = `
precision highp float;
in vec3 vPos;
in vec3 vNor;
in float vFill;
in float vHue;
in float vHeld;
in float vMark;
in float vDist;
in vec3 vRay;
out vec4 outColor;
uniform vec3 uSun;
uniform vec3 uHaze;
uniform float uFade;
uniform float uFlip;
uniform float uExpo;
uniform float uDim;
uniform float uCold;
${tone}
vec3 hue(float h) {
  if (h < .5) return vec3(1., .30, .06);
  if (h < 1.5) return vec3(1., .58, .16);
  if (h < 2.5) return vec3(1., .84, .58);
  if (h < 3.5) return vec3(.95, .22, .28);
  return vec3(.36, .72, 1.);
}
void main() {
  if (vHeld < .02 && vFill < .05) discard;
  vec3 base = mix(pow(hue(vHue), vec3(1.45)), vec3(.42, .52, .62), uCold * .75);
  float day = max(0., dot(vNor, uSun));
  vec3 body = vec3(.045, .038, .042) + vec3(1., .55, .3) * day * .16;
  float level = vPos.y;
  float inFloor = fract(level);
  float aa = fwidth(level);
  float line = smoothstep(.12, .12 + aa * 1.5, inFloor) * smoothstep(.12, .12 + aa * 1.5, 1. - inFloor);
  line = mix(line, .76, smoothstep(.35, 1., aa));
  float u = abs(vNor.x) > .5 ? vPos.z : vPos.x;
  float edge = smoothstep(.5, .4, abs(u));
  float young = smoothstep(vFill - 2.2, vFill, level);
  vec3 col = body;
  if (vNor.y < .5) col += base * line * edge * (.36 + young * 1.5);
  else col += base * (vFill > .4 ? .62 : .08);
  float focus = mix(1., mix(.12, 1.9, vMark), uDim);
  col *= focus;
  float air = 1. - exp(-vDist / 24.);
  col = mix(col * uExpo, uHaze, air);
  float a = uFade;
  if (uFlip < 0.) a *= .34 * exp(-vPos.y * .16);
  outColor = vec4(tone(col), a);
}`

export function createCity(sim) {
  const box = new THREE.BoxGeometry(1, 1, 1)
  box.translate(0, 0.5, 0)
  const fill = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1)
  const hue = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1)
  const held = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1)
  const mark = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1)
  ;[fill, hue, held, mark].forEach((a) => a.setUsage(THREE.DynamicDrawUsage))
  box.setAttribute('aFill', fill)
  box.setAttribute('aHue', hue)
  box.setAttribute('aHeld', held)
  box.setAttribute('aMark', mark)

  const shared = {
    uSun: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Color() }, uFade: { value: 1 },
    uExpo: { value: 1 }, uDim: { value: 0 }, uCold: { value: 0 },
  }
  const material = (flip) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, transparent: true,
    side: flip < 0 ? THREE.BackSide : THREE.FrontSide, depthWrite: true,
    uniforms: { ...shared, uFlip: { value: flip } },
  })
  const towers = new THREE.InstancedMesh(box, material(1), COUNT)
  const mirror = new THREE.InstancedMesh(box, material(-1), COUNT)
  const m = new THREE.Matrix4()
  const spots = []
  for (let i = 0; i < COUNT; i++) {
    const z = ((i % COLS) - (COLS - 1) / 2) * PITCH
    const x = (Math.floor(i / COLS) - (ROWS - 1) / 2) * PITCH
    spots.push([x, z])
    m.makeTranslation(x, 0, z)
    towers.setMatrixAt(i, m)
    mirror.setMatrixAt(i, m)
  }
  towers.frustumCulled = mirror.frustumCulled = false
  mirror.renderOrder = 0
  towers.renderOrder = 1
  const group = new THREE.Group()
  group.add(mirror, towers)

  let picked = -1
  const v = new THREE.Vector3()
  return {
    group, shared,
    pick(camera, x, y) {
      picked = -1
      let best = 0.0012
      for (let i = 0; i < COUNT; i++) {
        if (fill.array[i] < 0.5) continue
        v.set(spots[i][0], fill.array[i] * FLOOR * 0.6, spots[i][1]).add(group.position).project(camera)
        const d = (v.x - x) ** 2 * camera.aspect ** 2 + (v.y - y) ** 2
        if (d < best) { best = d; picked = i }
      }
      return picked
    },
    unpick() { picked = -1 },
    update(dt) {
      const id = picked >= 0 ? sim.owner[picked] : -1
      const hues = new Map(sim.running().map((r) => [r.id, r.hue]))
      const k = 1 - Math.exp(-dt * 16)
      const down = 1 - Math.exp(-dt * 5)
      for (let i = 0; i < COUNT; i++) {
        const to = sim.fill[i]
        fill.array[i] += (to - fill.array[i]) * (to > fill.array[i] ? k : down)
        held.array[i] += (sim.held[i] - held.array[i]) * k
        if (sim.owner[i] >= 0) hue.array[i] = hues.get(sim.owner[i]) ?? hue.array[i]
        mark.array[i] = id >= 0 && sim.owner[i] === id ? 1 : 0
      }
      fill.needsUpdate = hue.needsUpdate = held.needsUpdate = mark.needsUpdate = true
      shared.uDim.value += ((id >= 0 ? 1 : 0) - shared.uDim.value) * k
      shared.uCold.value += ((sim.mode === 'static' ? 1 : 0) - shared.uCold.value) * k
      return id >= 0 ? sim.request(picked) : null
    },
    dispose() { box.dispose(); towers.material.dispose(); mirror.material.dispose() },
    FLOORS,
  }
}
