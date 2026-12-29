import * as THREE from 'three'

export function makeNoise(size = 64) {
  const grid = (cells, seed) => {
    const out = new Float32Array(cells ** 3)
    let s = seed
    for (let i = 0; i < out.length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0
      out[i] = s / 4294967296
    }
    return out
  }
  const layer = (cells, seed) => {
    const g = grid(cells, seed)
    const lo = new Int32Array(size)
    const hi = new Int32Array(size)
    const fr = new Float32Array(size)
    for (let i = 0; i < size; i++) {
      const p = (i / size) * cells
      const f = p - Math.floor(p)
      lo[i] = Math.floor(p)
      hi[i] = (lo[i] + 1) % cells
      fr[i] = f * f * (3 - 2 * f)
    }
    return (x, y, z) => {
      const at = (a, b, c) => g[(c * cells + b) * cells + a]
      const mix = (a, b, t) => a + (b - a) * t
      const face = (c) => mix(mix(at(lo[x], lo[y], c), at(hi[x], lo[y], c), fr[x]), mix(at(lo[x], hi[y], c), at(hi[x], hi[y], c), fr[x]), fr[y])
      return mix(face(lo[z]), face(hi[z]), fr[z])
    }
  }
  const soft = [layer(4, 11), layer(8, 23), layer(16, 37), layer(32, 41)]
  const rough = [layer(8, 53), layer(16, 67), layer(32, 71)]
  const data = new Uint8Array(size ** 3 * 2)
  const stretch = (v) => Math.max(0, Math.min(255, ((v - 0.5) * 1.75 + 0.5) * 255))
  let i = 0
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    data[i++] = stretch(soft[0](x, y, z) * 0.5 + soft[1](x, y, z) * 0.27 + soft[2](x, y, z) * 0.15 + soft[3](x, y, z) * 0.08)
    data[i++] = stretch(rough[0](x, y, z) * 0.55 + rough[1](x, y, z) * 0.3 + rough[2](x, y, z) * 0.15)
  }
  const t = new THREE.Data3DTexture(data, size, size, size)
  t.format = THREE.RGFormat
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}
