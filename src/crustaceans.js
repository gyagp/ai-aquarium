import { Float32BufferAttribute } from 'three/webgpu'
import { Form, V, C, spline, TAU, sin, cos, abs } from './geometry.js'

const cream = C(0xffefca),
  white = C(0xfffdf1),
  black = C(0x0a0610)
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))
const grain = (x, y) => sin(x * 29 + y * 7 + sin(y * 16)) * cos(y * 27 - x * 8) + 0.45 * sin(x * 94 + y * 67)
const line = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const sides = [-1, 1]

// All specimens face +Z. Draw articulated exoskeletons in local coordinates.
export function crustacean(k) {
  const g = new Form()
  const joints = []
  const swimmer = k === 0,
    spider = k === 1,
    reef = k === 2,
    fiddler = k === 3
  const spiny = k === 4,
    cleaner = k === 5,
    banded = k === 6,
    european = k === 7
  const crab = k < 4,
    shrimp = cleaner || banded
  const shell = C([0x1e4a95, 0xc45723, 0xa52d14, 0x4c3d37, 0x144c49, 0xf6b332, 0xc8120b, 0x163050][k])
  const pale = C([0xa1dfec, 0xffdb9f, 0xe19455, 0xab8454, 0xffd160, 0xffe798, 0xfffdf4, 0x547fa7][k])
  const dark = C([0x122446, 0x822d13, 0x57170d, 0x251919, 0x101528, 0xb51006, 0x83130c, 0x091021][k])
  const tip = C([0x2d1444, 0xffeed5, 0x231117, 0xc27828, 0xf6ad27, 0xffea9e, 0xd6180c, 0xb0645a][k])
  function animate(phase, fn) {
    const start = g.xyz.length / 3
    fn()
    for (let i = start; i < g.xyz.length / 3; i++) joints[i] = phase
  }
  function thorn(a, b, r, c, end = cream) {
    g.tube(
      [a, a.clone().lerp(b, 0.37), b],
      (t) => r * (1 - t) ** 1.25,
      (t) => mix(c, end, t),
      9,
    )
  }
  function eye(s, x, y, z, h, r) {
    const p = V(s * x, y, z)
    const root = V(s * x * 0.72, y - h, z - 0.053)
    g.tube(
      [root, root.clone().lerp(p, 0.82), p],
      (t) => r * (1.1 - t * 0.44),
      (t) => mix(pale, dark, t ** 3),
      12,
    )
    g.oval(s * x, y, z, r, r * 1.1, r, black, 20, 14)
    g.oval(s * x - r * 0.31, y + r * 0.54, z + r * 0.81, r * 0.19, r * 0.19, r * 0.14, white)
  }
  // Each section has its own axis, taper and colour bands. Only walking feet end in a point.
  function limb(path, width, colour, foot = true, pattern = false) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const r = width * (1 - 0.135 * (i - 1))
      const end = foot && i === path.length - 1
      const stripe = pattern && (spiny || banded)
      const n = stripe ? 22 : 12
      g.tube(
        line(n, (t) =>
          a
            .clone()
            .lerp(b, t)
            .add(V(0, sin(t * Math.PI) * r * 0.26, 0)),
        ),
        (t) => r * (0.8 + 0.24 * sin(Math.PI * t)) * (end ? (1 - t) ** 0.67 : 1 - 0.14 * t),
        (t, u) => {
          let c = colour.clone()
          if (stripe) c = mix(spiny ? dark : shell, cream, (cos(t * TAU * (spiny ? 2.65 : 1.32)) + 0.12) * 5)
          else if (spider) c = mix(shell, cream, 0.23 + 0.32 * grain(t * 0.45, u * 0.19) + 0.37 * t ** 4)
          else if (swimmer) c = mix(colour, pale, 0.18 + 0.42 * sin(u * TAU) + 0.18 * sin(t * 11))
          else c.lerp(pale, 0.14 + 0.09 * grain(t, u))
          if (end) c.lerp(tip, t * t)
          return c.multiplyScalar(
            (0.79 + 0.17 * cos(u * TAU)) * (0.55 + 0.45 * Math.min(1, 12 * t, 12 - 12 * t)),
          )
        },
        12,
      )
      if (!end)
        g.oval(
          b.x,
          b.y,
          b.z,
          r * 0.84,
          r * 0.87,
          r * 0.84,
          mix(colour, cream, spider || stripe ? 0.62 : 0.19),
          14,
          9,
        )
    }
  }
  // The fixed finger continues the palm. The movable finger hinges above it.
  // Use a local frame so crab claws close inwards and lobster claws open sideways.
  function chela(base, dir, up, length, height, depth, paint, edge) {
    dir.normalize()
    const normal = V().crossVectors(dir, up).normalize()
    up.crossVectors(normal, dir).normalize()
    const pt = (x, y, z = 0) =>
      base
        .clone()
        .addScaledVector(dir, length * x)
        .addScaledVector(up, height * y)
        .addScaledVector(normal, depth * z)
    const rows = [
      [0, 0, 0.39],
      [0.11, 0.025, 0.83],
      [0.27, 0, 1],
      [0.43, -0.02, 0.94],
      [0.55, -0.16, 0.68],
      [0.61, -0.43, 0.35],
      [0.62, -0.53, 0.01],
    ]
    g.grid(40, 36, (u, v) => {
      const [x, y, r] = spline(rows, v),
        a = TAU * u
      const w = r * (1 + 0.015 * grain(v, u) + 0.031 * cos(a * 7))
      const point = pt(x, y + w * cos(a), w * sin(a))
      const col = mix(paint, cream, 0.09 + 0.083 * grain(v, u) + 0.36 * Math.max(0, -cos(a)) ** 4)
      if (swimmer) col.lerp(dark, Math.max(0, cos(a * 4) * 0.55))
      if (fiddler) col.lerp(cream, Math.max(0, cos(a) * 0.67))
      return [...point.toArray(), col]
    })
    for (const sign of sides) {
      const top = sign === 1
      const jaw = (t) =>
        pt(
          (top ? 0.42 : 0.43) + t * (top ? 0.56 : 0.61),
          sign * ((top ? 0.46 : 0.6) + sin(t * 3.33) * (top ? 0.47 : 0.21) - t * t * (top ? 0.17 : 0.34)),
        )
      const thick = (t) => height * (top ? 0.41 : 0.36) * (1 - t) ** 0.68
      const tint = top && fiddler ? white : edge
      g.tube(
        line(32, jaw),
        (t) => thick(t) * (1 + 0.04 * cos(42 * t)),
        (t) => mix(paint, tint, Math.min(1, t * (reef ? 4 : 1.8))),
        16,
      )
      for (let j = 0; j < 7; j++) {
        const t = 0.31 + j * 0.085
        const a = jaw(t).addScaledVector(up, -sign * thick(t) * 0.83)
        thorn(
          a,
          a.clone().addScaledVector(up, -sign * height * (0.12 + 0.06 * sin(j * 4))),
          height * 0.09,
          edge,
          cream,
        )
      }
    }
  }
  function crabBody() {
    // Sections from posterior margin to the rostrum: depth, half span, dorsal height.
    const rows = [
      [
        [-0.19, 0.09, 0.03],
        [-0.168, 0.22, 0.061],
        [-0.08, 0.275, 0.091],
        [0, 0.347, 0.107],
        [0.08, 0.294, 0.084],
        [0.145, 0.235, 0.064],
        [0.187, 0.142, 0.044],
        [0.2, 0.014, 0.008],
      ],
      [
        [-0.155, 0.024, 0.021],
        [-0.128, 0.104, 0.084],
        [-0.059, 0.142, 0.123],
        [0.03, 0.128, 0.117],
        [0.11, 0.08, 0.073],
        [0.172, 0.023, 0.04],
        [0.187, 0, 0],
      ],
      [
        [-0.225, 0.012, 0.014],
        [-0.193, 0.174, 0.085],
        [-0.09, 0.295, 0.143],
        [0.05, 0.331, 0.146],
        [0.147, 0.282, 0.115],
        [0.205, 0.182, 0.074],
        [0.235, 0, 0],
      ],
      [
        [-0.156, 0.076, 0.028],
        [-0.14, 0.16, 0.052],
        [-0.05, 0.204, 0.082],
        [0.072, 0.236, 0.085],
        [0.123, 0.246, 0.054],
        [0.146, 0.193, 0.028],
        [0.15, 0.012, 0.014],
      ],
    ][k]
    const y = [0.171, 0.335, 0.159, 0.146][k]
    const base = C([0x454f34, 0xba4316, 0xab3719, 0x47423a][k])
    g.grid(184, 100, (u, v) => {
      const a = u * TAU,
        [z, w, h] = spline(rows, v),
        x = cos(a) * w
      const p = abs(x),
        Y = sin(a),
        f = grain(x * 3, z * 3)
      const d = sin(91 * p + sin(42 * z) * 2.6) * sin(79 * z + sin(58 * p))
      const ridge = Math.exp(-(((p - 0.064 + 0.028 * sin(26 * z)) * 135) ** 2))
      const bumps = spider ? 0.083 : reef ? 0.006 : 0.019
      const height = Y > 0 ? Y ** (reef ? 0.88 : 0.63) * h * (1 + bumps * f + 0.055 * ridge) : Y * h * 0.72
      let col = mix(base, dark, 0.21 + 0.26 * f)
      if (swimmer) {
        col.lerp(shell, 0.68 * (1 - Math.max(0, Y)))
        col.lerp(cream, Math.min(1, Math.max(0, (d + 0.22 * f - 0.62) * 3.4)))
      }
      if (reef) col = mix(base, cream, Math.max(0, 0.12 + 0.45 * grain(x * 1.72, z * 1.21) + 0.08 * f) ** 2)
      if (spider) col = mix(base, pale, 0.15 + 0.26 * f + 0.28 * d)
      if (fiddler) col = mix(base, C(0x829592), 0.36 + 0.27 * cos(z * 44) + 0.13 * f)
      col.lerp(cream, Math.min(1, Math.max(0, -Y) * 1.18))
      return [x, y + height, z, col.multiplyScalar(0.84 + 0.09 * f)]
    })
    for (const s of sides) {
      if (swimmer) {
        for (let j = 0; j < 9; j++) {
          const [z, w] = spline(rows, 0.426 + j * 0.051)
          thorn(
            V(s * (w - 0.033), y, z - 0.016),
            V(s * (w + (j ? 0.022 : 0.105)), y + 0.018, z + (j ? 0.029 : -0.021)),
            j ? 0.019 : 0.037,
            shell,
            tip,
          )
        }
      }
      if (spider) {
        for (let i = 0; i < 23; i++) {
          const v = 0.21 + 0.56 * ((i * 0.619) % 1),
            [z, w, h] = spline(rows, v)
          const a = 0.14 + 0.77 * ((i * 0.241) % 1),
            x = s * w * a
          const p = V(x, y + h * (1 - a * a) ** 0.31 - 0.009, z)
          thorn(
            p,
            p.clone().add(V(x * 0.14, 0.017 + 0.025 * (0.5 + sin(i * 5) * 0.5), 0.007)),
            0.013,
            shell,
            pale,
          )
        }
        thorn(V(s * 0.024, y, 0.131), V(s * 0.042, y + 0.061, 0.23), 0.024, shell)
      }
      const z = [0.166, 0.155, 0.199, 0.151][k]
      eye(
        s,
        [0.181, 0.061, 0.175, 0.05][k],
        y + (fiddler ? 0.211 : 0.048),
        z,
        fiddler ? 0.206 : 0.043,
        fiddler ? 0.019 : 0.016,
      )
      g.oval(s * 0.034, y - 0.032, z + 0.004, 0.038, 0.026, 0.023, mix(shell, cream, 0.19), 21, 14)
      for (let i = 0; i < 3; i++) {
        const x = s * (0.032 + i * 0.019)
        thorn(V(x, y, z), V(x * 1.75, y + 0.036 + 0.013 * i, z + 0.066), 0.005, pale)
      }
      for (let j = 0; j < 4; j++)
        animate(1.6 + 1.19 * j + s * 0.8, () => {
          const hz = (spider ? 0.073 : 0.091) - j * (spider ? 0.053 : 0.072)
          const reach = [
            [0.613, 0.646, 0.56, 0.423],
            [0.92, 1.017, 0.91, 0.64],
            [0.529, 0.563, 0.482, 0.391],
            [0.436, 0.49, 0.449, 0.378],
          ][k][j]
          const dz = [
            [0.13, -0.048, -0.205, -0.328],
            [0.296, -0.049, -0.434, -0.615],
            [0.168, 0.012, -0.169, -0.323],
            [0.18, 0.035, -0.137, -0.31],
          ][k][j]
          const knee = spider ? 0.44 + 0.057 * cos(j * 2) : fiddler ? 0.183 : 0.172
          const root = spider ? 0.079 : fiddler ? 0.124 : 0.199
          const leg = [
            V(s * root, y - 0.035, hz),
            V(s * root * 1.35, y - 0.056, hz * 1.15),
            V(s * reach * 0.75, knee, dz * 0.66),
            V(s * reach * 0.945, knee * 0.61, dz * 0.86),
            V(s * reach, knee * 0.28, dz),
            V(s * reach * 0.94, -0.009, dz + (j ? -0.066 : 0.044)),
          ]
          limb(leg, [0.032, 0.022, 0.042, 0.026][k], shell)
          if (swimmer && j === 3)
            g.oval(s * 0.408, 0.042, -0.401, 0.066, 0.018, 0.102, shell, 27, 16, (x, y, z) => [
              1,
              mix(dark, pale, 0.42 + 0.29 * cos(16 * x) + 0.15 * z),
            ])
        })
      const a = V(s * (spider ? 0.087 : 0.141), y - 0.035, 0.091)
      if (swimmer) {
        const b = V(s * 0.542, 0.194, 0.315)
        limb([a, V(s * 0.302, 0.131, 0.135), V(s * 0.58, 0.181, 0.206), b], 0.046, shell, false)
        for (let i = 0; i < 4; i++)
          thorn(
            V(s * (0.34 + 0.064 * i), 0.15, 0.15 + 0.013 * i),
            V(s * (0.364 + 0.064 * i), 0.23, 0.212 + 0.02 * i),
            0.017,
            shell,
            tip,
          )
        chela(b, V(-s * 0.94, 0.047, 0.45), V(0, 0.93, 0.3), 0.46, 0.075, 0.044, shell, tip)
      } else if (spider) {
        const b = V(s * 0.46, 0.17, 0.537)
        limb(
          [a, V(s * 0.198, 0.26, 0.18), V(s * 0.47, 0.57, 0.233), V(s * 0.558, 0.504, 0.348), b],
          0.026,
          shell,
          false,
        )
        chela(b, V(-s * 0.28, -0.43, 0.88), V(s, 0, 0), 0.239, 0.036, 0.028, shell, cream)
      } else if (reef) {
        const b = V(s * 0.391, 0.133, 0.223)
        limb([a, V(s * 0.364, 0.11, 0.139), b], 0.082, shell, false)
        chela(b, V(-s * 0.89, -0.08, 0.48), V(0, 1, 0.32), 0.39, 0.109, 0.085, shell, black)
      } else {
        const large = s === 1
        const b = V(s * (large ? 0.328 : 0.182), large ? 0.161 : 0.088, large ? 0.26 : 0.204)
        limb([a, V(s * 0.226, 0.103, 0.146), b], large ? 0.056 : 0.02, shell, false)
        chela(
          b,
          V(-s, large ? 0.19 : 0.04, 0.31),
          V(0, 1, 0.2),
          large ? 0.598 : 0.145,
          large ? 0.13 : 0.022,
          large ? 0.087 : 0.017,
          large ? C(0xf68509) : cream,
          large ? C(0xff9c22) : cream,
        )
      }
    }
  }
  function shrimpBody() {
    // Thorax and six overlapping abdominal plates follow a curved centre line.
    // Rows are [z, elevation, width, height] from rostrum to telson.
    const profile = shrimp
      ? [
          [0.355, 0.278, 0.012, 0.023],
          [0.277, 0.245, 0.065, 0.077],
          [0.14, 0.224, 0.068, 0.088],
          [-0.024, 0.239, 0.069, 0.079],
          [-0.125, 0.262, 0.068, 0.073],
          [-0.231, 0.287, 0.061, 0.063],
          [-0.32, 0.275, 0.053, 0.057],
          [-0.399, 0.224, 0.051, 0.06],
          [-0.483, 0.151, 0.044, 0.049],
          [-0.555, 0.105, 0.034, 0.034],
        ]
      : [
          [0.381, 0.193, 0.056, 0.074],
          [0.303, 0.208, 0.14, 0.134],
          [0.123, 0.197, 0.171, 0.159],
          [-0.068, 0.18, 0.163, 0.149],
          [-0.165, 0.172, 0.158, 0.138],
          [-0.261, 0.163, 0.155, 0.126],
          [-0.358, 0.157, 0.149, 0.115],
          [-0.451, 0.145, 0.136, 0.102],
          [-0.542, 0.124, 0.113, 0.09],
          [-0.629, 0.101, 0.093, 0.067],
        ]
    const section = (t) => spline(profile, t / 9)
    const red = C(0xea1707)
    for (let i = 0; i <= 6; i++) {
      g.grid(
        96,
        i ? 20 : 68,
        (u, v) => {
          const a = u * TAU,
            X = cos(a),
            Y = sin(a)
          const t = i === 0 ? v * 3.1 : 2 + i + 1.094 * v - 0.09
          const [z, y, w, h] = section(t)
          const grainValue = grain(X * 1.4, z * 3)
          const skirt = abs(X) ** 6
          const ridge = 1 + (i ? 0.078 : 0.019) * sin(v * Math.PI * 0.94) + 0.011 * grainValue
          const x = X * w * ridge
          let c = shell.clone()
          if (cleaner) {
            c = mix(C(0xffc650), red, (Y - 0.34) * 5)
            if (Y > 0.6) c.lerp(white, Math.min(1, Math.max(0, (0.24 - abs(X)) * 14)))
          } else if (banded) {
            c = mix(C(0xe9e0d6), red, (cos(t * 3.2 + 0.33 * X * X) - 0.04) * 4)
          } else {
            const spots = sin(32 * X + 3 * sin(z * 51)) * sin(89 * z + Y * 5)
            c.lerp(pale, Math.max(0, spots - 0.82) * 3.5)
            if (spiny) {
              c.lerp(C(0x398984), 0.29 * Math.max(0, Y))
              if (i) c.lerp(cream, Math.max(0, v - 0.845) * 5.5)
              if (i && skirt > 0.76) c.lerp(dark, 0.78)
            }
            if (european) c.lerp(dark, 0.26 + 0.21 * sin(8 * X))
          }
          c.lerp(cream, Math.max(0, -Y) * 0.63).multiplyScalar(
            (0.91 + 0.125 * grainValue) * (i ? 0.57 + 0.43 * Math.min(1, v * 6) : 1),
          )
          return [
            x,
            y + Y * h * ridge - (i ? skirt * 0.023 * sin(v * 3.14) : 0),
            z - (i ? 0.023 * skirt * sin(v * 3.14) : 0),
            c,
          ]
        },
        true,
      )
      if (!i) continue
      for (const s of sides) {
        const [z, y, w, h] = section(i + 2.48)
        if (!shrimp) {
          g.oval(s * w * 1.056, y + 0.013, z, 0.009, 0.022, 0.025, spiny ? cream : pale, 14, 12)
          thorn(
            V(s * w * 0.91, y - h * 0.38, z),
            V(s * w * 1.05, y - h * 0.79, z - 0.062),
            0.022,
            shell,
            pale,
          )
        }
        if (i < 6) {
          const x = s * w * 0.47
          const leg = [
            V(x, y - h * 0.65, z),
            V(x * 1.2, y - h, z - 0.037),
            V(x * 1.29, Math.max(0.014, y - h - 0.047), z - 0.098),
          ]
          limb(leg, shrimp ? 0.007 : 0.014, pale)
          if (shrimp)
            for (let j = 0; j < 7; j++) {
              const start = leg[1].clone().lerp(leg[2], j / 7)
              thorn(start, start.clone().add(V(0, -0.031, -0.021)), 0.0014, pale)
            }
        }
      }
    }
    // Five ribbed, slightly cupped plates form the tail fan.
    const [zt, yt] = profile[9]
    for (let j = -2; j <= 2; j++) {
      const size = shrimp ? 0.154 : 0.24
      g.grid(
        32,
        18,
        (u, v) => {
          const angle = j * 0.38 + (u - 0.5) * 0.56
          const l = size * (0.21 + v * (0.87 - abs(j) * 0.039 + 0.085 * sin(u * Math.PI)))
          const c = mix(cleaner ? red : shell, cream, (v - 0.76) * 4 + (cleaner && abs(j) === 1 ? 0.64 : 0))
          return [
            l * sin(angle),
            yt - 0.072 * v + 0.008 * cos(6 * u) + 0.003 * cos(51 * u) + 0.005 * abs(j),
            zt + 0.058 - l * cos(angle),
            c.multiplyScalar(0.83 + 0.17 * cos(56 * u)),
          ]
        },
        true,
      )
    }
    for (const s of sides) {
      eye(s, shrimp ? 0.053 : 0.104, shrimp ? 0.308 : 0.283, 0.333, 0.062, shrimp ? 0.019 : 0.026)
      // Feeding appendages sit between the antenna bases.
      for (let j = 0; j < 4; j++) {
        const x = s * (0.014 + j * 0.009)
        limb(
          [V(x, 0.19, 0.243), V(x * 1.8, 0.13, 0.34), V(x * 2.6, 0.081, 0.44 - j * 0.024)],
          shrimp ? 0.004 : 0.009,
          pale,
        )
      }
      const count = spiny || cleaner ? 5 : 4
      for (let j = 0; j < count; j++)
        animate(1.7 + 1.3 * j + 0.87 * s, () => {
          const z = 0.212 - j * 0.079
          const spread = shrimp ? 0.203 : 0.393
          const l = spread * (1 + 0.12 * sin(j * 1.24))
          const d = (1.52 - j) * (shrimp ? 0.09 : 0.129)
          const h = shrimp ? 0.21 : 0.229
          const root = V(s * (shrimp ? 0.041 : 0.092), shrimp ? 0.179 : 0.132, z)
          const pts = [
            root,
            V(s * l * 0.48, h * 0.62, z + d * 0.17),
            V(s * l * 0.88, h, z + d * 0.68),
            V(s * l, h * 0.71, z + d * 0.88),
            V(s * l * 0.9, h * 0.19, z + d * 1.11),
            V(s * l * 0.85, 0, z + d * 1.15),
          ]
          limb(pts, shrimp ? 0.008 : 0.027, cleaner ? pale : shell, true, true)
        })
      if (spiny) {
        // Thick, spined peduncles carry a single pair of long antennae.
        limb(
          [V(0.057 * s, 0.189, 0.263), V(0.139 * s, 0.206, 0.368), V(0.208 * s, 0.283, 0.49)],
          0.045,
          dark,
          false,
          true,
        )
        thorn(V(s * 0.071, 0.269, 0.242), V(s * 0.107, 0.405, 0.416), 0.052, dark, pale)
        for (let row = 0; row < 3; row++)
          for (let j = 0; j < 8; j++) {
            const [z, y, w, h] = section(0.64 + j * 0.3)
            const a = 0.22 + 0.48 * row
            const p = V(s * w * sin(a) * 0.97, y + h * cos(a) * 0.96, z)
            thorn(p, p.clone().add(V(s * 0.023 * sin(a), 0.031 * cos(a) + 0.011, 0.045)), 0.018, dark, pale)
          }
      }
      if (european || banded) {
        const b = V(s * (banded ? 0.492 : 0.32), banded ? 0.234 : 0.139, banded ? 0.354 : 0.433)
        limb(
          [
            V(s * 0.064, 0.167, 0.185),
            V(s * 0.199, 0.097, 0.212),
            V(s * (banded ? 0.425 : 0.346), 0.188, 0.24),
            b,
          ],
          banded ? 0.021 : 0.067,
          shell,
          false,
          true,
        )
        const direction = V(-s * (banded ? 0.35 : 0.302), banded ? 0.28 : -0.041, 1)
        const size = banded ? 0.377 : s > 0 ? 0.571 : 0.527
        const height = banded ? 0.043 : s > 0 ? 0.148 : 0.1
        chela(b, direction, V(-s, 0.23, 0), size, height, height * 0.64, shell, banded ? white : C(0xcf9988))
      }
      for (let j = 0; j < 3; j++)
        animate(10 + j + 0.22 * s, () => {
          const main = j === 0
          const start =
            spiny && main
              ? V(0.208 * s, 0.283, 0.49)
              : V(s * (0.022 + j * 0.013), shrimp ? 0.254 : 0.206, 0.307)
          const w = main ? (spiny ? 0.654 : shrimp ? 0.69 : 0.59) : 0.12 + j * 0.097
          const l = main ? (spiny ? 1.15 : shrimp ? 0.99 : 1.04) : j === 1 ? 0.617 : 0.438
          const h = main ? (spiny ? 0.256 : shrimp ? 0.392 : 0.24) : 0.092 * j
          const path = line(64, (t) =>
            V(
              start.x + s * (w * t + 0.087 * sin(4.6 * t)),
              start.y + h * sin(t * 2.83) - 0.068 * t,
              start.z + l * t,
            ),
          )
          const r = main ? (spiny ? 0.014 : european ? 0.007 : 0.0042) : 0.0032
          g.tube(
            path,
            (t) => r * (1 - 0.935 * t),
            (t) => (shrimp ? white : mix(spiny ? C(0xb26938) : dark, pale, 0.18 + 0.17 * cos(t * 186))),
            8,
          )
        })
    }
    if (!spiny) {
      const a = V(0, shrimp ? 0.29 : 0.282, 0.204)
      const b = V(0, shrimp ? 0.386 : 0.324, shrimp ? 0.526 : 0.467)
      thorn(a, b, shrimp ? 0.024 : 0.038, cleaner ? red : shell, pale)
      for (let i = 1; i < 9; i++) {
        const p = a.clone().lerp(b, i * 0.1)
        thorn(p, p.clone().add(V(0, 0.041 - 0.003 * i, 0.014)), 0.008, shell, white)
      }
    }
  }
  if (crab) crabBody()
  else shrimpBody()
  const geom = g.build()
  geom.setAttribute(
    'joint',
    new Float32BufferAttribute(
      Array.from({ length: geom.attributes.position.count }, (_, i) => joints[i] ?? 0),
      1,
    ),
  )
  return geom
}
