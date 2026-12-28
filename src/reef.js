import * as T from 'three/webgpu'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { Form, V, C, sin, cos, TAU, pow, abs, rand, pick } from './geometry.js'
import { material, shadowAt } from './ocean.js'

import { garden } from './collection.js'
const noise = new ImprovedNoise()
const f = (x, y, z) => noise.noise(x, y, z)
export const floor = (x, z) =>
  -4.45 -
  Math.max(0, Math.abs(z - 6) - 10) * 0.39 +
  0.23 * f(x * 0.34, z * 0.31, 0.1) +
  0.21 * sin(x * 0.56 + z * 0.2) +
  0.034 * sin(z * 16 + 1.9 * sin(x * 1.73) + z)
const sandColumns = 164,
  sandRows = 216
// Sample the same two triangles per cell used by Form.grid, including their diagonal.
function sandSurface(geometry) {
  const heights = geometry.attributes.position
  return (x, z) => {
    const col = (x / 42 + 0.5) * sandColumns,
      row = ((z + 24) / 46) * sandRows
    const i = Math.floor(col),
      j = Math.floor(row)
    const u = col - i,
      v = row - j,
      stride = sandColumns + 1,
      a = j * stride + i
    const b = heights.getY(a + 1),
      c = heights.getY(a + stride)
    return u + v <= 1
      ? (1 - u - v) * heights.getY(a) + u * b + v * c
      : (u + v - 1) * heights.getY(a + stride + 1) + (1 - v) * b + (1 - u) * c
  }
}
function sand() {
  const g = new Form()
  g.grid(
    sandColumns,
    sandRows,
    (u, v) => {
      const x = 42 * (u - 0.5),
        z = -24 + v * 46,
        y = floor(x, z)
      const edge = Math.max(0.065, 1.2 - abs(x) * 0.192)
      const c = C(0x98cef3).multiplyScalar(edge * (0.84 + f(x * 0.69, z * 0.52, 0.2) * 0.52))
      return [x, y, z, c]
    },
    true,
  )
  for (let i = 0; i < 770; i++) {
    const x = rand(-8, 8),
      z = rand(-9, 6),
      y = floor(x, z),
      r = pow(rand(), 3) * 0.085 + 0.014
    shadowAt(x, z, 2.36 * r, 0.8)
    g.oval(x, y - 0.012, z, r, r * 0.7, r * 0.86, C(pick([0x355967, 0x618d90, 0x2d7173])), 5, 3)
  }
  return g.mesh(material('sand'))
}
function rock(g, x, y, z, w, h, d, far = false) {
  const c = C(pick([0x144254, 0x164754, 0x174154, 0x184856, 0x123044]))
  g.oval(x, y, z, w, h, d, null, far ? 20 : 33, far ? 15 : 22, (X, Y, Z) => {
    const a = X * w + x,
      b = Y * h + y,
      k = Z * d + z
    const grain = f(a * 2, b * 3, k * 2) * 0.23 + f(a * 6, b * 8, k * 7) * 0.14
    const n = 1 + f(a, b * 1.45, k) * 0.28 + grain * 0.76
    const col = c.clone().lerp(C(0x487d68), Math.max(0, Y + grain) * 0.55)
    return [n, col.multiplyScalar((far ? 0.26 : 0.76) * (1 + grain * 3.3) * Math.max(0.09, 0.66 + Y * 0.65))]
  })
}
const tips = [0xff694c, 0xff3155, 0xff943d, 0xed76ca, 0xff4832, 0xc954ff]
function coral(g, x, y, z, size, fan = false) {
  const col = C(pick(tips)).multiplyScalar(2.34),
    end = col.clone().lerp(C(0xffefc4), 0.56)
  const angle = rand(-0.85, 0.85)
  const depth = fan ? 7 : 3
  function branch(p, a, l, r, level) {
    const mid = p.clone().addScaledVector(a, l * 0.49)
    mid.x += rand(-0.052, 0.052) * l
    const next = mid.clone().addScaledVector(a, l * 0.51)
    const intensity = 0.22 + 0.78 * (1 - level / (depth + 1))
    const shade = col.clone().multiplyScalar(intensity)
    g.tube(
      [p, mid, next],
      (v) => r * (1 - v * (level ? 0.34 : 0.83)),
      (v) => (level ? shade : shade.clone().lerp(end, v)),
      fan ? 4 : 5,
    )
    if (!level) return
    const n = fan ? 2 : 3
    for (let i = 0; i < n; i++) {
      const ang = angle + (fan ? i * Math.PI : rand(0, TAU)),
        k = rand(0.36, 0.98)
      const dir = a
        .clone()
        .add(V(cos(ang) * k, rand(-0.17, 0.45), sin(ang) * k))
        .normalize()
      branch(i === 1 && rand() < 0.58 ? mid : next, dir, l * rand(0.63, 0.89), r * 0.697, level - 1)
    }
  }
  for (let i = 0; i < 4; i++) {
    const b = angle + (fan ? (i % 2) * Math.PI : i * 1.56),
      a = rand(0.13, 1.18)
    branch(
      V(x, y, z),
      V(cos(b) * a, 1, sin(b) * a).normalize(),
      size * (fan ? 0.32 : 0.36),
      size * (fan ? 0.034 : 0.07),
      depth,
    )
  }
}
function sponge(g, x, y, z, s) {
  const c = C(pick([0xff7325, 0xffb232, 0xc25dc4, 0xd84e57]))
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4,
      r = s * rand(0.076, 0.152),
      h = s * rand(0.32, 0.95),
      w = k * s * 0.055
    g.grid(
      12,
      7,
      (u, v) => {
        const [rad, H, m] = [
          [0.48, 0, 0.23],
          [0.95, 0.54, 0.55],
          [1, 0.9, 0.87],
          [0.94, 0.992, 1.2],
          [0.76, 1, 1.6],
          [0.63, 0.94, 0.52],
          [0.48, 0.66, 0.05],
          [0, 0.5, 0],
        ][Math.round(v * 7)]
        const off = w * (H + 0.51)
        return [
          x + cos(a) * off + cos(u * TAU) * r * rad,
          y + h * H + 0.018 * sin(u * TAU * 3 + a),
          z + sin(a) * off + sin(u * TAU) * r * rad,
          c.clone().multiplyScalar(m),
        ]
      },
      true,
    )
  }
}
function plates(g, x, y, z, s) {
  const c = C(pick([0xc03c50, 0xc6732a, 0x008d92, 0x996fc2, 0xfb7044, 0xbd4772])).multiplyScalar(1.65)
  for (let i = 0; i < 12; i++) {
    const a = 2.4 * i,
      r = s * rand(0.28, 0.64),
      w = s * rand(0.12, 0.57)
    g.grid(32, 5, (u, v) => {
      const b = u * TAU,
        k = r * v * (1 + 0.113 * sin(5 * b + a) + 0.05 * sin(13 * b))
      const h = r * (0.22 * v + 0.086 * cos(8 * b + a) * v + 0.18 * sin(b) * v)
      const col = c
        .clone()
        .multiplyScalar(0.25 + 0.65 * v + 0.12 * sin(37 * b))
        .lerp(C(0xffd299), pow(v, 16) * 0.66)
      return [x + cos(a) * w + cos(b) * k, y + h + i * s * 0.047, z + sin(a) * w + sin(b) * k, col]
    })
  }
}
function grass(g, x, y, z, s, anemone) {
  const c = C(
    anemone ? pick([0xff7553, 0xec4a83, 0x9054e7, 0x1ccac5]) : pick([0x008670, 0x32b999, 0x619730, 0x118578]),
  )
  for (let i = 0; i < (anemone ? 47 : 18); i++) {
    const a = i * 2.4,
      h = s * rand(0.51, 1.29),
      w = s * rand(0.11, 0.52),
      b = rand(0, TAU)
    const path = Array.from({ length: 9 }, (_, j) => {
      const v = j / 8,
        d = w * (v * v + 0.42) + s * (0.11 * sin(5 * v + b))
      return V(x + cos(a) * d, y + v * h, z + sin(a) * d)
    })
    const tint = (v) =>
      c
        .clone()
        .multiplyScalar(0.057 + v * v * 1.2)
        .lerp(C(0xfff0bd), pow(v, 9) * (anemone ? 0.52 : 0.12))
    if (anemone) {
      const tip = path[8].clone()
      path.push(tip.clone().add(V(0, 0.037 * s, 0)), tip.clone().add(V(0, 0.049 * s, 0)))
      g.tube(path, (v) => s * (v === 1 ? 0.001 : v > 0.875 ? 0.039 : 0.036 + 0.022 * v), tint, 8)
    } else
      g.grid(2, 8, (u, v) => {
        const p = path[Math.round(v * 8)],
          d = (u - 0.5) * s * 0.082 * pow(sin(Math.PI * v), 0.54)
        return [p.x + d * cos(b + v), p.y, p.z + d * sin(b + v), tint(v).multiplyScalar(u === 0.5 ? 1 : 0.65)]
      })
  }
}
export function strait() {
  const cliff = new Form(),
    vines = new Form()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const y = i * 0.95 - 6,
        x = side * (8.72 + 0.65 * sin(y * 0.83) - 0.14 * y)
      rock(cliff, x, y, -4, rand(2.25, 3.82), 2.66, 3.6)
      grass(vines, x - side * 2.53, y, -3.6, rand(0.91, 2.86), false)
    }
    for (let i = 0; i < 40; i++) {
      const x = side * rand(4.35, 7.2),
        z = rand(0.13, 3),
        y = rand(-5.3, -4)
      const h = rand(3, 8.2)
      vines.grid(4, 44, (u, v) => {
        const a = v * 5 + x
        const w = (u - 0.5) * (0.34 + 0.04 * sin(79 * v)) * pow(sin(v * Math.PI), 0.63)
        const col = C(0x0b8d8d).multiplyScalar((0.27 + 0.83 * v) * (0.49 + 0.36 * cos(u * 12)))
        return [
          x + sin(v * 8 + z) * 0.35 + w * cos(a),
          y + v * h,
          z + 0.28 * sin(x + v * 7) + w * sin(a),
          col,
        ]
      })
    }
  }
  const arch = new T.Group()
  // Leave open water for a side-on view of the manta’s full wingspan.
  arch.position.z = -3.7
  arch.add(cliff.mesh(material('reef')), vines.mesh(material('grass')))
  return arch
}
// Cold-water Monterey kelp. Blades grow from buoyant fronds and
// share the grass current shader, with the flexible tip carrying more sway.
function kelpForest() {
  const kelp = new Form(),
    base = new Form()
  for (let i = 0; i < 42; i++) {
    const a = (TAU * i) / 42
    const x = (i % 2 ? -1 : 1) * (10.3 + 1.6 * cos(7 * a))
    const z = -10 + 12 * sin(3 * a) + 1.3 * cos(i)
    const y = -7 + 0.65 * sin(i * 4)
    const h = 9 + 6 * (0.5 + 0.5 * sin(i * 8))
    const color = C(0x828738).multiplyScalar(0.46 + 0.32 * cos(a))
    rock(base, x, y - 0.9, z, 2.3, 2.6, 2.7, true)
    function stem(v) {
      return V(x + 0.49 * sin(8 * v + i) + v * 1.34, y + h * v, z + 0.42 * cos(11 * v + i))
    }
    kelp.tube(
      Array.from({ length: 42 }, (_, k) => stem(k / 41)),
      0.032,
      color,
      5,
    )
    for (let j = 0; j < 32; j++) {
      const v = j / 34
      const p = stem(v)
      const b = i + 2.4 * j
      const length = 0.48 + (0.56 + 0.42 * cos(j * 16 + i)) * (1 + v)
      kelp.oval(p.x, p.y, p.z, 0.046, 0.085, 0.046, color, 7, 5)
      kelp.grid(4, 18, (u, w) => {
        const d = w * length
        const wide = (u - 0.5) * 0.29 * pow(sin(w * Math.PI), 0.68) * (1 + 0.16 * sin(w * 57))
        const side = wide * cos(w * 5) + 0.097 * sin(w * 5)
        const up = wide * sin(w * 5) + 0.17 * sin(w * 6) * w + 0.04 * sin(w * 41) * abs(u - 0.5)
        const shade = color.clone().multiplyScalar(0.5 + v + 0.12 * sin(j) + (u === 0.5 ? 0.34 : 0))
        return [
          p.x + cos(b) * d + sin(b) * side,
          p.y + d * 0.53 + up,
          p.z + sin(b) * d - cos(b) * side,
          shade,
          u,
          v + w * 0.53,
        ]
      })
    }
  }
  const group = new T.Group()
  group.add(base.mesh(material('reef')), kelp.mesh(material('grass')))
  return group
}
export function reef(scene, targets) {
  const reef = new T.Group()
  const { colony, finish, align, detailAt, loadDetails } = garden(reef, targets, floor)
  const stone = new Form(),
    life = new Form(),
    leaves = new Form()
  const bed = sand()
  for (let i = 0; i < 86; i++) {
    const a = i * 2.4,
      r = rand(17, 31),
      x = sin(a) * r,
      z = 8 + cos(a) * r
    const h = rand(3.2, 9.2) * (abs(x) < 6 && z < 0 ? 0.22 : 1)
    rock(stone, x, abs(x) < 5 && z < 0 ? -8 : -6, z, rand(1.7, 3.8), h, rand(2, 5), true)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 49; i++) {
      const z = rand(-14, 19),
        x = sign * rand(7.4, 13.4)
      const h = rand(1, 5.6) + 1.4 * cos(z * 0.59)
      rock(stone, x, -4.8, z, rand(1.6, 3.8), h, rand(1, 3.4), true)
      if (i % 3 === 0) grass(leaves, x, -5 + h, z, rand(1.74, 3.2), false)
    }
  }
  const clusters = [
    [-6.7, -1.1, 0.6, 2.72],
    [-5.6, -2.12, 2, 1.91],
    [-4.2, -2.98, 2.9, 1.73],
    [-3.45, -3.53, 4, 1.36],
    [6.58, -0.72, 1.48, 2.27],
    [5.21, -1.97, 2.55, 1.69],
    [4.21, -2.81, 3.34, 1.58],
    [2.86, -3.61, 3.84, 1.21],
    [-6, -1.54, -5, 3.3],
    [6, -2.12, -3, 3.09],
    [-3, -3.67, -1, 1.42],
    [2.52, -4.09, 1, 1.16],
    [-3, -3.74, 5.6, 1.57],
    [3.84, -3.17, 5.81, 1.55],
    [-3, -2.12, 16, 2.8],
    [5, -1, 17, 3.8],
    [0.7, -3, 19, 2],
  ]
  for (const [x, y, z, s] of clusters) {
    colony(x, y, z, s)
    shadowAt(x, z, s * 2.26, 0.98)
    rock(stone, x, y - s * 0.93, z, s, s, s * 0.86)
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        rad = rand(0.06, 0.96),
        r = s * rand(0.14, 0.41)
      const X = x + s * rad * cos(a),
        Y = y - s * (0.08 + 0.55 * rad * rad),
        Z = z + s * rad * sin(a) * 0.82
      rock(stone, X, Y - r * 0.64, Z, r, r, r)
      const h = rand(0.3, 0.68) * s
      if (j === 0 && z < 2) coral(life, X, Y, Z, s * 0.69, true)
      else if (j === 1) plates(life, X, Y, Z, h * 0.76)
      else if (j === 6) sponge(life, X, Y, Z, h * 0.77)
      else if (j > 7) grass(leaves, X, Y, Z, h * (j === 8 ? 0.53 : 0.83), j === 8)
    }
  }
  finish()
  reef.add(stone.mesh(material('reef')), life.mesh(material('coral')), leaves.mesh(material('grass')))
  const kelp = kelpForest()
  scene.add(bed, reef, kelp)
  return {
    detailAt,
    loadDetails,
    sandHeight: sandSurface(bed.geometry),
    setDepth(zone, clearChannel = false) {
      align(clearChannel ? 1 : [0, 1, 2, 3, 4, 1, 0, 4][zone])
      reef.position.y = [0, -2.15, -1.1, -4, -13, -1.1, -0.12, -14][zone]
      bed.position.y = [0, -6, -4, -8, -25, -3.7, 0, -25][zone]
      bed.visible = zone !== 4 && zone !== 7
      reef.visible = bed.visible && zone !== 2
      kelp.visible = zone === 2
    },
  }
}
