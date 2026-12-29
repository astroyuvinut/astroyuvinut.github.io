import * as THREE from 'three'
import letters from '../data/letters.json'
import { cue } from '../sound/sound'
import { tone } from './sky.glsl'

const NAME = [...'YUVARAJ']
const GAP = 0.035
const DEEP = 0.2
const AWAY = 0.3
const DROPS = 70
const RAD = Math.PI / 180
const SPAN = NAME.reduce((s, c) => s + letters[c].w, 0) + GAP * (NAME.length - 1)
const ORDER = [2, 5, 1, 0, 4, 6, 3]
const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3 }

const vertex = `
uniform float uTall;
out vec3 vWorld;
out vec3 vNor;
out vec3 vAt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vWorld = w.xyz;
  vAt = position;
  vNor = normalize(mat3(modelMatrix) * (normal / vec3(uTall, uTall, uTall)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const fragment = `
precision highp float;
precision highp sampler3D;
in vec3 vWorld;
in vec3 vNor;
in vec3 vAt;
out vec4 outColor;
uniform vec3 uSun;
uniform float uDay;
uniform float uHigh;
uniform float uTime;
uniform float uTall;
uniform float uWet;
uniform float uMirror;
uniform float uFade;
uniform sampler3D uNoise;
${tone}
void main() {
  float up = (vWorld.y + uHigh) / uTall;
  vec3 view = normalize(vWorld);
  float ripple = texture(uNoise, vec3(vWorld.z * 13., uTime * .11, vWorld.x * 9.)).g - .5;
  if (uMirror < .5 && up < ripple * .016) discard;
  if (uMirror > .5 && up > 0.) discard;
  vec3 n = normalize(vNor);
  if (dot(n, view) > 0.) n = -n;
  float d = dot(n, uSun);
  float wrap = max(0., (d + .35) / 1.35);
  float night = 1. - uDay;
  vec3 warm = mix(vec3(1., .36, .14), vec3(1., .88, .72), smoothstep(.03, .3, uSun.y)) * smoothstep(-.06, .05, uSun.y);
  vec3 sky = mix(vec3(.05, .06, .13), mix(vec3(.62, .52, .6), vec3(.82, .9, 1.02), smoothstep(.03, .35, uSun.y)), uDay);
  vec3 base = vec3(1.08, .128, .014);
  float grain = texture(uNoise, vec3(vAt.xy * 1.7, .4)).g * .5 + texture(uNoise, vec3(vAt.xy * vec2(9., 2.2), .8)).g * .5;
  vec3 col = base * (sky * (.36 + .22 * n.y) * (.86 + grain * .24) + warm * wrap * 1.25);
  col += base * mix(.075, .46, uDay) * (.82 + .3 * vAt.y);
  vec3 half_ = normalize(uSun - view);
  float gloss = pow(max(0., dot(n, half_)), 38.) * (.5 + uWet * 1.6);
  col += warm * gloss;
  col += sky * pow(1. - max(0., dot(n, -view)), 4.) * .3;
  float leak = max(0., dot(view, uSun));
  col += warm * (pow(leak, 900.) * .9 + pow(leak, 90.) * .2) * vec3(1., .62, .34);
  if (uMirror < .5) {
  float wetLine = smoothstep(.16 + grain * .1, .0, up);
  col *= 1. - .42 * max(wetLine, uWet * (.35 + .65 * smoothstep(.45, .6, texture(uNoise, vec3(vAt.x * 7., vAt.y * .9 + uTime * .22, .2)).g)));
  float lace = texture(uNoise, vec3(vWorld.z * 21., up * 9. - uTime * .06, uTime * .07)).g;
  float foam = smoothstep(.03, .0, up - ripple * .012) * smoothstep(.3, .62, lace + uWet * .3) * (.55 + uWet * .6);
  col = mix(col, vec3(.9, .82, .78) * (warm * .7 + sky * .8), clamp(foam, 0., .8));
  }
  float a = uFade;
  if (uMirror > .5) {
    float deep = -up;
    float wave = texture(uNoise, vec3(vWorld.z * 7., deep * 13. - uTime * .16, uTime * .05)).g;
    a *= smoothstep(.28 + deep * .75, .5 + deep * .75, wave) * exp(-deep * 2.6) * .85;
    col *= .8;
  }
  outColor = vec4(tone(col * .86), a);
}`

const dropVertex = `
in float seed;
in float owner;
uniform float uTime;
uniform float uTall;
uniform float uWide;
uniform float uHigh;
uniform float uPixel;
uniform float uWet[7];
uniform vec3 uSeat[7];
out float vShow;
void main() {
  int i = int(owner + .5);
  vec3 seat = uSeat[i];
  float t = fract(uTime * (.34 + seed * .3) + seed * 7.13);
  float top = max(0., seat.y) * fract(seed * 91.7);
  float y = top - t * t * uTall * 1.1;
  float x = seat.x + (fract(seed * 37.3) - .5) * seat.z;
  vShow = uWet[i] * step(0., y) * (1. - t);
  vec4 p = viewMatrix * vec4(${AWAY.toFixed(3)} - uTall * .12, y - uHigh, x, 1.);
  gl_Position = projectionMatrix * p;
  gl_PointSize = uPixel * (1.2 + fract(seed * 13.) * 2.2);
}`
const dropFragment = `
precision highp float;
in float vShow;
out vec4 outColor;
uniform float uDay;
void main() {
  float r = length(gl_PointCoord - .5);
  outColor = vec4(mix(vec3(.5, .55, .75), vec3(1., .86, .72), uDay), smoothstep(.5, .1, r) * vShow * .9);
}`

function solid(ch) {
  const path = new THREE.ShapePath()
  letters[ch].path.forEach(([op, ...v]) => {
    if (op === 'M') path.moveTo(...v)
    else if (op === 'L') path.lineTo(...v)
    else path.quadraticCurveTo(...v)
  })
  const g = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: DEEP, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014, bevelOffset: -0.014, bevelSegments: 3 })
  g.translate(-letters[ch].w / 2, 0, -DEEP / 2)
  g.rotateY(-Math.PI / 2)
  return g
}

export function createName(noise) {
  const group = new THREE.Group()
  const shared = { uSun: { value: new THREE.Vector3() }, uDay: { value: 1 }, uHigh: { value: 0 }, uTime: { value: 0 }, uTall: { value: 0.1 }, uFade: { value: 1 }, uNoise: { value: noise } }
  const paint = (mirror) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, transparent: true, side: mirror ? THREE.BackSide : THREE.FrontSide,
    uniforms: { ...shared, uWet: { value: 0 }, uMirror: { value: mirror } },
  })
  const wet = new Float32Array(NAME.length)
  const seats = NAME.map(() => new THREE.Vector3())
  const shapes = {}
  let across = -SPAN / 2
  const parts = NAME.map((c, i) => {
    shapes[c] ??= solid(c)
    const up = new THREE.Mesh(shapes[c], paint(0))
    const down = new THREE.Mesh(shapes[c], paint(1))
    up.renderOrder = 1
    up.frustumCulled = down.frustumCulled = false
    group.add(down, up)
    const at = across + letters[c].w / 2
    across += letters[c].w + GAP
    return { up, down, at, w: letters[c].w, y: 0, v: 0, roll: 0, lean: 0, was: 0, late: ORDER.indexOf(i) * 0.055, seed: i * 1.7 }
  })

  const count = NAME.length * DROPS
  const rain = new THREE.BufferGeometry()
  rain.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  rain.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => (i * 0.61803) % 1), 1))
  rain.setAttribute('owner', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => i % NAME.length), 1))
  const drops = new THREE.Points(rain, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: dropVertex, fragmentShader: dropFragment, transparent: true, depthWrite: false,
    uniforms: { ...shared, uPixel: { value: 1 }, uWet: { value: wet }, uSeat: { value: seats } },
  }))
  drops.frustumCulled = false
  drops.renderOrder = 2
  group.add(drops)

  let tall = 0.1
  let wide = 0.1
  const v = new THREE.Vector3()
  const corner = (camera, y, z) => { v.set(AWAY, y - shared.uHigh.value, z).project(camera); return v }

  return {
    group,
    fit(key, tan, pixel) {
      const narrow = tan.x < tan.y
      wide = (2 * AWAY * tan.x * (narrow ? 0.94 : 0.93)) / SPAN
      const most = key.h + AWAY * Math.tan(key.pitch * RAD + Math.atan((0.8 - key.y) * tan.y))
      tall = Math.min(most, wide * (narrow ? 1.75 : 1.22))
      shared.uTall.value = tall
      drops.material.uniforms.uPixel.value = pixel
    },
    poke(x, y, camera) {
      for (const p of parts) {
        const lo = corner(camera, 0, (p.at - p.w / 2) * wide).clone()
        const hi = corner(camera, tall * (1 + p.y), (p.at + p.w / 2) * wide)
        if (x > lo.x && x < hi.x && y > lo.y && y < hi.y) {
          p.v -= 2.5
          p.lean += (x - (lo.x + hi.x) / 2) * 1.6
          cue('splash', { pan: x })
          return true
        }
      }
      return false
    },
    update(s, sun, rise, time, dt, mouse, still, camera) {
      shared.uSun.value.set(sun.x, sun.y, -sun.z)
      shared.uDay.value = THREE.MathUtils.smoothstep(s.sun, -6, 2.5)
      shared.uHigh.value = s.h
      shared.uTime.value = time
      shared.uFade.value = 1 - THREE.MathUtils.smoothstep(s.h, 0.3, 0.55)
      parts.forEach((p, i) => {
        const goal = -1.16 * (1 - ease((rise - p.late) / 0.6)) + (still ? 0 : Math.sin(time * 0.7 + p.seed) * 0.009)
        if (rise < 1 || still) { p.v = 0; p.y = goal } else {
          p.v += ((goal - p.y) * 26 - p.v * 2.1) * dt
          p.y += p.v * dt
          if (p.y < -0.9) { p.y = -0.9; p.v = Math.abs(p.v) * 0.3 }
        }
        const speed = Math.abs(p.y - p.was) / Math.max(dt, 0.001)
        p.was = p.y
        wet[i] += ((speed > 0.05 && !still ? 1 : 0) - wet[i]) * (1 - Math.exp(-dt * (speed > 0.05 ? 9 : 0.55)))
        wet[i] = Math.min(1, Math.max(0, wet[i]))
        const near = mouse.on && s.h < 0.03 ? Math.max(0, 1 - Math.abs(mouse.x - (p.at / SPAN) * 1.86) * 3.4) : 0
        p.lean += (near * (mouse.y - 0.1) * 0.05 - p.lean) * (1 - Math.exp(-dt * 2.6))
        p.roll = (still ? 0 : Math.sin(time * 0.52 + p.seed * 2) * 0.008) + p.lean * 0.4
        const z = p.at * wide
        p.up.position.set(AWAY, p.y * tall - s.h, z)
        p.up.scale.set(tall, tall, wide)
        p.up.rotation.set(p.roll, 0, 0)
        p.down.position.set(AWAY, -p.y * tall - s.h, z)
        p.down.scale.set(tall, -tall, wide)
        p.down.rotation.set(-p.roll, 0, 0)
        p.up.material.uniforms.uWet.value = p.down.material.uniforms.uWet.value = wet[i]
        seats[i].set(z, (1 + p.y) * tall, p.w * wide)
      })
      group.updateMatrixWorld(true)
      return parts.map((p) => { const q = corner(camera, tall * (1 + p.y), p.at * wide); return { x: q.x, y: q.y } })
    },
    water(camera) { return corner(camera, 0, 0).y },
    dispose() { Object.values(shapes).forEach((g) => g.dispose()); parts.forEach((p) => { p.up.material.dispose(); p.down.material.dispose() }); rain.dispose(); drops.material.dispose() },
  }
}
