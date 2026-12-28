import * as T from 'three/webgpu'
import { Form, C, V, TAU, sin, cos, abs, pow } from './geometry.js'
import { jellyIds } from './jelly-data.js'
import { material } from './ocean.js'

// Each cross-section specifies bell height, rim lobes, canal count, pulse rate,
// tentacle length and three tissue colors. All lengths are relative to bell radius.
const forms = [
  [0.39, 8, 16, 2.3, 0.19, 0x72bfff, 0xbba4ff, 0xf0ddff],
  [0.76, 32, 16, 1.87, 3.44, 0xf35c25, 0xffb361, 0xffc399],
  [0.32, 32, 24, 2.05, 0.89, 0xffdea0, 0xff8b12, 0xb782ff],
  [0.94, 16, 16, 2.64, 1.09, 0x268ddb, 0x75d8ff, 0xbce4ff],
  [0.58, 8, 24, 1.38, 3.15, 0xec303c, 0xff764c, 0xffc578],
  [0.46, 64, 72, 3.26, 0.85, 0x2fafa6, 0x5dffba, 0xcdffff],
  [0.71, 32, 16, 2.44, 2.92, 0xffcd94, 0x962943, 0xffcabf],
  [1.27, 4, 4, 3.65, 2.5, 0x71abdb, 0x59e6ff, 0xf0faff],
]
function anatomy(k) {
  const [height, lobes, rays, rate, length, base, accent, pale] = forms[k]
  const tint = C(base),
    stripe = C(accent),
    tip = C(pale)
  const g = new Form()
  const tissue = []
  // Per-vertex opacity and scatter let the clear outer bell reveal organs inside.
  function layer(opacity, scatter) {
    while (tissue.length < (g.xyz.length / 3) * 3) tissue.push(opacity, scatter, rate)
  }
  function bell(a, v) {
    const rim = pow(v, 5)
    const wave = cos(lobes * a)
    const th = v * (k === 7 ? 1.48 : 1.65)
    let r = sin(th) * (1 + rim * wave * (k === 4 ? 0.105 : 0.021))
    let y = height * cos(th) + rim * wave * (k === 4 ? 0.086 : 0.028)
    if (k === 7) {
      r = (pow(sin(th), 0.56) * 0.72) / pow(pow(cos(a), 6) + pow(sin(a), 6), 1 / 6)
      y = height * pow(cos(th), 0.52) - 0.6 * v ** 3
    }
    if (k === 2) y += 0.41 * Math.exp(-((r / 0.41) ** 4))
    return V(r * cos(a), y, r * sin(a))
  }
  g.grid(192, 42, (u, v) => {
    const a = u * TAU,
      p = bell(a, v)
    const pigment = tint.clone()
    if (k === 1 || k === 6) {
      const bar = Math.max(0, cos(a * 16 + 0.15 * sin(v * 13)))
      pigment.lerp(stripe, Math.min(1, pow(bar, k === 6 ? 1 + v * 16 : 2) * 1.2))
    } else if (k === 2) pigment.lerp(stripe, 1 - T.MathUtils.smoothstep(v, 0.24, 0.33))
    else pigment.lerp(stripe, 0.3 * pow(0.5 + 0.5 * cos(a * lobes), 6))
    return [p.x, p.y, p.z, pigment.lerp(tip, pow(v, 20) * 0.76)]
  })
  layer([0.18, 0.52, 0.47, 0.43, 0.46, 0.09, 0.51, 0.27][k], 0.42)
  const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
  g.tube(
    path(192, (v) => bell(v * TAU, 1)),
    k === 5 ? 0.015 : 0.011,
    stripe,
    6,
  )
  for (let j = 0; j < rays; j++) {
    const a = ((j + 0.5) * TAU) / rays
    g.tube(
      path(28, (v) => bell(a + 0.035 * sin(4 * v + j) * (k === 5 ? 0 : 1), 0.13 + 0.86 * v)),
      k === 5 ? 0.004 : 0.0065,
      k === 6 ? stripe : tip,
      4,
    )
  }
  layer(k === 5 ? 0.58 : 0.39, 0.82)
  if (k === 0) {
    for (let j = 0; j < 4; j++) {
      const a = (j * TAU) / 4
      g.tube(
        path(50, (u) => {
          const b = (u - 0.5) * 5.07
          const r = 0.32 + 0.163 * cos(b)
          return V(
            r * cos(a) - 0.17 * sin(b) * sin(a),
            0.272 - 0.04 * cos(b),
            r * sin(a) + 0.17 * sin(b) * cos(a),
          )
        }),
        (v) => 0.033 + 0.017 * sin(Math.PI * v),
        C(0xff8fda),
        10,
      )
    }
  }
  if (k === 2) g.oval(0, 0.36, 0, 0.427, 0.346, 0.427, stripe, 48, 23)
  if (k === 3) {
    for (let i = 1; i <= 166; i++) {
      const p = bell(i * 2.39996, Math.sqrt(i / 168))
      const r = 0.013 + 0.018 * (1 + sin(17 * i)) * 0.5
      g.oval(p.x, p.y, p.z, r, r, r, tip, 7, 5)
    }
  }
  if (k === 5)
    g.tube(
      path(72, (u) => bell(TAU * u, 0.16)),
      0.012,
      tip,
      6,
    )
  layer(0.86, 0.79)
  // Four corners of a cubozoan bell, or clusters along the margin of a scyphozoan.
  const count = [110, 24, 0, 0, 112, 68, 24, 24][k]
  for (let i = 0; i < count; i++) {
    const group = k === 7 ? 4 : 8
    const a =
      k === 4 || k === 7
        ? ((Math.floor((i * group) / count) + 0.5) * TAU) / group + 0.17 * sin(i * 7)
        : (TAU * i) / count
    const start = bell(a, k === 4 ? 0.84 : 1)
    const l = length * (0.65 + 0.35 * (0.5 + 0.5 * sin(i * 24.76)))
    const width = k === 4 ? 0.0065 : k === 7 ? 0.009 : 0.007
    const strand = path(k === 0 ? 6 : 38, (v) => {
      const t = l * v
      const d = (0.045 + 0.023 * sin(i * 47)) * Math.min(1, 4 * t)
      const r = 0.12 * t * cos(i) + d * sin(t * 6 + i)
      return V(
        start.x + r * cos(a) + d * cos(t * 5 + i),
        start.y - t,
        start.z + r * sin(a) + d * sin(t * 4 + i),
      )
    })
    g.tube(strand, (v) => width * (1 - 0.72 * v), tint.clone().lerp(tip, 0.42 + 0.38 * sin(3 * i)), 4)
  }
  layer(0.54, 0.81)
  // Oral arms are pleated, twisting sheets. The short-armed species carry
  // terminal clubs instead of the long marginal fishing tentacles.
  const clubs = k === 2 || k === 3
  const arms = k === 7 ? 0 : k === 5 ? 4 : clubs || k === 4 ? 8 : 4
  const armLength = [0.62, 2.95, 0.87, 1.12, 1.6, 0.28, 2.05, 0][k]
  for (let j = 0; j < arms; j++) {
    const a = (j * TAU) / arms
    const l = armLength * (0.88 + 0.14 * cos(2.3 * j))
    g.grid(16, 156, (u, v) => {
      const twist = a + v * 6.2 + 0.38 * sin(v * 11 + j)
      const pleat = sin(v * 59 + u * 3 + j) + 0.47 * sin(v * 103 - u * 5)
      const r = (clubs ? 0.34 : k === 4 ? 0.3 : k === 1 ? 0.16 : 0.104) + 0.09 * sin(v * 9 + j)
      const w = (u - 0.5) * (0.32 + 0.105 * pleat) * pow(sin(v * Math.PI), 0.53) * (k === 5 ? 0.39 : 1)
      const x = r * cos(a + v * 2) + w * cos(twist)
      const z = r * sin(a + v * 2) + w * sin(twist)
      const y = 0.17 - v * l + 0.029 * pleat * abs(2 * u - 1)
      return [x, y, z, tint.clone().lerp(tip, 0.42 + 0.42 * u + 0.12 * sin(v * 23 + j))]
    })
    if (clubs) {
      for (let i = 0; i < 14; i++) {
        const b = a + i * 2.4
        const r = 0.24 + 0.45 * ((i % 5) / 4)
        const h = 0.35 + 0.37 * (1 + sin(i * 7 + j)) * 0.5
        const p = V(r * cos(b), -h * l, r * sin(b))
        const size = 0.037 + 0.025 * (0.5 + 0.5 * sin(9 * i))
        g.tube(
          [V(0.23 * cos(b), 0.04, 0.23 * sin(b)), p.clone().multiplyScalar(0.78), p],
          size * 0.22,
          tip,
          5,
        )
        g.oval(p.x, p.y, p.z, size, size * (k === 3 ? 2 : 1), size, tip, 8, 6)
      }
    }
  }
  layer(clubs ? 0.69 : 0.51, 0.63)
  const geometry = g.build()
  geometry.setAttribute('tissue', new T.Float32BufferAttribute(tissue, 3))
  return geometry
}

export function jellyGarden(group, halo) {
  const glass = material('jelly')
  const models = forms.map((_, k) => anatomy(k))
  // Each species has a stable, accessible specimen for the dive log.
  const sites = [
    [-3.55, 1.95, 0.36, 1.07],
    [-0.64, 1.4, 2.09, 1.19],
    [2.13, -1, 2.08, 0.89],
    [3.58, 1.91, 0.39, 1.08],
    [-5.65, 0.63, -0.7, 1.08],
    [-2.56, -1.45, 2.18, 0.91],
    [5.83, 0.05, -0.42, 0.98],
    [0.97, 2.52, -3.5, 0.75],
  ]
  const members = []
  for (let i = 0; i < 36; i++) {
    const k = i % 8
    const bearing = (((i % 3) + 1) * Math.PI) / 2 + 0.66 * sin(i * 4.98)
    const range = 6.9 + 4.3 * (0.5 + 0.5 * cos(i * 8.2))
    const [x, y, z, size] = sites[i] ?? [
      range * sin(bearing),
      0.9 + 4 * sin(i * 14.3),
      10 - range * cos(bearing),
      0.62 + 0.38 * (0.5 + 0.5 * sin(i * 43)),
    ]
    const [height, , , rate, l, color] = forms[k]
    const jelly = new T.Mesh(models[k], glass)
    const center = (l - height) * 0.43 * size
    jelly.scale.setScalar(size)
    jelly.userData = {
      species: jellyIds[k],
      cruise: size * Math.max(2.12, height + l),
      jelly: { center, tilt: k === 0 ? 0.57 : k === 2 ? 0.29 : 0.08 },
    }
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        transparent: true,
        opacity: 0.21,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    aura.scale.setScalar(3.86)
    aura.position.y = height * 0.4
    jelly.add(aura)
    group.push(jelly)
    members.push({ jelly, x, y, z, k, rate })
  }
  return (t) => {
    members.forEach(({ jelly, x, y, z, k, rate }, i) => {
      const phase = t * rate + i * 2.41
      const drift = t * 0.25 + i * 13
      const amp = i < 8 ? 0.32 : 1.34
      jelly.position.set(
        x + amp * sin(drift),
        y + amp * cos(drift * 0.84) + 0.064 * sin(phase),
        z + 0.42 * sin(0.28 * t + i),
      )
      jelly.rotation.set(
        (k === 0 ? 0.86 : k === 2 ? 0.51 : 0.14) + 0.24 * sin(drift),
        t * 0.105 + i,
        0.25 * cos(drift * 0.78) + 0.11 * (jelly.position.x - x),
        'YXZ',
      )
    })
  }
}
