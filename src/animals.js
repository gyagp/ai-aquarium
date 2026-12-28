import { bottomEntries } from './benthic-data.js'
import { reefFish } from './reef-families.js'
import { jellyEntries } from './jelly-data.js'
import { seabedEntries } from './seabed.js'
import * as T from 'three/webgpu'
import { Form, V, C, TAU, sin, cos, abs, pow, spline } from './geometry.js'
import { material } from './ocean.js'

// Each cross section gives x, half-height, half-width and vertical offset.
function body(g, rows, n, m, paint, shark = false) {
  g.grid(
    n,
    m,
    (u, v) => {
      const [x, h, w, dy] = spline(rows, u)
      const y = cos(TAU * v),
        z = sin(TAU * v)
      const ridge = shark ? 1 + 0.042 * pow(abs(cos(y * 11)), 6) * sin(u * Math.PI) : 1
      const Y = y * h + dy,
        Z = z * w * ridge
      const color = paint(x, y, z, Y, Z)
      return [x, Y, Z, color, shark ? (x + 4.65) / 8 : u, v]
    },
    true,
  )
}
// Foil sections from root to tip. The longitudinal axis is X.
export function fin(g, rows, col, side = 0, pattern = false, N = 18) {
  g.grid(
    pattern ? 32 : 12,
    N,
    (u, v) => {
      const [a, b, d, y = 0] = spline(rows, v)
      const x = (a + b) / 2 + (cos(TAU * u) * (b - a)) / 2
      const thickness = (b - a) * sin(TAU * u) * 0.057
      const c = typeof col === 'function' ? col(v, u) : col
      const Y = side ? y + thickness : d,
        Z = side ? side * d : thickness + y
      return [x, Y, Z, c, pattern ? 2 + (x + 4.65) / 8 : -1, pattern ? (Y + Z) * 0.22 : v]
    },
    side < 0 || (!side && rows.at(-1)[2] > rows[0][2]),
  )
}
export function eye(g, x, y, z, r, s, large = false) {
  const rgb = [0x092132, 0xe2bc72, 0x020712, 0xffffff]
  for (const [i, k] of [1, 0.8, 0.64, 0.18].entries()) {
    const a = r * k
    g.oval(
      x - (i === 3 ? 0.19 : 0) * r,
      y + (i === 3 ? 0.28 : 0) * r,
      s * (z + i * r * 0.14),
      a,
      a,
      a * 0.53,
      C(rgb[i]),
      large ? 16 : 7,
      large ? 10 : 5,
    )
  }
}
export function whale() {
  const g = new Form(),
    back = C(0x205575),
    belly = C(0xc4dddd)
  const rows = [
    [-4.45, 0.012, 0.05, -0.09],
    [-4.39, 0.13, 0.61, -0.06],
    [-4.24, 0.26, 0.86, -0.04],
    [-3.89, 0.409, 0.974, -0.012],
    [-3.47, 0.539, 1, 0],
    [-2.81, 0.728, 0.946, 0.02],
    [-2.01, 0.843, 0.909, 0.055],
    [-1.1, 0.851, 0.834, 0.064],
    [-0.24, 0.76, 0.704, 0.05],
    [0.51, 0.602, 0.528, 0.044],
    [1.25, 0.423, 0.361, 0.028],
    [1.98, 0.298, 0.245, 0.021],
    [2.6, 0.185, 0.15, 0.045],
    [3.12, 0.143, 0.113, 0.063],
    [3.4, 0.078, 0.062, 0.064],
    [3.5, 0.002, 0.001, 0.06],
  ]
  body(
    g,
    rows,
    214,
    158,
    (x, y, z, Y) => {
      const line = -0.34 + 0.048 * sin(x * 2) + 0.018 * sin(x * 19) + 0.035 * sin(57 * x + Y * 12)
      return back
        .clone()
        .multiplyScalar(0.65 + y * 0.36 + 0.117 * pow(cos(y * 11), 8))
        .lerp(belly, T.MathUtils.smoothstep(line - y, -0.09, 0.12))
    },
    true,
  )
  // Reserve a separate UV range for eyes, mouth and gills.
  const faceStart = g.uv.length
  for (const s of [-1, 1]) {
    eye(g, -3.88, -0.018, 1.006, 0.071, s, true)
    for (let i = 0; i < 5; i++) {
      const t = (5.3 + i * 0.255) / 15
      const [x, h, w, dy] = spline(rows, t)
      const curve = Array.from({ length: 17 }, (_, j) => {
        const a = (j / 16) * 0.91 - 0.46
        return V(
          x + 0.061 * cos(a * 5),
          dy + h * sin(a),
          s * (w * cos(a) + 0.029 * pow(abs(cos(sin(a) * 11)), 6) + 0.009),
        )
      })
      g.tube(curve, (v) => 0.028 * sin(v * 3.14), C(0x010611))
      g.tube(
        curve.map((p) => p.add(V(-0.042, 0, s * 0.003))),
        (v) => 0.023 * sin(Math.PI * v),
        C(0x467489),
        9,
      )
    }
    fin(
      g,
      [
        [-2.09, -0.58, 0.62, -0.17],
        [-1.86, -0.72, 1.19, -0.36],
        [-1.34, -0.48, 1.81, -0.56],
        [-0.55, 0.02, 2.46, -0.73],
        [0.24, 0.383, 2.86, -0.87],
        [0.49, 0.5, 2.91, -0.9],
      ],
      back,
      s,
      true,
      36,
    )
    fin(
      g,
      [
        [0.86, 1.65, 0.24, -0.22],
        [1.35, 1.87, 0.59, -0.39],
        [1.99, 2, 0.81, -0.53],
      ],
      back,
      s,
      true,
    )
    fin(
      g,
      [
        [2.48, 3.28, 0.09, 0],
        [3.01, 3.38, 0.23, 0.05],
        [3.42, 3.43, 0.24, 0.06],
      ],
      back,
      s,
      true,
    )
  }
  const lip = Array.from({ length: 85 }, (_, i) => {
    const a = i / 42 - 1
    const [x, h, w, dy] = spline(rows, (0.08 + 2.8 * pow(abs(a), 1.47)) / (rows.length - 1))
    const angle = -0.23 + 0.115 * a * a
    return V(x - 0.014, dy + h * sin(angle), Math.sign(a) * w * cos(angle) * 1.013)
  })
  g.tube(lip, (v) => 0.042 * pow(sin(Math.PI * v), 0.45), C(0x011021), 10)
  g.tube(
    lip.map((p) => p.add(V(0.014, -0.045, 0))),
    (v) => 0.023 * sin(v * Math.PI),
    belly,
  )
  fin(
    g,
    [
      [-1.06, 0.68, 0.59],
      [-0.8, 0.47, 0.986],
      [-0.46, 0.42, 1.42],
      [-0.05, 0.5, 1.85],
      [0.24, 0.44, 2],
      [0.37, 0.38, 1.99],
    ],
    back,
    0,
    true,
    35,
  )
  fin(
    g,
    [
      [1.7, 2.48, 0.2],
      [2.14, 2.46, 0.62],
      [2.38, 2.39, 0.68],
    ],
    back,
    0,
    true,
  )
  fin(
    g,
    [
      [1.91, 2.59, -0.12],
      [2.44, 2.64, -0.39],
      [2.7, 2.71, -0.41],
    ],
    back,
  )
  fin(
    g,
    [
      [2.88, 3.61, 0.013],
      [3.34, 3.83, 0.6],
      [3.78, 4.19, 1.26],
      [4.31, 4.56, 1.89],
      [4.76, 4.77, 2.17],
    ],
    back,
    0,
    true,
    36,
  )
  fin(
    g,
    [
      [3, 3.57, 0.1],
      [3.36, 3.74, -0.36],
      [3.86, 4.27, -1],
      [4.57, 4.58, -1.38],
    ],
    back,
    0,
    true,
    28,
  )
  for (let i = faceStart; i < g.uv.length; i += 2) if (g.uv[i] < 1.5) g.uv[i] = -1
  return g.mesh(material('shark'))
}
export const species = [
  [
    'Whale shark',
    'Rhincodon typus',
    'The largest fish in the world filters plankton through its wide mouth. Each whale shark has a unique pattern of spots.',
  ],
  [
    'Lyretail anthias',
    'Pseudanthias squamipinnis',
    'These fish hover above the reef facing the current, ready to catch passing plankton.',
  ],
  [
    'Moorish idol',
    'Zanclus cornutus',
    'A long dorsal streamer trails behind this fish. Its narrow snout reaches sponges deep inside reef crevices.',
  ],
  [
    'Yellow tang',
    'Zebrasoma flavescens',
    'This bright yellow grazer makes room for coral to grow by cropping algae on the reef.',
  ],
  [
    'Regal blue tang',
    'Paracanthurus hepatus',
    'Look for a dark palette-shaped marking and yellow tail. This tang shelters between coral branches.',
  ],
  [
    'Schooling jacks',
    'Carangidae',
    'Their silver flanks flash together on a turn, making it difficult for a predator to single out one fish.',
  ],
  [
    'Giant manta ray',
    'Mobula birostris',
    'Large pectoral fins power its glide. The two lobes beside the mouth guide plankton into it.',
  ],
  jellyEntries[0],
  [
    'Emperor angelfish',
    'Pomacanthus imperator',
    'Adults have yellow and blue stripes. Juveniles wear a very different pattern of concentric rings.',
  ],
  [
    'Threadfin butterflyfish',
    'Chaetodon auriga',
    'Its narrow snout picks small invertebrates from crevices in the reef.',
  ],
  [
    'Powder blue tang',
    'Acanthurus leucosternon',
    'Look for a dark face and a bright white patch at the throat. It patrols the reef flat in search of algae.',
  ],
  [
    'Foxface rabbitfish',
    'Siganus vulpinus',
    'The black and white mask stands out against a lemon-yellow body. Its dorsal spines are venomous.',
  ],
  [
    'Raccoon butterflyfish',
    'Chaetodon lunula',
    'A dark mask surrounds the eyes. This butterflyfish hunts bottom-dwelling invertebrates after dusk.',
  ],
  [
    'Blue-green chromis',
    'Chromis viridis',
    'The school retreats into branching coral at the first sign of danger.',
  ],
  [
    'Oriental sweetlips',
    'Plectorhinchus vittatus',
    'Look for striped flanks and spotted yellow fins. This fish shelters by day and hunts small animals at night.',
  ],
  [
    'Bridled parrotfish',
    'Scarus frenatus',
    'Its beak scrapes algae off the reef. Ground coral skeletons pass through the fish as fine sand.',
  ],
  [
    'Humbug damselfish',
    'Dascyllus aruanus',
    'Black and white bands blend into shadows cast by branching corals.',
  ],
  [
    'Honeycomb coral',
    'Goniastrea favulus',
    'Each honeycomb-shaped cup in this skeleton once held a single coral polyp.',
  ],
  [
    'Lobe coral',
    'Porites lobata',
    'Slow growth leaves bands in the skeleton that preserve a record of ocean conditions.',
  ],
  [
    'Fused staghorn coral',
    'Acropora prolifera',
    'This Caribbean hybrid grows a network of branches where small fish can hide.',
  ],
  [
    'Branching coral',
    'Madrepora formosa',
    'A lattice of slender branches creates sheltered spaces for small reef animals.',
  ],
  ['Leaf coral', 'Agaricia speciosa', 'The skeleton grows into thin plates covered in winding ridges.'],
  [
    'Plate coral',
    'Leptoseris cailletti',
    'Wide, flat plates help this coral capture the faint light that reaches deeper water.',
  ],
  [
    'Lace coral',
    'Distichopora borealis',
    'This branching hydrozoan has rows of tiny pores along its skeleton.',
  ],
  [
    'Conical branch coral',
    'Madrepora conigera',
    'Conical projections cover the branches and give the skeleton a complex surface.',
  ],
  [
    'Cauliflower coral',
    'Pocillopora grandis',
    'Short, stout branches covered in bumps form pockets of shelter for other reef organisms.',
  ],
  [
    'Spider conch shell',
    'Lambis',
    'The outer lip spreads into fingerlike projections. Empty shells offer shelter to other animals.',
  ],
  ...seabedEntries,
  [
    'Green sea turtle',
    'Chelonia mydas',
    'Front flippers propel the turtle while the rear pair steer. Adults graze on seagrass and algae and surface to breathe.',
  ],
  [
    'Great white shark',
    'Carcharodon carcharias',
    'Look for the conical snout and the sharp boundary between the gray back and white belly.',
  ],
  [
    'Great hammerhead',
    'Sphyrna mokarran',
    'Eyes sit at the ends of the wide head. The tall, curved first dorsal fin is another useful field mark.',
  ],
  [
    'Tiger shark',
    'Galeocerdo cuvier',
    'Dark bands run down the flanks. They are most distinct in young sharks.',
  ],
  [
    'Humpback whale',
    'Megaptera novaeangliae',
    'Bumps line the leading edges of its long flippers. The pleats under its throat expand to engulf schools of fish.',
  ],
  [
    'Orca',
    'Orcinus orca',
    'The largest member of the dolphin family has a white patch above and behind each eye and a gray saddle behind the dorsal fin.',
  ],
  [
    'Sperm whale',
    'Physeter macrocephalus',
    'The enormous square head contains the spermaceti organ. Sperm whales use echolocation to hunt squid at depth.',
  ],
  [
    'Blue whale',
    'Balaenoptera musculus',
    'The largest animal on Earth has a broad, flat head, mottled blue-gray skin and a small dorsal fin close to the tail.',
  ],
  ...jellyEntries.slice(1),
  ...reefFish.map(([, name, latin, , note]) => [name, latin, note]),
  ...bottomEntries.map(([name, latin, , note]) => [name, latin, note]),
]
export function fish() {
  // Scad with a forked tail, separate fins and a reflective lateral line.
  const g = new Form(),
    back = C(0x4a8794),
    silver = C(0xdbf2fa)
  body(
    g,
    [
      [-0.48, 0.002, 0.001, 0],
      [-0.29, 0.086, 0.055, 0],
      [-0.08, 0.101, 0.056, 0],
      [0.192, 0.065, 0.039, 0.006],
      [0.34, 0.024, 0.014, 0],
    ],
    21,
    14,
    (x, y) =>
      back
        .clone()
        .lerp(silver, Math.min(1, 0.79 - y * 0.79))
        .multiplyScalar(1 + 0.28 * cos(x * 115) * Math.max(0, 1 - abs(y * 2))),
  )
  for (const side of [-1, 1])
    fin(
      g,
      [
        [0.27, 0.37, 0],
        [0.36, 0.438, 0.062 * side],
        [0.475, 0.49, 0.139 * side],
      ],
      back,
      0,
      false,
      3,
    )
  for (const s of [-1, 1]) {
    for (const [r, z, color] of [
      [0.028, 0.047, 0xdade99],
      [0.019, 0.054, 0x02091c],
    ]) {
      g.oval(-0.305, 0.014, s * z, r, r, 0.009, C(color), 7, 5)
    }
    fin(
      g,
      [
        [-0.21, -0.1, 0.038, 0],
        [-0.1, -0.044, 0.071, -0.03],
        [0.028, 0.029, 0.087, -0.048],
      ],
      back,
      s,
      false,
      3,
    )
  }
  fin(
    g,
    [
      [-0.19, 0.21, 0.053],
      [-0.12, 0.1, 0.11],
      [-0.073, -0.065, 0.166],
    ],
    back,
    0,
    false,
    4,
  )
  return g.build()
}
export function manta() {
  const g = new Form(),
    ink = C(0x082443),
    silk = C(0xe1fcff)
  for (const s of [-1, 1]) {
    g.grid(
      44,
      56,
      (u, v) => {
        const a = TAU * u
        const [l, r, h, dy] = spline(
          [
            [-1.57, 1.61, 0.404, 0],
            [-1.49, 1.45, 0.29, 0.04],
            [-1.27, 1.12, 0.185, 0.044],
            [-0.72, 0.95, 0.13, 0.025],
            [-0.098, 1.04, 0.086, 0.048],
            [0.52, 1.14, 0.048, 0.158],
            [1.45, 1.47, 0.005, 0.333],
          ],
          v,
        )
        const x = (l + r) / 2 + ((r - l) * cos(a)) / 2,
          y = sin(a)
        const patch = v > 0.076 && v < 0.53 && abs(x + 1.15 - v * 2.5) < 0.48 - v * 0.76
        return [x, y * h + dy, s * v * 4, y < -0.12 ? silk : patch ? C(0x75b4d3) : ink]
      },
      s < 0,
    )
    g.tube(
      [V(-1, 0.02, s * 0.6), V(-1.6, 0.012, s * 0.71), V(-1.93, 0.015, s * 0.68), V(-2.18, 0.17, s * 0.54)],
      (v) => 0.2 - 0.15 * v,
      ink,
      14,
    )
    eye(g, -1.48, 0.07, 0.81, 0.092, s, true)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = -1.13 + i * 0.18
      g.tube(
        Array.from({ length: 10 }, (_, k) => {
          const z = 0.19 + 0.072 * k
          return V(x - 0.13 * sin(k * 0.36), -0.399 + 0.109 * z + 0.08 * x * x, s * z)
        }),
        (v) => 0.023 * sin(Math.PI * v),
        ink,
      )
    }
  }
  g.oval(-1.519, -0.013, 0, 0.079, 0.086, 0.637, ink, 32, 10)
  g.tube([V(1, 0, 0), V(1.8, -0.1, 0), V(2.8, -0.21, 0), V(4, -0.38, 0)], (v) => 0.082 - 0.078 * v, ink)
  fin(
    g,
    [
      [0.62, 1.6, 0.087],
      [1.04, 1.47, 0.52],
      [1.36, 1.38, 0.598],
    ],
    ink,
  )
  return g.mesh(material('ray'))
}
