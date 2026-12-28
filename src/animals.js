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
    'Look for the dark T between two pale shoulder patches on its back. A pair of rolled fins beside the mouth helps funnel in plankton.',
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
// Project a continuous dorsal pattern across the disc, independent of mesh density.
// Coordinates here are half-span and longitudinal distance from the disc centre.
function mantaMarkings() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, 2048, 1024)
  ctx.translate(1024, 512)
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(256 * side, 256)
    // Straight anterior shoulder margins leave a dark T behind the head.
    const fade = ctx.createLinearGradient(0.44, -1.05, 1.54, 0.17)
    fade.addColorStop(0, '#fffeff')
    fade.addColorStop(0.57, '#aaaaaa')
    fade.addColorStop(1, '#171717')
    ctx.fillStyle = fade
    const shift = side * 0.024
    ctx.beginPath()
    ctx.moveTo(0.216, -0.971)
    ctx.bezierCurveTo(0.48, -0.999, 0.806, -1.021, 1.017, -0.994)
    ctx.bezierCurveTo(1.176, -0.962, 1.29, -0.84, 1.454, -0.68)
    ctx.bezierCurveTo(1.28, -0.754, 1.137, -0.817, 1.051, -0.754)
    ctx.bezierCurveTo(0.936, -0.536, 0.915, -0.146, 0.79, 0.198 + shift)
    ctx.bezierCurveTo(0.691, -0.114, 0.538, -0.426, 0.427, -0.527)
    ctx.bezierCurveTo(0.298, -0.658, 0.205, -0.826, 0.216, -0.971)
    ctx.fill()
    const tip = ctx.createLinearGradient(3.12, 0, 4, 0)
    tip.addColorStop(0, 'black')
    tip.addColorStop(1, '#ededed')
    ctx.fillStyle = tip
    ctx.beginPath()
    ctx.moveTo(3.06, -0.52)
    ctx.lineTo(4, 0.02)
    ctx.lineTo(4, 0.61)
    ctx.bezierCurveTo(3.79, 0.21, 3.47, -0.19, 3.06, -0.52)
    ctx.fill()
    // Narrow pale seam where the dorsal fin meets the tail stock.
    ctx.fillStyle = '#777777'
    ctx.beginPath()
    ctx.moveTo(0.03, 1.17)
    ctx.quadraticCurveTo(0.119, 1.47, 0.045, 1.77)
    ctx.lineTo(0.03, 1.17)
    ctx.fill()
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.flipY = false
  texture.anisotropy = 4
  return texture
}
export function manta() {
  const g = new Form(),
    ink = C(0x101720),
    silk = C(0xe0e6e5)
  // Equally spaced stations across one half of the disc. At each station
  // specify the leading and trailing edges, half depth and vertical camber.
  // The shoulder joins a broad, convex leading edge. Behind the tip a
  // concave arc returns to the pelvic lobes on either side of the tail.
  const sections = [
    [-1.705, 2.04, 0.344, 0.005],
    [-1.702, 2.025, 0.341, 0.004],
    [-1.674, 1.99, 0.312, 0.008],
    [-1.492, 1.872, 0.265, 0.012],
    [-1.184, 1.484, 0.216, 0.021],
    [-1.072, 1.095, 0.178, 0.026],
    [-1.004, 0.752, 0.147, 0.032],
    [-0.937, 0.504, 0.123, 0.039],
    [-0.856, 0.332, 0.107, 0.042],
    [-0.759, 0.218, 0.091, 0.04],
    [-0.644, 0.152, 0.078, 0.032],
    [-0.514, 0.125, 0.064, 0.024],
    [-0.373, 0.127, 0.049, 0.021],
    [-0.214, 0.162, 0.032, 0.027],
    [-0.015, 0.245, 0.018, 0.042],
    [0.333, 0.333, 0.001, 0.067],
  ]
  function surface(x, z) {
    const [front, back, h, camber] = spline(sections, abs(z) / 4)
    const chord = (x - front) / (back - front)
    const thickness = h * Math.sqrt(Math.max(0, 4 * chord * (1 - chord))) * (1.265 - 0.68 * chord)
    const spine = Math.exp(-z * z * 64) * T.MathUtils.smoothstep(x, -0.41, 1.09)
    const shoulder = Math.exp(-((z - 0.61) ** 2) * 11 - (x + 0.51) ** 2 * 2.3)
    const rise = camber + 0.045 * spine + 0.038 * shoulder
    return [rise + thickness, rise - thickness * 0.88, chord]
  }
  const points = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
  for (const s of [-1, 1]) {
    // Keep the ventral colour and dorsal texture on separate UV islands.
    for (const dorsal of [true, false])
      g.grid(
        64,
        150,
        (u, v) => {
          const [front, back] = spline(sections, v)
          const x = front + (back - front) * (0.5 + 0.5 * cos((u + (dorsal ? 0 : 1)) * Math.PI)),
            z = 4 * v
          const [top, bottom, chord] = surface(x, z)
          let c = ink
          if (dorsal) {
            const line = 0.38 * Math.exp(-((z * 0.83 - x * 0.35) ** 2) * 21)
            c = ink.clone().lerp(C(0x374651), 0.17 + line + 0.17 * sin(chord * 11 + v * 6) ** 2)
          } else {
            const border = Math.max(
              T.MathUtils.smoothstep(chord, 0.78, 0.99),
              1 - T.MathUtils.smoothstep(chord, 0.01, 0.12),
            )
            c = silk.clone().lerp(ink, Math.max(border, T.MathUtils.smoothstep(v, 0.52, 0.995)))
          }
          return [
            x,
            dorsal ? top : bottom,
            s * z,
            c,
            dorsal ? 2.5 + s * v * 0.5 : 0,
            Math.min(1, 0.5 + x / 4),
          ]
        },
        s < 0,
      )
    // Rolled cephalic lobes, open towards the mouth and tapering at the tips.
    g.grid(
      44,
      52,
      (u, v) => {
        const a = (u - 0.5) * (3.75 + 1.43 * v) + 0.52
        const r = (0.176 - 0.091 * v) * (1 - 0.93 * v ** 12)
        return [
          -1.39 - 0.915 * v + 0.076 * v ** 8,
          0.009 + 0.126 * v * v + r * sin(a),
          s * (0.624 + 0.056 * sin(v * 3.2) - 0.272 * v ** 3 + r * cos(a)),
          ink.clone().lerp(C(0x6e7f8c), u ** 3),
        ]
      },
      s < 0,
    )
    g.oval(-1.407, 0.021, s * 0.731, 0.177, 0.127, 0.128, ink, 36, 20)
    eye(g, -1.432, 0.055, 0.843, 0.053, s, true)
    for (let i = 0; i < 5; i++) {
      const slit = points(28, (t) => {
        const z = 0.147 + (0.703 - 0.049 * i) * t,
          x = -1.061 + 0.174 * i - 0.106 * sin(Math.PI * t)
        return V(x, surface(x, z)[1] - 0.002, s * z)
      })
      g.tube(slit, (v) => 0.018 * sin(Math.PI * v), ink, 9)
    }
    // Pelvic fins hug the tail stock.
    fin(
      g,
      [
        [1.41, 2.018, 0.055, -0.018],
        [1.46, 2.167, 0.197, -0.021],
        [1.51, 2.17, 0.446, -0.042],
        [1.57, 2.089, 0.664, -0.048],
        [1.65, 1.701, 0.886, -0.036],
      ],
      ink,
      s,
      false,
      24,
    )
  }
  g.oval(-1.627, -0.05, 0, 0.068, 0.086, 0.632, C(0x03050a), 64, 22)
  g.tube(
    points(26, (t) => V(-1.666 + 0.049 * (t * 2 - 1) ** 2, -0.092 + 0.027 * cos(TAU * t), 1.23 * (t - 0.5))),
    0.018,
    C(0x525963),
  )
  g.tube(
    points(72, (t) => V(1.71 + 2.94 * t, 0.035 - 0.171 * t - 0.14 * t * t, 0)),
    (t) => 0.056 * (1 - t) ** 2 + 0.012,
    (t, u) => ink.clone().lerp(C(0x788583), 0.54 * Math.max(0, sin(TAU * u)) ** 5),
    14,
  )
  fin(
    g,
    [
      [1.21, 2.086, 0.077],
      [1.454, 1.936, 0.256],
      [1.677, 1.954, 0.402],
      [1.961, 1.989, 0.511],
    ],
    ink,
    0,
    false,
    36,
  )
  const mesh = g.mesh(material('ray', mantaMarkings()))
  mesh.userData.cruise = 8
  return mesh
}
