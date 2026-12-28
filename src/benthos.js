import * as T from 'three/webgpu'
import { Form, V, C, sin, cos, TAU, pow, abs } from './geometry.js'
import { material, shadowAt, resetSandShadows } from './ocean.js'
import { bottomSite } from './benthic-data.js'

const ivory = C(0xffedcc),
  ink = C(0x180f22)
const noise = (u, v) => sin(u * 37 + v * 17) * sin(u * 73 - v * 23) + 0.48 * sin(u * 141 + v * 111)
const points = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))

function shell(k) {
  const g = new Form()
  if (k === 0) {
    g.oval(0, 0.21, 0, 0.54, 0.246, 0.35, ivory, 176, 94, (x, y, z) => {
      const a = x * 10 + sin(17 * z) * 0.24,
        b = z * 7 + sin(24 * x) * 0.27
      const d = Math.hypot(a - Math.round(a), b - Math.round(b))
      const c = ivory.clone().lerp(C(0xc38c6e), 0.28 + 0.21 * noise(x, z))
      if (d < 0.21 + 0.09 * sin(Math.round(a) * 17 + Math.round(b) * 8)) c.lerp(ink, 0.94)
      return [1 + 0.004 * noise(x, z), c]
    })
    for (const s of [-1, 1])
      for (let j = 0; j < 28; j++) {
        const x = (j - 13.5) * 0.033
        g.oval(x, 0.076, s * 0.18, 0.015, 0.028, 0.048, ivory, 9, 6)
      }
  } else {
    // Grow the shell by sweeping an expanding, ribbed aperture along a logarithmic spiral.
    const disc = k === 3
    const turns = disc ? 3.25 : 5.3
    const at = (a, v) => {
      if (k === 1) {
        const x = v - 0.5,
          theta = a + v * 1.62
        const r =
          (0.042 + 0.287 * v) *
          Math.min(1, (1 - v) * 6.4) ** 0.56 *
          (1 + 0.019 * cos(158 * v) + 0.015 * cos(12 * theta))
        const row = Math.floor(v * 8),
          t = theta * 3 + row * 0.38
        const d = Math.abs(t - Math.round(t))
        const mark = d < (v * 8 - row) * 0.51
        const pigment = mark ? ivory.clone() : C(0x53272d)
        return [
          x,
          0.156 + 0.127 * x + r * cos(theta),
          r * sin(theta),
          pigment.multiplyScalar(0.9 + 0.088 * cos(v * 236)),
        ]
      }
      const angle = (v - 1) * turns * TAU + 0.64
      const scale = pow(disc ? 22 : 14, v - 1)
      const rib = 1 + 0.009 * cos(angle * 56) + 0.014 * cos(23 * a)
      const w = scale * (disc ? 0.247 : 0.107) * rib
      const radius = scale * (disc ? 0.22 : 0.282) + cos(a) * w
      const h = disc ? sin(a) * w * 0.85 : (1 - scale) * 0.47 + w * sin(a)
      const stripe = sin(angle * 19 + 3 * sin(a * 1.7) + 0.29 * sin(angle * 65))
      const mark = Math.max(0, Math.min(1, (stripe - 0.02) * 4))
      const c = ivory.clone().lerp(C(disc ? 0xa43811 : 0xdb6970), mark * 0.81)
      c.multiplyScalar(0.83 + 0.13 * cos(a * 23) + 0.045 * sin(angle * 97))
      if (disc) return [radius * cos(angle), 0.43 + radius * sin(angle), h, c]
      return [radius * cos(angle), 0.1 + h, radius * sin(angle), c]
    }
    g.grid(64, 420, (u, v) => at(u * TAU, v))
    if (k === 2)
      for (let j = 0; j < 13; j++) {
        const a = (j * TAU) / 13
        g.tube(
          [
            V(0.27 * cos(a), 0.12, 0.27 * sin(a)),
            V(0.39 * cos(a), 0.15, 0.39 * sin(a)),
            V(0.56 * cos(a + 0.08), 0.09, 0.56 * sin(a + 0.08)),
          ],
          (v) => 0.048 * (1 - v) + 0.001,
          (v) => C(0xd25541).lerp(ivory, v),
          12,
        )
      }
  }
  return g
}
function star(k) {
  const g = new Form(),
    base = C(k ? 0xff8933 : 0x1064ee)
  const center = k ? 0.195 : 0.117
  g.oval(0, 0.072, 0, center, 0.084, center, base, 40, 20)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    g.grid(36, 58, (u, v) => {
      const width = (k ? 0.174 : 0.081) * (1 - v) ** (k ? 0.8 : 0.29)
      const r = 0.055 + v * 0.47
      const h = width * (1 + 0.044 * noise(u, v)) * sin(TAU * u)
      const x = width * cos(TAU * u) + 0.052 * sin(v * 4) * sin(i * 4.5)
      return [
        r * cos(a) + x * sin(a),
        0.052 + h * (k ? 0.66 : 0.88),
        r * sin(a) - x * cos(a),
        base.clone().multiplyScalar(0.86 + 0.14 * noise(u, v)),
      ]
    })
    if (k)
      for (let j = 0; j < 5; j++) {
        const r = 0.09 + j * 0.084
        g.tube(
          [
            V(r * cos(a), 0.097, r * sin(a)),
            V(r * cos(a), 0.19 - j * 0.019, r * sin(a)),
            V(r * cos(a), 0.244 - j * 0.027, r * sin(a)),
          ],
          (v) => 0.047 * (1 - 0.96 * v),
          (v) => C(0x442034).lerp(ink, v),
          13,
        )
      }
  }
  return g
}
function cucumber(k) {
  const g = new Form()
  function at(u, v) {
    const r = 0.16 * pow(Math.max(0, sin(Math.PI * v)), 0.28)
    return V(v - 0.5, 0.134 + r * sin(u), 0.09 * sin(v * 4) + r * cos(u))
  }
  g.grid(104, 116, (u, v) => {
    const p = at(u * TAU, v)
    const ring = sin(47 * v + sin(30 * u) * 2) * sin(43 * u)
    const color = k ? C(0xd7a06d).lerp(C(0x42213a), Math.abs(ring - 0.67) < 0.14 ? 0.98 : 0.18) : C(0xbc4325)
    return [...p.toArray(), color.multiplyScalar(0.75 + 0.19 * noise(u, v))]
  })
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 15; j++) {
      const a = i * 0.337,
        v = 0.052 + 0.059 * j + 0.019 * (i % 2)
      const p = at(a, v),
        n = V(0.23, sin(a), cos(a))
      const l = k ? 0.024 : 0.095 + 0.048 * sin(i * 31 + j * 23)
      g.tube(
        [p, p.clone().addScaledVector(n, l * 0.47), p.clone().addScaledVector(n, l)],
        (q) => (k ? 0.011 : 0.036) * (1 - q * 0.94),
        (q) => C(k ? 0x865430 : 0xda4926).lerp(ivory, q ** 3),
        8,
      )
    }
  return g
}

function crustacean(k) {
  const g = new Form(),
    crab = k < 4,
    lobster = k === 4 || k === 7,
    spider = k === 1
  const shell = C([0x12558a, 0xc94b23, 0xc22e19, 0x662956, 0x078789, 0xf95638, 0xed3525, 0x12346c][k])
  const patch = C([0xc3e1da, 0xffd497, 0xf29360, 0xff9d1d, 0xffbf3a, 0xfff9cf, 0xffffff, 0x6179e4][k])
  const joints = []
  function animated(phase, fn) {
    const start = g.xyz.length / 3
    fn()
    for (let i = start; i < g.xyz.length / 3; i++) joints[i] = phase
  }
  function armor(x, y, z, w, h, d, paint = shell) {
    g.oval(x, y, z, w, h, d, paint, 56, 32, (X, Y, Z) => {
      const grain = noise(X, Z)
      const dots = sin(19 * X + 2 * sin(17 * Z)) * cos(23 * Z + Y)
      const spot = dots > 0.78 ? 0.88 : 0.06
      const c = paint.clone().lerp(patch, k === 5 && abs(X) < 0.15 ? 0.98 : spot)
      return [1 + 0.018 * grain, c.multiplyScalar(0.78 + 0.14 * grain + 0.21 * Y)]
    })
  }
  function limb(path, r, c = shell, band = false) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        w = r * (1 - 0.16 * (i - 1))
      g.tube(
        points(9, (t) => a.clone().lerp(b, t)),
        (t) => w * (0.79 + 0.27 * sin(t * Math.PI)) * (i === path.length - 1 ? 1 - 0.94 * t : 1),
        (t, u) =>
          c
            .clone()
            .lerp(band ? ivory : patch, band && cos(t * 13) > 0.35 ? 0.92 : 0.09 + 0.12 * cos(t * 11 + u * 2))
            .multiplyScalar(0.94 + 0.12 * cos(u * TAU)),
        10,
      )
      if (i < path.length - 1) g.oval(b.x, b.y, b.z, w * 0.85, w * 0.87, w * 0.88, patch, 12, 9)
    }
  }
  function claw(p, s, r, c) {
    armor(p.x, p.y, p.z, r * 0.63, r * 0.58, r, c)
    for (const side of [-1, 1]) {
      const path = points(17, (t) =>
        V(
          p.x + s * r * (side * (0.26 + 0.21 * sin(t * 3.5)) - 0.48 * t),
          p.y + r * (0.22 * t + 0.16 * sin(t * 3)),
          p.z + r * (0.52 + t * 1.39),
        ),
      )
      g.tube(
        path,
        (t) => r * (0.32 - 0.29 * t),
        (t) => c.clone().lerp(k === 2 ? ink : ivory, t ** 2),
        14,
      )
    }
  }
  const y = spider ? 0.35 : crab ? 0.208 : lobster ? 0.154 : 0.12
  if (crab) {
    const swimmer = k === 0
    const width = spider ? 0.176 : swimmer ? 0.362 : 0.308
    const height = spider ? 0.15 : k === 2 ? 0.144 : 0.105
    const depth = spider ? 0.207 : k === 2 ? 0.237 : 0.201
    // A scalloped leading rim and paired ridges follow the carapace.
    g.oval(0, y, 0, width, height, depth, shell, 104, 64, (X, Y, Z) => {
      const grain = noise(X, Z)
      const ridge = Math.exp(-((abs(X) - 0.24 + 0.1 * Z) ** 2) * 470)
      const dots = sin(24 * X + 3 * sin(Z * 11)) * cos(19 * Z + 2 * sin(X * 13))
      const color = shell.clone().lerp(patch, Math.max(0, dots - (swimmer ? 0.46 : 0.68)) * 1.7)
      if (swimmer) color.lerp(C(0x757137), Math.max(0, Y) * 0.47)
      color.lerp(ivory, Math.max(0, -Y) * 0.73).multiplyScalar(0.76 + 0.12 * grain + 0.18 * Y)
      return [
        1 +
          grain * (spider ? 0.052 : 0.012) +
          0.04 * ridge +
          (swimmer ? 0.058 * cos(X * 33) * Math.max(Z, 0) : 0),
        color,
      ]
    })
    for (let j = 0; j < 14; j++) {
      const a = (j * TAU) / 14
      if (swimmer || spider)
        g.tube(
          [
            V(width * 0.8 * cos(a), y, depth * 0.8 * sin(a)),
            V(width * cos(a), y + 0.018, depth * sin(a)),
            V(width * 1.23 * cos(a), y + (spider ? 0.077 : 0.032), depth * 1.12 * sin(a)),
          ],
          (t) => 0.034 * (1 - 0.97 * t),
          shell,
          9,
        )
    }
  } else {
    armor(0, y, 0.12, lobster ? 0.148 : 0.092, lobster ? 0.136 : 0.095, 0.25)
    for (let i = 0; i < 7; i++) {
      const w = (0.141 - 0.008 * i) * (lobster ? 1 : 0.64)
      const h = y + (lobster ? 0.044 : 0.088) * sin(i * 0.65)
      armor(
        0,
        h,
        -0.073 - i * 0.078,
        w,
        (0.11 - 0.006 * i) * (lobster ? 1 : 0.78),
        0.097,
        k === 6 && i % 2 ? ivory : shell,
      )
      for (const s of [-1, 1]) g.oval(s * w * 0.92, h, -0.09 - i * 0.078, 0.018, 0.017, 0.021, patch)
    }
    for (let i = -2; i <= 2; i++) {
      g.grid(26, 21, (u, v) => {
        const a = i * 0.38 + (u - 0.5) * 0.53
        const l = (0.235 + 0.007 * sin(u * 73)) * v
        return [
          l * sin(a),
          0.106 - 0.055 * v + 0.017 * cos(6 * u),
          -0.53 - l * cos(a),
          shell.clone().lerp(patch, 0.21 + 0.12 * cos(73 * u) + 0.39 * v ** 4),
        ]
      })
    }
    for (let i = 0; i < 12; i++) {
      const x = 0.12 * sin(i * 7),
        z = 0.025 + 0.024 * i
      if (lobster)
        g.tube([V(x, y + 0.07, z), V(x * 1.2, y + 0.174, z + 0.057)], (t) => 0.021 * (1 - 0.96 * t), patch, 9)
    }
  }
  for (const s of [-1, 1]) {
    const eye = V(
      s * (crab ? (spider ? 0.062 : 0.142) : lobster ? 0.097 : 0.062),
      y + (crab ? (k === 3 ? 0.162 : 0.08) : 0.065),
      crab ? 0.196 : 0.332,
    )
    const root = eye.clone().add(V(0, -0.078, -0.081))
    if (k === 3) root.y -= 0.085
    limb([root, eye], 0.026, shell)
    g.oval(...eye.toArray(), 0.021, 0.022, 0.021, ink, 18, 12)
    g.oval(eye.x - 0.006, eye.y + 0.009, eye.z + 0.017, 0.004, 0.004, 0.003, ivory)
    for (let j = 0; j < (k === 4 || k === 5 ? 5 : 4); j++)
      animated(1 + j * 1.46 + s * 2, () => {
        const z = (crab ? 0.132 : 0.194) - j * 0.091,
          reach = (spider ? 0.75 : crab ? 0.54 : lobster ? 0.345 : 0.304) * (0.98 + 0.12 * sin(j * 1.81))
        const h = spider ? 0.456 : crab ? 0.213 : lobster ? 0.19 : 0.144
        const dz = (1.1 - j) * (spider ? 0.205 : crab ? 0.132 : 0.071)
        const foot = V(reach * s, 0.008, z + dz * 1.37)
        limb(
          [
            V(s * (crab ? 0.125 : 0.07), y - 0.045, z),
            V(s * reach * 0.53, h * 0.64, z + dz * 0.36),
            V(s * reach * 0.78, h, z + dz * 0.74),
            V(s * reach * 0.96, h * 0.5, z + dz * 1.23),
            foot,
          ],
          crab ? 0.032 : lobster ? 0.024 : 0.014,
          shell,
          k === 4 || k === 6 || spider,
        )
        if (k === 0 && j === 3) g.oval(foot.x, 0.03, foot.z, 0.056, 0.024, 0.113, patch, 18, 11)
      })
    if (crab || k === 7 || k === 6) {
      const r =
        k === 3
          ? s === 1
            ? 0.206
            : 0.046
          : k === 7
            ? s === 1
              ? 0.156
              : 0.118
            : k === 6
              ? 0.069
              : spider
                ? 0.072
                : 0.122
      const p = V(s * (crab ? 0.336 : 0.224), k === 3 && s === 1 ? 0.36 : y + 0.012, crab ? 0.374 : 0.553)
      const paint = k === 3 ? patch : shell
      limb(
        [V(s * 0.099, y, 0.11), V(s * 0.26, y * 0.72, 0.22), V(s * 0.382, y, 0.31), p],
        r * 0.4,
        paint,
        k === 6,
      )
      claw(p, s, r, paint)
    }
    if (!crab)
      for (let i = 0; i < 3; i++)
        animated(10 + i + s * 0.39, () => {
          const p = points(36, (t) =>
            V(
              s * (0.052 + t * (0.17 + i * 0.17) + 0.067 * sin(t * 4)),
              y + 0.041 + sin(t * 2.47) * (0.13 + i * 0.081),
              0.277 + t * (lobster ? 0.92 : 0.72) - 0.09 * i,
            ),
          )
          g.tube(
            p,
            (t) => (lobster ? 0.013 : 0.007) * (1 - 0.93 * t),
            (t) => (k === 4 ? patch : ivory).clone().lerp(shell, 0.26 + 0.23 * sin(t * 68)),
            7,
          )
        })
  }
  const geom = g.build()
  geom.setAttribute(
    'joint',
    new T.Float32BufferAttribute(
      Array.from({ length: geom.attributes.position.count }, (_, i) => joints[i] ?? 0),
      1,
    ),
  )
  return geom
}

export function bottomGarden(scene, targets, floor) {
  const specimens = [],
    animal = material('crustacean'),
    still = material('benthos')
  const spots = [
    [0, 6.1, 1.02],
    [-0.87, 5.09, 0.74],
    [0.82, 5.03, 0.76],
    [0.07, 4.04, 0.82],
  ]
  const axisX = V(1, 0, 0),
    axisZ = V(0, 0, 1)
  let lastZone
  for (let id = 72; id < 88; id++) {
    const moving = id >= 76 && id <= 83
    const geometry = moving
      ? crustacean(id - 76)
      : (id < 76 ? shell(id - 72) : id < 86 ? star(id - 84) : cucumber(id - 86)).build()
    const mesh = new T.InstancedMesh(geometry, moving ? animal : still, 6)
    mesh.userData = { species: id, fixed: true, bottom: true, showcase: 0, cruise: moving ? 2.25 : 1.78 }
    mesh.frustumCulled = false
    scene.add(mesh)
    targets.push(mesh)
    specimens.push(mesh)
  }
  const o = new T.Object3D()
  return (zone, t) => {
    const site = bottomSite(zone)
    const changed = zone !== lastZone
    if (changed) resetSandShadows()
    lastZone = zone
    for (const mesh of specimens) {
      const id = mesh.userData.species,
        slot = site?.ids.indexOf(id) ?? -1
      const extra = id >= 84
      mesh.visible = slot >= 0 || (extra && (!!site || zone === 0))
      if (!mesh.visible) continue
      const moving = id >= 76 && id <= 83
      if (!changed && !moving) continue
      for (let i = 0; i < mesh.count; i++) {
        const k = id % 4,
          a = (TAU * (k + 4 * i)) / 24 + 0.32
        let [x, z, s] = spots[slot] ?? [0, 0, 0]
        if (extra) {
          const side = k % 2 ? 1 : -1
          x = side * (0.84 + 0.41 * (i % 2)) + 0.08 * sin(a * 11)
          z = (zone === 0 ? -0.58 : 3.15) + (k < 2 ? 0 : 0.83) + i * 1.6
          if (zone !== 0 && i === 1) {
            x = side * (k < 2 ? 1.02 : 0.93)
            z = k < 2 ? 6.08 : 6.83
          } else if (zone !== 0 && i >= 2) {
            x = side * 1.45
            z += 1.8
          }
          s = 0.43 + 0.066 * cos(a * 7)
        } else if (i > 0) {
          // Keep the main exhibits clear, with small clusters beyond the entry point.
          x = (k - 1.5) * 0.58 + 0.1 * cos(i * 4 + k)
          z = (i === 1 ? 7.56 : 9.2 + (i - 2) * 0.82) + 0.13 * sin(k * 3 + i)
          s = 0.34 + 0.06 * sin(76 * a)
        }
        const angle = moving
          ? (id >= 80 ? (k === 2 ? -0.82 : 0.96) : -0.1) + 0.22 * sin(id + t * 0.23 + i)
          : 0.3 + sin(a * 5)
        if (changed) {
          shadowAt(x, z, s * (extra ? 0.57 : 0.7), 0.93)
          if (id >= 80 && id <= 83)
            shadowAt(x - 0.32 * s * sin(angle), z - 0.32 * s * cos(angle), s * 0.42, 0.8)
        }
        if (moving) x += 0.047 * s * sin(t * 0.68 + id + i)
        const slopeZ = (floor(x, z + 0.27) - floor(x, z - 0.27)) / 0.54
        const slopeX = (floor(x + 0.27, z) - floor(x - 0.27, z)) / 0.54
        const y = (floor(x, z) + floor(x - 0.17, z + 0.16) + floor(x + 0.17, z - 0.16)) / 3
        o.position.set(x, y + (moving ? -0.014 : -0.006), z)
        o.rotation.set(0, angle, 0, 'YXZ')
        o.rotateOnWorldAxis(axisX, -slopeZ)
        o.rotateOnWorldAxis(axisZ, slopeX)
        o.scale.setScalar(s)
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingSphere = null
    }
  }
}
