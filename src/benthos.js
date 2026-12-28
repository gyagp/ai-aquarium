import { crustacean } from './crustaceans.js'
import * as T from 'three/webgpu'
import { Form, V, C, sin, cos, TAU, pow } from './geometry.js'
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

// Fit distal leg segments to the actual sand. The main display stays in place
// while the shader moves the joints, so this adjustment is only needed once.
function groundLegs(mesh, transform, height) {
  const { position, joint } = mesh.geometry.attributes
  const p = V(),
    plane = V()
  const scale = transform.getMaxScaleOnAxis()
  const contacts = new Map()
  for (let i = 0; i < position.count; i++) {
    const leg = joint.getX(i)
    if (!leg || leg > 8) continue
    p.fromBufferAttribute(position, i)
    if (p.y > 0.145) continue
    plane.set(p.x, 0, p.z).applyMatrix4(transform)
    const offset = (height(plane.x, plane.z) - plane.y) / scale
    if (!mesh.userData.grounded) {
      position.setY(i, p.y + (offset - 0.004) * (1 - T.MathUtils.smoothstep(p.y, 0, 0.145)))
    }
    if (!contacts.has(leg) || contacts.get(leg).y > p.y) contacts.set(leg, p.clone())
  }
  for (const point of contacts.values()) {
    point.applyMatrix4(transform)
    shadowAt(point.x, point.z, 0.118 * scale, 0.83)
  }
  if (!mesh.userData.grounded) {
    position.needsUpdate = true
    mesh.geometry.computeVertexNormals()
    mesh.userData.grounded = true
  }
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
  for (let id = 72; id < 88; id++) {
    const moving = id >= 76 && id <= 83
    const geometry = moving
      ? crustacean(id - 76)
      : (id < 76 ? shell(id - 72) : id < 86 ? star(id - 84) : cucumber(id - 86)).build()
    const mesh = new T.InstancedMesh(geometry, moving ? animal : still, 6)
    mesh.userData = {
      species: id,
      fixed: true,
      bottom: true,
      showcase: 0,
      cruise: moving ? [1.94, 2.21, 1.55, 1.49, 2.45, 1.77, 1.91, 2.25][id - 76] : 1.78,
      subjectCenter: moving
        ? V(
            0,
            [0.15, 0.28, 0.15, 0.16, 0.19, 0.225, 0.23, 0.17][id - 76],
            [0.04, 0, 0.045, 0.05, 0.22, 0.106, 0.125, 0.136][id - 76],
          )
        : null,
    }
    mesh.frustumCulled = false
    scene.add(mesh)
    targets.push(mesh)
    specimens.push(mesh)
  }
  const o = new T.Object3D()
  return (zone) => {
    const site = bottomSite(zone)
    resetSandShadows()
    for (const mesh of specimens) {
      const id = mesh.userData.species,
        slot = site?.ids.indexOf(id) ?? -1
      const extra = id >= 84
      mesh.visible = slot >= 0 || (extra && (!!site || zone === 0))
      if (!mesh.visible) continue
      const moving = id >= 76 && id <= 83
      for (let i = 0; i < mesh.count; i++) {
        const k = id % 4,
          a = (TAU * (k + 4 * i)) / 24 + 0.32
        let [x, z, s] = spots[slot] ?? [0, 0, 0]
        if (moving && !i) {
          s *= [1, 0.86, 1.02, 1.13, 0.93, 1.12, 1, 1][id - 76]
          if (id === 77) x = -0.868
          if (id === 81) x = -0.784
          if (id === 83) z = 3.79
        }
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
          ? [0.12, 0.32, -0.46, -0.23, 0.96, 1.19, -0.54, -0.56][id - 76] + 0.16 * sin(i * 4)
          : 0.3 + sin(a * 5)
        shadowAt(x, z, s * (extra ? 0.57 : moving ? 0.48 : 0.7), 0.93)
        if (moving && !i) {
          const off = (dx, dz, size, opacity) =>
            shadowAt(
              x + s * (dx * cos(angle) + dz * sin(angle)),
              z + s * (dz * cos(angle) - dx * sin(angle)),
              s * size,
              opacity,
            )
          if (id >= 80) {
            off(0, -0.33, 0.38, 0.78)
            off(0, -0.59, 0.24, 0.76)
          }
          if (id === 76 || id === 78 || id === 83) {
            for (const sign of [-1, 1]) {
              off(sign * 0.31, id === 83 ? 0.59 : 0.32, 0.29, 0.67)
              off(sign * 0.42, 0.11, 0.23, 0.49)
            }
          }
        }
        const slopeZ = (floor(x, z + 0.27) - floor(x, z - 0.27)) / 0.54
        const slopeX = (floor(x + 0.27, z) - floor(x - 0.27, z)) / 0.54
        const y = (floor(x, z) + floor(x - 0.17, z + 0.16) + floor(x + 0.17, z - 0.16)) / 3
        o.position.set(x, y + (moving ? 0.014 : -0.006), z)
        o.rotation.set(0, angle, 0, 'YXZ')
        o.rotateOnWorldAxis(axisX, -slopeZ)
        o.rotateOnWorldAxis(axisZ, slopeX)
        o.scale.setScalar(s)
        o.updateMatrix()
        if (moving && !i) groundLegs(mesh, o.matrix, floor)
        mesh.setMatrixAt(i, o.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingSphere = null
    }
  }
}
