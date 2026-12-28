import { Form, V, C, TAU, cos, sin, pow, spline } from './geometry.js'
import { material } from './ocean.js'

// Scutes follow the midline, the costal plates and the narrow marginal rim.
function shell(x, z, r, y) {
  if (y < 0) return C(0xd4b679).multiplyScalar(0.65 + 0.17 * cos(17 * x) * cos(13 * z))
  const d = Math.abs(z)
  const seam = Math.abs(d - (0.183 + 0.032 * cos((x - 0.01) * 16)))
  const edge = Math.abs(r - 0.839)
  const lateral = d > 0.183
  const vertical = Math.abs(sin(8.62 * x + (lateral ? 1.5 : 0) + 0.43 * cos(9 * d)))
  const crack = Math.min(edge * 90, seam * 87, vertical * 9)
  const bands = sin(87 * r + 4 * cos(11 * x) + sin(37 * z)) * 0.12 + cos(7 * x + 2 * z) * 0.12
  const t = 0.33 + 0.24 * cos(10 * x + 11 * d) + bands
  const pigment = C(0x413320).lerp(C(0xc7963a), t)
  if (r > 0.84)
    return C(0x72512d).lerp(C(0xe7c488), Math.abs(sin(Math.atan2(z, x) * 12)) < 0.14 ? 0.87 : 0.22)
  return pigment.lerp(C(0x25170d), Math.max(0, 1 - crack)).multiplyScalar(1.22)
}
function skin(x, y, z) {
  const X = x * 19 + sin(z * 36) * 0.22,
    Y = y * 19 + 0.16 * cos(x * 38),
    Z = z * 19 + 0.12 * sin(37 * y)
  const k = Math.abs(cos(X) * cos(Y + Z * 0.42) * cos(Z + X * 0.28))
  return C(0x503f23).lerp(C(0xf4deaa), 0.14 + pow(1 - k, 7) * 0.79)
}
export function turtle() {
  const g = new Form()
  g.grid(216, 84, (u, v) => {
    const a = TAU * u,
      b = v * Math.PI
    const r = sin(b),
      x = cos(a) * r,
      z = sin(a) * r * (1 - x * 0.19)
    const y = cos(b)
    const rib = 1 - 0.018 * pow(Math.abs(cos(a * 12)), 6) * pow(r, 8)
    return [
      x * 0.92 * rib,
      y * (y > 0 ? 0.335 : 0.146) - 0.043 * x,
      z * 0.682 * rib,
      shell(x, z, r, y),
      2.5 + x * 0.5,
      0.5 - sin(a) * r * 0.5,
    ]
  })
  g.oval(-0.831, 0.012, 0, 0.32, 0.135, 0.17, null, 60, 32, (x, y, z) => [
    1,
    skin(x * 0.32, y * 0.135, z * 0.17),
  ])
  g.grid(
    100,
    72,
    (u, v) => {
      const x = -cos(u * Math.PI)
      const r = sin(u * Math.PI)
      const y = cos(v * TAU) * r
      const z = sin(v * TAU) * r
      return [
        -1.117 + 0.28 * x,
        0.082 + 0.188 * y - 0.016 * x * x,
        0.189 * z,
        C(0x998673),
        4.5 + 0.5 * x,
        0.5 + (0.5 * y) / (0.22 + 0.78 * r),
      ]
    },
    true,
  )
  for (const s of [-1, 1]) {
    for (const front of [true, false]) {
      const rows = front
        ? [
            [-0.77, -0.32, 0.315, 0.008],
            [-0.82, -0.434, 0.64, 0.041],
            [-0.709, -0.348, 0.92, 0.008],
            [-0.46, -0.17, 1.23, -0.154],
            [-0.038, -0.023, 1.464, -0.34],
          ]
        : [
            [0.276, 0.754, 0.317, -0.04],
            [0.43, 0.857, 0.601, -0.085],
            [0.716, 0.932, 0.727, -0.117],
            [0.934, 0.94, 0.706, -0.116],
          ]
      g.grid(
        28,
        64,
        (u, v) => {
          const [a, b, d, h] = spline(rows, v)
          const x = (a + b) / 2 + ((b - a) * cos(u * TAU)) / 2,
            y = h + 0.154 * (b - a) * sin(u * TAU)
          return [x, y, s * d, skin(x, y, d), 6.5 + 0.5 * cos(u * TAU), 1 - v * 0.69]
        },
        s < 0,
      )
    }
  }
  return g.mesh(material('turtle'))
}
