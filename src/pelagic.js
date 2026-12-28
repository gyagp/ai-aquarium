import { Form, V, C, sin, cos, abs, TAU, spline } from './geometry.js'
import { eye } from './animals.js'
import { material } from './ocean.js'

// Stations run from the rostrum to the caudal peduncle. Dimensions are
// longitudinal position, vertical and transverse radii, and midline height.
const profiles = [
  [
    [-5, 0.01, 0.02, 0.03],
    [-4.8, 0.16, 0.25, 0.07],
    [-4.28, 0.44, 0.52, 0.09],
    [-3.55, 0.76, 0.7, 0.03],
    [-2.3, 0.99, 0.88, 0],
    [-1, 1.04, 0.88, 0],
    [0.4, 0.93, 0.74, 0.04],
    [1.8, 0.68, 0.47, 0.04],
    [3.1, 0.33, 0.25, 0.06],
    [3.85, 0.17, 0.17, 0.12],
    [4.22, 0.01, 0.01, 0.14],
  ],
  [
    [-5, 0.01, 0.01, 0.02],
    [-4.88, 0.14, 0.45, 0.02],
    [-4.55, 0.26, 0.49, 0.02],
    [-3.9, 0.37, 0.4, 0],
    [-3, 0.55, 0.51, 0],
    [-1.7, 0.66, 0.6, 0],
    [0, 0.58, 0.46, 0.04],
    [1.57, 0.39, 0.28, 0.04],
    [2.6, 0.23, 0.16, 0.04],
    [3.29, 0.125, 0.09, 0.04],
    [3.53, 0.01, 0.01, 0.04],
  ],
  [
    [-5, 0.01, 0.02, 0.04],
    [-4.9, 0.18, 0.49, 0.04],
    [-4.57, 0.42, 0.72, 0],
    [-3.7, 0.69, 0.83, 0],
    [-2.3, 0.85, 0.83, 0],
    [-0.83, 0.88, 0.81, 0],
    [0.7, 0.73, 0.62, 0.02],
    [2, 0.42, 0.35, 0.06],
    [2.97, 0.21, 0.18, 0.09],
    [3.58, 0.115, 0.105, 0.1],
    [3.72, 0.01, 0.01, 0.11],
  ],
  [
    [-5, 0.02, 0.04, 0.12],
    [-4.86, 0.25, 0.44, 0.11],
    [-4.36, 0.51, 0.78, 0.04],
    [-3.51, 0.77, 0.95, -0.05],
    [-2.47, 0.99, 1.03, -0.055],
    [-1.28, 1.08, 1.05, -0.03],
    [0, 0.98, 0.87, 0.01],
    [1.33, 0.71, 0.63, 0.06],
    [2.2, 0.47, 0.37, 0.06],
    [3.62, 0.29, 0.16, 0.04],
    [4.4, 0.12, 0.11, 0.02],
    [4.59, 0.01, 0.01, 0.02],
  ],
  [
    [-5, 0.01, 0.02, -0.07],
    [-4.91, 0.28, 0.26, -0.04],
    [-4.6, 0.58, 0.58, 0],
    [-3.83, 0.84, 0.84, 0],
    [-2.6, 1.01, 1, 0],
    [-1.23, 1.07, 1.03, 0],
    [0.07, 1, 0.86, 0.03],
    [1.44, 0.74, 0.57, 0.03],
    [2.66, 0.51, 0.34, 0.03],
    [3.67, 0.31, 0.17, 0.02],
    [4.34, 0.13, 0.11, 0],
    [4.61, 0.01, 0.01, 0],
  ],
  [
    [-5, 0.01, 0.01, 0.19],
    [-4.97, 0.6, 0.56, 0.2],
    [-4.81, 0.9, 0.84, 0.16],
    [-4.19, 0.99, 0.95, 0.09],
    [-3.17, 1, 1, 0.05],
    [-2, 0.96, 0.97, 0.03],
    [-0.41, 0.9, 0.88, 0],
    [1.42, 0.75, 0.66, 0.015],
    [2.55, 0.53, 0.39, 0],
    [3.8, 0.3, 0.19, 0],
    [4.51, 0.12, 0.1, 0],
    [4.67, 0.01, 0.01, 0],
  ],
  [
    [-5, 0.01, 0.01, 0.05],
    [-4.82, 0.18, 0.42, 0.06],
    [-4.32, 0.29, 0.64, 0.03],
    [-3.27, 0.49, 0.78, -0.045],
    [-2.15, 0.72, 0.79, -0.03],
    [-0.59, 0.79, 0.76, 0],
    [0.79, 0.69, 0.61, 0.025],
    [2.1, 0.47, 0.35, 0],
    [3.6, 0.25, 0.13, 0],
    [4.39, 0.096, 0.088, 0],
    [4.6, 0.01, 0.01, 0],
  ],
]
const backColors = [0x546571, 0x766f61, 0x716f63, 0x263341, 0x10161d, 0x484947, 0x59778b]
const sat = (x) => Math.min(1, Math.max(0, x))
function model(id) {
  const g = new Form(),
    k = id - 39,
    rows = profiles[k],
    shark = k < 3
  const back = C(backColors[k]),
    belly = C(k === 5 ? 0x898782 : k === 6 ? 0x9aafb5 : 0xeae8d9)
  // Interpolate at actual x to attach gill openings and lips on the skin.
  function section(x) {
    let a = 0,
      b = 1
    for (let i = 0; i < 17; i++) {
      const mid = (a + b) / 2
      if (spline(rows, mid)[0] < x) a = mid
      else b = mid
    }
    return spline(rows, (a + b) / 2)
  }
  function surface(x, a, s, lift = 0) {
    const [, h, w, y] = section(x)
    return V(x, y + (h + lift) * sin(a), s * (w + lift) * cos(a))
  }
  const pigment = (x, y, z) => {
    let line = -0.27 + 0.12 * cos(x * 1.57)
    if (shark) line += 0.028 * sin(24 * x) + 0.024 * sin(57 * x) + 0.04 * cos(10 * x)
    if (k === 4) line = -0.71 + 0.39 * Math.exp(-((x + 4.8) ** 2)) + 0.46 * Math.exp(-((x - 1.45) ** 2) * 2.6)
    if (k === 3 || k === 6) line = -0.62 + 0.07 * sin(4 * x) + 0.035 * sin(11 * x)
    if (k === 5) line = -0.93
    const c = back.clone()
    if (k === 2) {
      const wave = x * 7.8 + 1.8 * y + 0.23 * sin(16 * y + x) + 0.65 * sin(x * 12)
      const stripes = sat(0.37 + 0.73 * cos(wave) + 0.29 * sin(x * 37 - 8 * y))
      c.multiplyScalar(1 - 0.76 * stripes * sat((x + 3.3) * 1.5) * sat(1.1 + y * 2))
    }
    if (k === 4) {
      const patch = ((x + 3.22) / 0.58) ** 2 + ((y - 0.29 - (x + 3.22) * 0.16) / 0.186) ** 2
      c.lerp(belly, sat((1 - patch) * 7))
      c.lerp(C(0x89929a), sat(1 - ((x - 0.4 + 0.44 * y) / 0.88) ** 2 - ((y - 0.9) / 0.39) ** 2))
    }
    return c.lerp(belly, sat(0.5 + (line - y) * (k === 4 || k === 0 ? 23 : 3)))
  }
  g.grid(
    248,
    128,
    (u, v) => {
      const [x, h, w, dy] = spline(rows, u)
      const y = cos(v * TAU),
        z = sin(v * TAU)
      const pleat =
        k === 3 || k === 6 ? sat(-y * 3) * sat((-x + 0.9) * 0.9) * sat(x + 5) * Math.cos(v * TAU * 50) : 0
      const fold = k === 5 ? 0.013 * sin(25 * x + y * 4 + 2 * cos(8 * y)) * sat((x + 2) * 2) : 0
      const r = 1 + 0.013 * pleat + fold
      const c = pigment(x, y, z).multiplyScalar(1 + 0.19 * pleat + fold * 9)
      return [x, dy + h * y * r, w * z * r, c, (x + 5) * 0.1, v]
    },
    true,
  )
  // Closed airfoil sections, with a rounded leading edge and a thin trailing edge.
  function blade(path, s = 0, color = back, scallops = 0) {
    path = path.map(([a, b, z, y = 0]) => [a, b, z, y])
    g.grid(
      32,
      scallops ? 86 : 39,
      (u, v) => {
        let [a, b, d, h = 0] = spline(path, v)
        a += scallops * sin(v * 79) * Math.sin(v * Math.PI)
        const q = 0.5 + 0.5 * cos(u * TAU),
          x = a + q * (b - a)
        const thick = (b - a) * sin(u * TAU) * (0.096 - 0.063 * q)
        const c = color.clone()
        if (s && shark) c.lerp(belly, sat(-sin(u * TAU) * 4))
        if (k === 3 && s && scallops) c.lerp(belly, sat(1.42 * v + 0.16 * sin(v * 38)))
        if (k === 4 && s && d > 1.23) c.lerp(belly, sat(-sin(u * TAU) * 8) * sat((1 - v) * 6) * 0.9)
        return [x, s ? h + thick : d, s ? s * d : thick, c, (x + 5) * 0.1, d * 0.25]
      },
      s ? s < 0 : path.at(-1)[2] > path[0][2],
    )
  }
  const dorsal = [
    [
      [-1.82, 0.09, 0.77],
      [-1.42, -0.1, 1.14],
      [-1.08, -0.22, 1.57],
      [-0.66, -0.28, 2.03],
      [-0.34, -0.32, 2.14],
    ],
    [
      [-2.46, -0.63, 0.47],
      [-2.06, -0.94, 0.89],
      [-1.58, -1.08, 1.58],
      [-1.11, -0.95, 2.18],
      [-0.79, -0.77, 2.37],
    ],
    [
      [-1.96, -0.19, 0.64],
      [-1.52, -0.41, 1.16],
      [-0.91, -0.4, 1.71],
      [-0.29, -0.28, 1.97],
    ],
    [
      [0.92, 2.38, 0.39],
      [1.39, 2.14, 0.73],
      [1.65, 1.96, 0.96],
      [2, 2.02, 1.07],
    ],
    [
      [-1.49, 0.23, 0.85],
      [-1.07, 0.03, 1.48],
      [-0.8, -0.18, 2.06],
      [-0.52, -0.24, 2.75],
      [-0.28, -0.26, 2.86],
    ],
    [
      [0.65, 2.19, 0.44],
      [1.14, 1.96, 0.78],
      [1.6, 1.62, 0.96],
    ],
    [
      [1.8, 2.71, 0.3],
      [2.12, 2.52, 0.61],
      [2.58, 2.6, 0.75],
    ],
  ]
  blade(dorsal[k])
  if (k === 5)
    for (let i = 0; i < 6; i++)
      g.oval(2 + i * 0.32, 0.457 - i * 0.063, 0, 0.246, 0.235 - i * 0.018, 0.13, back, 18, 12)
  if (shark) {
    blade([
      [2.08, 2.86, 0.17],
      [2.38, 2.68, 0.44],
      [2.73, 2.75, 0.61],
    ])
    blade(
      [
        [2.17, 2.9, -0.11],
        [2.54, 2.78, -0.32],
        [2.9, 2.91, -0.38],
      ],
      0,
      belly,
    )
    const root = [3.76, 3.15, 3.32][k]
    blade([
      [root, root + 0.69, 0.01],
      [root + 0.12, root + 0.68, 0.48],
      [root + 0.43, root + 0.89, 1.02],
      [root + 0.91, root + 1.15, 1.7],
      [root + 1.35, root + 1.36, 2.03],
    ])
    const length = k === 0 ? 1.46 : 0.86
    blade([
      [root, root + 0.68, 0.17],
      [root + 0.1, root + 0.68, -0.34],
      [root + 0.46, root + 0.85, -length * 0.76],
      [root + 1.04, root + 1.06, -length],
    ])
  }
  for (const s of [-1, 1]) {
    if (!shark) {
      const span = [1.53, 1.47, 1.64, 1.36][k - 3]
      blade(
        [
          [4.08, 4.8, 0],
          [4.09, 4.96, 0.24],
          [4.23, 4.94, span * 0.54, 0.06],
          [4.62, 5.04, span * 0.88, 0.12],
          [5.06, 5.07, span, 0.25],
        ],
        s,
      )
    } else {
      blade(
        [
          [0.91, 1.92, 0.16, -0.29],
          [1.34, 1.99, 0.56, -0.48],
          [2.07, 2.08, 0.79, -0.58],
        ],
        s,
      )
      for (let j = 0; j < 5; j++) {
        const x = -2.95 + j * 0.164 + (k === 1 ? -0.22 : 0)
        const slit = Array.from({ length: 27 }, (_, i) => {
          const a = i / 26
          return surface(x + 0.066 * sin(a * Math.PI), -0.45 + 0.92 * a, s, 0.005)
        })
        g.tube(slit, (v) => 0.021 * sin(Math.PI * v), C(0x140e11), 10)
        g.tube(
          slit.map((p) => p.add(V(-0.033, 0, 0))),
          (v) => 0.028 * sin(Math.PI * v),
          back,
          10,
        )
      }
    }
    if (k === 1) {
      blade(
        [
          [-4.99, -4.02, 0.18, 0],
          [-4.88, -4.28, 0.65],
          [-4.81, -4.3, 1.19],
          [-4.87, -4.24, 1.46],
          [-4.72, -4.68, 1.54],
        ],
        s,
      )
      eye(g, -4.71, 0.015, 1.516, 0.063, s, true)
    } else {
      const x = [-4.32, 0, -4.39, -2.84, -3.94, -2.29, -2.57][k]
      const p = surface(x, shark ? 0.14 : -0.16, s, 0.008)
      eye(g, p.x, p.y, abs(p.z), shark ? 0.069 : 0.049, s, true)
    }
    const lips = Array.from({ length: 61 }, (_, i) => {
      const a = i / 60
      const x = shark ? -4.52 + 0.85 * a * a : -4.995 + [2.16, 1.21, 2.63, 2.5][k - 3] * a
      const angle = shark ? -1.57 + 1.04 * a : -0.19 - (k === 5 ? 0.58 : 0.14) * sin(Math.PI * a * 0.83)
      return surface(x, angle, s, 0.008)
    })
    g.tube(lips, (v) => 0.009 + 0.014 * sin(Math.PI * v), C(0x130e11), 10)
    if (k === 3)
      for (let j = 0; j < 14; j++) {
        const q = surface(
          -4.81 + (j % 7) * 0.245 + 0.057 * sin(3 * j),
          0.04 + 0.55 * Math.floor(j / 7) + 0.18 * cos(5 * j),
          s,
        )
        g.oval(q.x, q.y, q.z, 0.06, 0.046, 0.055, back, 12, 8)
      }
    const width = [0.56, 0.37, 0.56, 0.65, 0.68, 0.65, 0.46][k]
    const flipper = shark
      ? [
          [-2.53, -1.03, width, -0.23],
          [-2.24, -1.2, 1.15, -0.47],
          [-1.69, -0.96, 1.83, -0.63],
          [-0.89, -0.56, 2.39, -0.67],
          [-0.29, -0.28, 2.56, -0.6],
        ]
      : k === 3
        ? [
            [-2.78, -1.87, 0.77, -0.29],
            [-2.45, -1.59, 1.22, -0.48],
            [-2.12, -1.32, 1.78, -0.65],
            [-1.61, -0.84, 2.45, -0.93],
            [-0.79, -0.3, 3.12, -1.22],
            [0.14, 0.16, 3.57, -1.4],
          ]
        : k === 4
          ? [
              [-3.19, -2, 0.67, -0.37],
              [-2.84, -1.76, 1.06, -0.71],
              [-2.42, -1.51, 1.32, -1],
              [-1.98, -1.56, 1.44, -1.29],
              [-1.68, -1.67, 1.47, -1.37],
            ]
          : [
              [-2.28, -1.5, width, -0.37],
              [-1.95, -1.38, 0.91, -0.47],
              [-1.51, -0.94, 1.19, -0.63],
              [-0.61, -0.6, 1.48, -0.82],
            ]
    blade(flipper, s, back, k === 3 ? 0.049 : 0)
  }
  return g.mesh(material(shark ? 'predator' : 'cetacean', k))
}

export function pelagic(heroes, whaleShark) {
  const routes = []
  function cruise(o, id, x, y, z, length, angle, phase) {
    const zone = id >= 42 ? 4 : 3
    o.userData = { species: id, cruise: length }
    o.scale.setScalar(length / 10)
    heroes[zone].push(o)
    routes.push({ o, x, y, z, angle, phase, zone })
  }
  cruise(model(39), 39, -0.28, 0.28, 1.9, 5.5, 0.32, 0)
  cruise(model(40), 40, -3.38, -1.75, 0.24, 3.84, 2.62, 2)
  cruise(model(41), 41, 4.34, -1.03, -1.78, 4.69, -0.44, 3.4)
  cruise(whaleShark.clone(), 0, 2.38, 3.28, -5.4, 8.7, 2.94, 4.9)
  cruise(model(42), 42, 0.16, 0.86, -4.6, 12.8, 0.39, 0)
  const orca = model(43)
  cruise(orca, 43, 2.3, -2.09, 1.06, 5.08, 2.66, 3.8)
  cruise(model(44), 44, -7.16, -4.75, -11.13, 12.8, 2.6, 1.54)
  cruise(model(45), 45, 6.84, 6.94, -16.3, 21.7, 2.83, 3.03)
  cruise(orca.clone(), 43, 6.95, -1.22, -2.29, 3.47, 2.69, 3.8)
  return (t, zone) => {
    for (const { o, x, y, z, angle, phase, zone: area } of routes) {
      if (zone !== area) continue
      // Swim tangent to the arc, including at the far end of the circuit.
      const radius = Math.max(2.2, o.userData.cruise * 0.59)
      const sign = cos(angle) < 0 ? -1 : 1
      const a0 = Math.atan2(-sin(angle), Math.abs(cos(angle)))
      const w = t * (0.06 + 0.16 / radius)
      const a = w + a0
      o.position.set(
        x - sign * radius * (sin(a) - sin(a0)),
        y + 0.41 * sin(w * 1.8 + phase),
        z + radius * (cos(a) - cos(a0)),
      )
      o.rotation.set(
        0.22 + 0.22 * sin(w * 2 + phase),
        Math.atan2(-sin(a), sign * cos(a)),
        0.075 * cos(w * 1.8 + phase),
        'YXZ',
      )
    }
  }
}
