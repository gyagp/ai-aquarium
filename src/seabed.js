import * as T from 'three/webgpu'
import { C, Form, V, sin, cos, pow, TAU, rand, pick, spline } from './geometry.js'
import { material, shadowAt } from './ocean.js'

export const seabedEntries = [
  [
    'Sea star',
    'Asteroidea',
    'Small spines cover the upper side. Tube feet on the underside help the animal move and capture prey.',
  ],
  [
    'Long-spined sea urchin',
    'Diadema',
    'Long spines discourage predators. At night the urchin leaves rock crevices to graze on algae.',
  ],
  [
    'Giant clam',
    'Tridacna',
    'The blue-green mantle hosts symbiotic algae. The fluted shell protects the soft tissues inside.',
  ],
  [
    'Sea cucumber',
    'Holothuroidea',
    'This slow-moving animal processes organic matter in the sediment and leaves fine sand behind.',
  ],
  [
    'Scallop shell',
    'Pectinidae',
    'Ribs radiate from the hinge. Curved growth lines record the expansion of the shell.',
  ],
  [
    'Amphora',
    'Amphora',
    'These narrow-necked vessels carried goods by sea. The opening now shelters small reef animals.',
  ],
  [
    'Anchor and chain',
    'Admiralty anchor',
    'Two curved flukes branch from a long shank. Corrosion leaves a mottled surface on the chain.',
  ],
  [
    'Wreck timbers',
    'Hull frames',
    'A row of curved wooden ribs rises from the sediment that covers the rest of the hull.',
  ],
  ['Old coins', 'Copper alloy', 'Seawater has left a green patina on the metal. Take only photographs.'],
  ['Basalt columns', 'Columnar basalt', 'Cooling lava shrinks and fractures into long polygonal columns.'],
  [
    'Feather duster worm',
    'Sabellidae',
    'A feathery crown extends from the tube to filter tiny particles from the water.',
  ],
]
function star() {
  const g = new Form(),
    red = C(0xf45c23),
    rim = C(0xffca67)
  g.oval(0, 0.054, 0, 0.173, 0.092, 0.173, red, 28, 10)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      dx = cos(a),
      dz = sin(a)
    g.grid(22, 28, (u, v) => {
      const r = 0.07 + 0.49 * v,
        w = 0.113 * pow(1 - v, 0.68),
        d = w * cos(u * TAU) + sin(v * 4) * 0.018
      const k = pow(0.5 + 0.5 * cos(u * TAU * 8), 4) * pow(0.5 + 0.5 * cos(v * TAU * 11), 3)
      return [
        dx * r + dz * d,
        0.046 + sin(u * TAU) * w * 0.84 + 0.014 * k - d * 0.09,
        dz * r - dx * d,
        red.clone().lerp(rim, k),
      ]
    })
    for (let j = 0; j < 9; j++) {
      const r = 0.11 + j * 0.046
      g.oval(dx * r, 0.139 - j * 0.007, dz * r, 0.019, 0.017, 0.019, rim, 7, 4)
    }
  }
  return g
}
function urchin() {
  const g = new Form(),
    base = C(0x100921),
    tip = C(0x6c437c)
  g.oval(0, 0.13, 0, 0.15, 0.14, 0.15, base, 18, 15)
  for (let i = 0; i < 214; i++) {
    const a = 2.39996 * i,
      b = Math.acos(rand(-0.23, 1))
    const n = V(cos(a) * sin(b), cos(b), sin(a) * sin(b)),
      c = V(0, 0.128, 0)
    g.tube(
      [0.103, 0.187, rand(0.24, 0.546)].map((r) => c.clone().addScaledVector(n, r)),
      (v) => 0.009 * (1 - v * 0.98),
      (v) => base.clone().lerp(tip, v * v),
      5,
    )
  }
  return g
}
function clam() {
  const g = new Form()
  for (const side of [-1, 1]) {
    g.grid(
      96,
      24,
      (u, v) => {
        const x = u * 2 - 1,
          r = Math.sqrt(1 - x * x),
          fold = cos(x * 14) * 0.031
        const a = v * 1.63,
          d = r * (0.19 * sin(a) + fold)
        return [
          x * 0.48,
          r * 0.39 * (1 - cos(a)) + 0.018 + 0.057 * cos(x * 14) * v,
          side * d,
          C(0xc3aa8a).multiplyScalar(0.19 + 0.39 * v + 0.17 * cos(x * 14) + 0.1 * sin(v * 72)),
        ]
      },
      side < 0,
    )
    g.grid(
      128,
      22,
      (u, v) => {
        const x = u * 2 - 1,
          r = Math.sqrt(1 - x * x),
          stripe = sin(x * 97 + sin(v * 18) * 2)
        const k = 0.5 + 0.5 * cos(x * 14)
        const pigment = C(0x08186b).lerp(C(0x10efdb), (0.22 + 0.62 * k) * pow(0.5 + 0.5 * stripe, 2))
        return [
          x * 0.49,
          r * (0.412 + 0.06 * sin(v * 3.4)) + 0.055 * cos(x * 14) + 0.06,
          side * v * r * (0.207 + 0.044 * k),
          pigment,
        ]
      },
      side > 0,
    )
  }
  return g
}
function cucumber() {
  const g = new Form()
  g.grid(42, 55, (u, v) => {
    const r = 0.133 * pow(sin(Math.PI * v), 0.33)
    const k = pow((1 + cos(TAU * u * 9)) * 0.5, 5) * pow((1 + cos(v * TAU * 11 + u * 25)) * 0.5, 4)
    return [
      v - 0.5,
      0.078 + (r + k * 0.035) * sin(u * TAU),
      0.111 * sin(v * 4.3) + r * cos(TAU * u),
      C(0x612f21).lerp(C(0xe6a372), k),
    ]
  })
  return g
}
function fanShell() {
  const g = new Form()
  g.grid(74, 32, (u, v) => {
    const a = (u - 0.5) * 1.96,
      r = v * (0.84 + 0.012 * cos(108 * u))
    return [
      r * sin(a),
      0.035 + 0.135 * sin(v * 3.08) + 0.025 * cos(108 * u) * v,
      r * cos(a) - 0.48,
      C(0xffceb5).lerp(C(0xbb5739), 0.32 + 0.24 * cos(108 * u) + 0.18 * sin(37 * v)),
    ]
  })
  return g
}
function amphora() {
  const g = new Form(),
    clay = C(0xb76537)
  const rows = [
    [0, -0.18],
    [0.105, 0.08],
    [0.283, 0.44],
    [0.303, 0.68],
    [0.246, 0.82],
    [0.129, 0.9],
    [0.102, 1.13],
    [0.142, 1.16],
    [0.132, 1.205],
    [0.098, 1.19],
    [0.083, 1.1],
    [0.082, 0.88],
    [0, 0.8],
  ]
  g.grid(
    56,
    96,
    (u, v) => {
      const [r, y] = spline(rows, v)
      const rings = Math.abs(y - 0.72) < 0.026 || Math.abs(y - 0.6) < 0.009 || Math.abs(y - 0.94) < 0.02
      const pigment = (rings ? C(0x402723) : clay.clone()).multiplyScalar(
        v > 0.77 ? 0.13 : 0.49 + y * 0.38 + 0.064 * cos(y * 142) + 0.095 * sin(u * 15 + y * 9),
      )
      return [r * cos(u * TAU), y, r * sin(u * TAU), pigment]
    },
    true,
  )
  for (const s of [-1, 1]) {
    const path = Array.from({ length: 23 }, (_, i) => {
      const a = i / 22
      return V(s * (0.105 + 0.17 * sin(a * 2.46) + a * 0.053), 1.099 - 0.321 * a + 0.056 * sin(a * 5), 0)
    })
    g.tube(path, 0.034, clay, 12)
  }
  return g
}
function anchor() {
  const g = new Form(),
    iron = C(0x454343)
  const shaft = (p, r) =>
    g.tube(p, r, (v, u) => iron.clone().lerp(C(0x9b4527), 0.47 + 0.25 * cos(u * 19 + v * 11)), 12)
  shaft([V(0, 0.1, 0), V(0, 1.57, 0)], 0.071)
  shaft([V(-0.55, 1.33, 0), V(0.56, 1.33, 0)], 0.048)
  for (const s of [-1, 1]) {
    const path = Array.from({ length: 18 }, (_, i) => V(s * i * 0.04, 0.1 + 0.45 * pow(i / 17, 2.3), 0))
    shaft(path, (v) => 0.071 - 0.024 * v)
    shaft([path.at(-1), V(s * 0.697, 0.59, 0), V(s * 0.79, 0.88, 0)], (v) => [0.123, 0.109, 0.001][v * 2])
  }
  for (let i = 0; i < 19; i++) {
    const p = Array.from({ length: 21 }, (_, j) => {
      const a = (TAU * j) / 20,
        x = -i * 0.16 + 0.13 * cos(a),
        y = 1.63 - 1.57 * Math.sin((i / 18) * Math.PI * 0.5) + 0.084 * sin(a) * (i % 2 ? 0 : 1),
        z = 0.087 * sin(a) * (i % 2)
      return V(x, y, z)
    })
    shaft(p, 0.023)
  }
  return g
}
function timber() {
  const g = new Form(),
    oak = C(0x623421)
  for (let i = -6; i <= 6; i++) {
    const h = rand(0.8, 2.58)
    g.tube(
      Array.from({ length: 15 }, (_, j) => {
        const a = j / 14
        return V(0.8 * cos(a * 1.94), a * h, i * 0.56)
      }),
      (v) => 0.13 - 0.054 * v,
      (v, u) => oak.clone().multiplyScalar(0.2 + v * 0.83 + 0.11 * sin(139 * u)),
      8,
    )
  }
  for (let i = 0; i < 4; i++) {
    g.tube(
      Array.from({ length: 22 }, (_, j) =>
        V(0.72 - i * 0.097, 0.16 + i * 0.18 + 0.08 * sin(j * 0.2), -3.5 + 0.32 * j),
      ),
      0.122,
      oak,
      6,
    )
  }
  return g
}
function coins() {
  const g = new Form()
  for (let i = 0; i < 45; i++) {
    const x = rand(-0.46, 0.46),
      z = rand(-0.33, 0.33),
      y = rand(0.015, 0.094)
    const c = pick([C(0xf4b746), C(0x66a889), C(0xa48141)])
    g.grid(
      24,
      5,
      (u, v) => {
        const rad = [0.001, 0.064, 0.066, 0.063, 0.05, 0.001][v * 5]
        return [
          x + rad * cos(TAU * u),
          y + [0, 0, 0.014, 0.019, 0.012, 0.014][v * 5] + 0.009 * cos(TAU * u),
          z + rad * sin(TAU * u),
          c.clone().multiplyScalar(0.78 + 0.25 * cos(TAU * u * 5)),
        ]
      },
      true,
    )
  }
  return g
}
function basalt() {
  const g = new Form()
  for (let j = 0; j < 34; j++) {
    const x = rand(-1, 1),
      z = rand(-1, 1),
      h = rand(0.18, 1.25),
      r = rand(0.12, 0.26)
    g.grid(
      6,
      5,
      (u, v) => {
        const a = u * TAU + j,
          radius = r * [0.97, 1, 0.99, 0.91, 0.78, 0][v * 5]
        return [
          x + cos(a) * radius,
          [0, 0.49, 0.91, 0.95, 1, 1][v * 5] * h + 0.026 * sin(a),
          z + sin(a) * radius,
          C(0x3a4b52).multiplyScalar(0.17 + v * 0.63),
        ]
      },
      true,
    )
  }
  return g
}
function worms() {
  const g = new Form()
  for (let i = 0; i < 8; i++) {
    const x = rand(-0.35, 0.35),
      z = rand(-0.3, 0.3),
      h = rand(0.2, 0.56)
    g.tube([V(x, -0.18, z), V(x, h, z)], 0.035, C(0x93876a))
    for (let j = 0; j < 48; j++) {
      const a = (j * TAU) / 48
      g.tube(
        [0, 0.42, 1].map((v) => V(x + cos(a) * 0.18 * v, h + 0.24 * v - 0.11 * v * v, z + sin(a) * 0.18 * v)),
        (v) => 0.008 * (1 - 0.55 * v),
        (v) => C(v === 0.5 ? 0x642932 : 0xff9952),
        4,
      )
    }
  }
  return g
}
// Static props are instanced by species, with contact occlusion on the sand.
export function seabed(scene, targets, floor) {
  const group = new T.Group(),
    m = material('benthos')
  function place(make, id, points) {
    const g = make().build(),
      mesh = new T.InstancedMesh(g, id >= 32 && id <= 34 ? material('benthos', id) : m, points.length)
    mesh.userData = { fixed: true, species: id }
    const o = new T.Object3D()
    for (const [i, [x, z, s, angle = rand(0, TAU), tilt = 0, y = 0]] of points.entries()) {
      o.position.set(x, floor(x, z) + y, z)
      o.rotation.set(tilt, angle, 0.055 * sin(i), 'YXZ')
      o.scale.setScalar(s)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      shadowAt(x, z, s * (id === 32 ? 0.55 : id === 36 ? 1.72 : 1), 0.87)
    }
    targets.push(mesh)
    group.add(mesh)
  }
  place(star, 27, [
    [-1.34, 2.21, 0.84],
    [1.21, 1.44, 0.55],
    [-0.7, 5.25, 0.62],
    [-0.78, -1.51, 0.93],
    [1.43, 7, 0.72],
  ])
  place(urchin, 28, [
    [-1.74, 1.5, 0.78],
    [1.74, 2.64, 0.7],
    [1.16, -1, 0.73],
    [-2.09, 5.8, 0.71],
  ])
  place(clam, 29, [
    [1.37, -1.06, 1.29, 0.37],
    [-1.61, 0.63, 0.8, -0.25],
    [0.88, 5, 0.64, 0.8],
  ])
  place(cucumber, 30, [
    [-0.37, 3.6, 0.68, -0.3],
    [0.42, 7.21, 0.66, 1.8],
  ])
  place(
    fanShell,
    31,
    Array.from({ length: 32 }, () => [rand(-2.6, 2.6), rand(-2, 9), rand(0.083, 0.34)]),
  )
  place(amphora, 32, [
    [-1.92, 10.05, 1.12, 0.42, 0.22],
    [-1.16, 10.3, 1.02, 0.4, -0.18],
    [-1.48, 10.65, 1.21, 1.2, 1.41, 0.19],
    [2.39, 10.24, 1.36, 0.72, 0.18],
  ])
  place(anchor, 33, [[-0.68, 13.48, 1.24, -0.32, -0.31]])
  place(timber, 34, [
    [5.44, 11.5, 1.33, -0.28],
    [3.21, 15.96, 0.94, 0.72],
  ])
  place(coins, 35, [
    [-0.79, 9.48, 0.91],
    [-0.24, 10.26, 0.72],
  ])
  place(basalt, 36, [
    [-6, 10, 2.6],
    [4.88, 8, 1.86],
    [-3.6, -4, 1.58],
    [5.3, -9, 2.8],
  ])
  place(worms, 37, [
    [-1.79, 2.94, 0.9],
    [1.84, 0.77, 1.34],
    [1.27, 4.6, 0.7],
  ])
  scene.add(group)
  return (zone) => (group.position.y = [0, -6, -4, -8, -55, -3.7, 0, -55][zone])
}
