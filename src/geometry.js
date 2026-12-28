import * as T from 'three/webgpu'
export const V = (...a) => new T.Vector3(...a),
  C = (hex) => new T.Color(hex)
export const TAU = Math.PI * 2,
  { sin, cos, abs, pow } = Math
let seed = 392806
export function rand(a = 0, b = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
export const pick = (arr) => arr[Math.floor(rand(0, arr.length))]
export function spline(rows, t) {
  const x = Math.max(0, Math.min(0.999999, t)) * (rows.length - 1),
    i = Math.floor(x),
    f = x - i
  return rows[i].map((b, k) => {
    const a = rows[Math.max(i - 1, 0)][k],
      c = rows[i + 1][k],
      d = rows[Math.min(i + 2, rows.length - 1)][k]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  })
}
// Parametric surfaces share buffers so entire colonies can use one draw call.
export class Form {
  xyz = []
  colors = []
  uv = []
  indices = []
  grid(w, h, fn, flip = false) {
    const base = this.xyz.length / 3
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const u = i / w,
          v = j / h,
          [x, y, z, c, s = u, t = v] = fn(u, v)
        this.xyz.push(x, y, z)
        this.colors.push(c.r, c.g, c.b)
        this.uv.push(s, t)
        if (!i || !j) continue
        const d = base + j * (w + 1) + i,
          a = d - w - 2,
          b = a + 1,
          e = d - 1
        if (flip) this.indices.push(a, e, b, b, e, d)
        else this.indices.push(a, b, e, b, d, e)
      }
  }
  oval(x, y, z, a, b, d, color, w = 12, h = 8, warp = null) {
    this.grid(w, h, (u, v) => {
      const r = sin(v * Math.PI),
        X = cos(u * TAU) * r,
        Y = cos(v * Math.PI),
        Z = sin(u * TAU) * r
      const [k, c] = warp ? warp(X, Y, Z) : [1, color]
      return [x + a * X * k, y + b * Y * k, z + d * Z * k, c]
    })
  }
  tube(path, radius, col, sides = 6) {
    const end = path.length - 1
    let cross = V(1, 0, 0)
    const frame = path.map((point, i) => {
      const dir = V()
        .subVectors(path[Math.min(i + 1, end)], path[Math.max(i - 1, 0)])
        .normalize()
      if (abs(dir.dot(cross)) > 0.99) cross = V(0, 0, 1)
      const Y = V().crossVectors(dir, cross).normalize()
      cross = V().crossVectors(Y, dir).normalize()
      return [cross, Y]
    })
    this.grid(sides, end, (u, v) => {
      const i = Math.round(v * end),
        [X, Y] = frame[i]
      const r = typeof radius === 'function' ? radius(v) : radius
      const c = typeof col === 'function' ? col(v, u) : col
      const p = path[i]
        .clone()
        .addScaledVector(X, r * cos(TAU * u))
        .addScaledVector(Y, r * sin(TAU * u))
      return [p.x, p.y, p.z, c]
    })
  }
  build() {
    const g = new T.BufferGeometry()
    for (const [name, array, size] of [
      ['position', this.xyz, 3],
      ['color', this.colors, 3],
      ['uv', this.uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(array, size))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    this.xyz = []
    this.colors = []
    this.uv = []
    this.indices = []
    return g
  }
  mesh(m) {
    return new T.Mesh(this.build(), m)
  }
}
