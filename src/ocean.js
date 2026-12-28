import { surface, horizon } from './surface.js'
import * as T from 'three/webgpu'
import {
  Fn,
  uniform,
  texture,
  positionWorld,
  modelScale,
  positionLocal,
  positionGeometry,
  cameraPosition,
  normalWorldGeometry,
  normalMap,
  cameraWorldMatrix,
  vertexColor,
  vec2,
  vec3,
  vec4,
  float,
  mix,
  sin,
  cos,
  pow,
  smoothstep,
  dot,
  max,
  exp,
  abs,
  normalize,
  uv,
  instanceIndex,
  attribute,
} from 'three/tsl'

export const clock = uniform(0),
  light = uniform(1),
  glow = uniform(0),
  clarity = uniform(1)
export const deep = uniform(new T.Color()),
  blue = uniform(new T.Color()),
  sun = uniform(new T.Color())
const visibilityScale = uniform(1)
export const palettes = [
  ['#000f30', '#00578d', '#42ecff', 0],
  ['#051039', '#154caa', '#45dbff', 0.14],
  ['#000f1e', '#07566b', '#70e6e3', 0.38],
  ['#00192d', '#076279', '#66ede2', 0.12],
  ['#000d23', '#053765', '#68befb', 0.23],
  ['#002f38', '#067e88', '#79ffe3', 0],
  ['#00183b', '#076587', '#5feaff', 0],
  ['#001122', '#014060', '#85eaff', 0.09],
]
export function setPalette(i) {
  const [a, b, c, d] = palettes[i]
  deep.value.set(a)
  blue.value.set(b)
  sun.value.set(c)
  glow.value = d
  visibilityScale.value = [1.15, 0.95, 0.83, 1.12, 1.94, 1.03, 1.1, 0.95][i]
}
setPalette(0)
const loader = new T.TextureLoader()
const [water, lightMap, spots, ros, dermis] = await Promise.all(
  ['water', 'light', 'markings', 'rosettes', 'dermis'].map(async (name) => {
    const tex = await loader.loadAsync('./public/' + name + '.webp')
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    return tex
  }),
)
const [carapace, chelonia, flipper] = await Promise.all(
  ['carapace', 'chelonia', 'flipper'].map(async (file) => {
    const tex = await loader.loadAsync('./public/' + file + '.webp')
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }),
)
const direction = positionWorld.sub(cameraPosition).normalize()
const source = vec3(0.175, 0.575, -1)
const sky = Fn(([d]) => {
  const up = smoothstep(-0.46, 0.42, d.y)
  const radial = d.sub(normalize(source)).length()
  const sheen = exp(radial.mul(-5.7))
  const gradient = mix(deep, blue, up)
  return gradient.add(sun.mul(sheen.mul(1.43).add(up.mul(up).mul(0.015))).mul(glow.mul(-0.65).add(1)))
})
const beams = Fn(([d]) => {
  const t = clock.mul(0.017)
  const coord = d.x
    .sub(0.175)
    .div(max(0.09, float(0.575).sub(d.y)))
    .mul(0.287)
  const a = texture(lightMap, vec2(coord.add(t.mul(0.15)), t)).gb
  const b = texture(lightMap, vec2(coord.mul(1.86).sub(t.mul(0.22)), t.add(0.5))).gb
  const mask = pow(max(0, a.x.mul(0.48).add(b.x.mul(0.36)).add(a.y.mul(0.09)).add(b.y.mul(0.07))), 3.5)
  return sun
    .mul(mask.mul(3.47))
    .mul(smoothstep(-0.56, 0.49, d.y).mul(exp(d.x.sub(0.12).abs().mul(-2.37))))
    .mul(smoothstep(-0.1, 0.98, d.z.negate()))
    .mul(glow.mul(-0.81).add(1))
})
export function waterline() {
  return surface(clock, water, blue, light)
}
export function ocean() {
  const m = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false })
  m.fragmentNode = Fn(() => {
    const d = direction,
      t = clock.mul(0.014),
      h = max(0.025, d.y)
    const v = d.xz.div(h).mul(0.64)
    const n1 = texture(water, v.add(vec2(t, t.mul(0.6)))).rg.sub(0.5)
    const n2 = texture(water, v.mul(2.17).sub(vec2(t, t.mul(0.73)))).rg.sub(0.5)
    const n = n1.add(n2.mul(0.5))
    const r = d.add(vec3(n.x, n.y, n.x.mul(0.35)).mul(0.51))
    const dist = r.sub(normalize(source)).length()
    const highlights = exp(dist.mul(-8))
      .mul(3.48)
      .add(exp(dist.mul(-18)).mul(7))
    const sparkle = pow(dot(r.normalize(), normalize(source)).max(0), 1450).mul(5)
    const surf = sky(d)
      .mul(n.y.mul(2.45).add(0.49).max(0.145))
      .add(sun.mul(highlights))
      .add(vec3(0.68, 0.85, 1).mul(sparkle))
      .add(vec3(0.7, 1, 1).mul(pow(max(0, n.x.add(n.y).add(0.27)), 5)))
    const base = mix(sky(d), surf, smoothstep(0.192, 0.51, d.y).mul(glow.mul(-0.9).add(1)))
    return vec4(
      horizon(
        d,
        base
          .add(beams(d).mul(smoothstep(0.27, 0.5, d.y).oneMinus()))
          .mul(light)
          .add(vec3(0.05, 0.07, 0.09).mul(cone(d))),
      ),
      1,
    )
  })()
  const dome = new T.Mesh(new T.SphereGeometry(110, 48, 24), m)
  dome.renderOrder = 10
  return dome
}
const ripple = Fn(([pos]) => {
  const t = clock.mul(0.027)
  const v = pos.xz.add(pos.y.mul(vec2(0.37, 0.29))).mul(0.124)
  const a = texture(lightMap, v.add(vec2(t, t.mul(0.58))))
  const b = texture(lightMap, v.mul(1.24).sub(vec2(t.mul(0.33), t)))
  return a.r.min(b.r).mul(2).add(a.r.mul(b.r).mul(1.6))
})
const fog = Fn(([rgb]) => {
  const dist = positionWorld.sub(cameraPosition).length()
  const haze = max(0, dist.sub(3)).div(clarity.mul(visibilityScale))
  const transmission = exp(vec3(-0.162, -0.086, -0.063).mul(haze))
  const blend = float(1).sub(exp(haze.mul(haze).mul(-0.0024).sub(haze.mul(0.012))))
  return rgb
    .mul(transmission)
    .add(sky(direction).mul(blend))
    .add(beams(direction).mul(blend.mul(0.71)))
    .mul(light)
})

const seaMaps = await Promise.all(
  ['coast_sand_02', 'coral_ground_02', 'rock_08', 'clay_plaster', 'rust_coarse_01', 'rough_wood'].map(
    async (name, index) => {
      const files = index < 3 ? ['Diffuse', 'nor_gl', 'AO'] : ['Diffuse', 'nor_gl']
      const textures = await Promise.all(
        files.map((k) => loader.loadAsync('./public/sea/' + name + k + '.webp')),
      )
      textures[0].colorSpace = T.SRGBColorSpace
      for (const tex of textures) {
        tex.wrapS = tex.wrapT = T.RepeatWrapping
        tex.anisotropy = 4
      }
      return textures
    },
  ),
)
// Bake contact occlusion into sand UV space. Unlike planar decals this follows every ripple.
const contacts = document.createElement('canvas')
contacts.width = contacts.height = 1536
const context = contacts.getContext('2d')
context.fillStyle = 'white'
context.fillRect(0, 0, 1536, 1536)
const occlusionTexture = new T.CanvasTexture(contacts)
occlusionTexture.flipY = false
let staticShadows
export function resetSandShadows() {
  if (!staticShadows) {
    staticShadows = contacts.cloneNode()
    staticShadows.getContext('2d').drawImage(contacts, 0, 0)
  } else {
    context.drawImage(staticShadows, 0, 0)
    occlusionTexture.needsUpdate = true
  }
}
export function shadowAt(x, z, size, opacity = 0.89) {
  const u = (x / 42 + 0.5) * 1536,
    v = ((z + 24) / 46) * 1536,
    r = size * 30
  const radial = context.createRadialGradient(u, v, 0, u, v, r)
  radial.addColorStop(0, 'rgba(0,0,0,' + opacity + ')')
  radial.addColorStop(0.32, 'rgba(0,0,0,' + opacity * 0.85 + ')')
  radial.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = radial
  context.fillRect(u - r, v - r, r * 2, r * 2)
  occlusionTexture.needsUpdate = true
}
export const torch = uniform(0),
  aim = uniform(new T.Vector3(0, 0, -1))
export const whaleCenter = uniform(new T.Vector3())
const cone = Fn(([ray]) => {
  const angle = dot(ray, aim)
  return smoothstep(0.936, 0.995, angle)
    .mul(0.63)
    .add(smoothstep(0.986, 1, angle).mul(0.65))
    .mul(torch)
})
export function material(kind, skin) {
  const m = new T.MeshBasicNodeMaterial({ side: T.DoubleSide })
  const p = positionGeometry,
    t = clock
  if (kind === 'scan' && skin.proxy) m.positionNode = positionLocal.mul(attribute('showScan', 'float'))
  if (kind === 'crustacean') {
    const joint = attribute('joint', 'float')
    const wave = sin(t.mul(4.2).add(joint).add(float(instanceIndex)))
    const leg = smoothstep(0.1, 0.38, p.x.abs()).mul(smoothstep(0.02, 0.24, p.y).oneMinus())
    const tip = smoothstep(0.28, 1.15, p.z)
    const reach = mix(leg, tip, smoothstep(8, 9, joint)).mul(smoothstep(0, 0.15, joint.abs()))
    m.positionNode = positionLocal.add(
      vec3(wave.mul(0.022), wave.max(0).mul(0.019), wave.mul(0.014)).mul(reach),
    )
  } else if (kind === 'shark') {
    const phase = p.x.mul(-0.78).add(t.mul(1.05))
    m.positionNode = p.add(
      vec3(
        0,
        sin(t.mul(0.83).add(p.x.mul(0.4))).mul(0.065),
        sin(phase).mul(p.x.add(4.5).div(9).pow(2).mul(1.13).add(0.057)),
      ),
    )
  } else if (kind === 'predator' || kind === 'cetacean') {
    const vertical = kind === 'cetacean'
    const phase = t.mul([1.54, 1.78, 1.63, 0.95, 1.42, 0.83, 0.7][skin]).sub(p.x.mul(0.65)).add(skin)
    const wave = sin(phase).mul(
      smoothstep(-2.5, 5, p.x)
        .pow(2)
        .mul(vertical ? 0.91 : 1.1)
        .add(0.05),
    )
    const flap = sin(phase.mul(0.77))
      .mul(abs(p.z).sub(0.93).max(0))
      .mul(smoothstep(0, 1, p.x.negate()))
      .mul(0.18)
    m.positionNode = p.add(vertical ? vec3(0, wave.add(flap), 0) : vec3(0, flap, wave))
  } else if (kind === 'fish') {
    const phase = float(instanceIndex).mul(4.7).add(t.mul(7)).sub(p.x.mul(6))
    const paddle = smoothstep(1.1, 1.9, uv().x)
      .mul(p.z)
      .mul(smoothstep(-0.2, 0.04, p.x))
      .mul(sin(phase.mul(0.59)))
      .mul(0.38)
    m.positionNode = positionLocal.add(
      attribute('sideAxis', 'vec3').mul(
        sin(phase)
          .mul(max(0, p.x.add(0.2)).pow(2))
          .mul(0.29)
          .add(paddle),
      ),
    )
  } else if (kind === 'turtle') {
    const stroke = sin(t.mul(1.65).sub(abs(p.z).mul(1.1)))
      .mul(0.49)
      .add(0.18)
    const span = max(0, abs(p.z).sub(0.48)).mul(smoothstep(-0.03, 0.22, p.x.negate()))
    m.positionNode = p.add(
      vec3(stroke.mul(span).mul(0.17), stroke.mul(span), cos(stroke).sub(1).mul(span).mul(p.z.sign())),
    )
  } else if (kind === 'ray') {
    // Integrate rotations along the span. Rotating successive segments
    // preserves their lengths and keeps the wing roots tangent to the back.
    const span = max(abs(p.z).sub(0.82), 0)
    const phase = t.mul(1.47).sub(p.x.mul(0.24)).add(modelScale.x.mul(4))
    const segment = span.mul(0.125)
    let bend = vec2(0)
    for (let i = 0; i < 8; i++) {
      const r = segment.mul(i + 0.5)
      const angle = sin(phase.sub(r.mul(0.52)))
        .mul(smoothstep(0, 3.18, r))
        .mul(1.14)
      bend = bend.add(vec2(sin(angle), cos(angle).sub(1)).mul(segment))
    }
    const tail = max(p.x.sub(2.02), 0)
      .pow(2)
      .mul(sin(t.mul(1.18).sub(p.x)))
      .mul(0.039)
    m.positionNode = p.add(vec3(0, bend.x, bend.y.mul(p.z.sign()).add(tail)))
  } else if (kind === 'grass') {
    m.positionNode = positionLocal.add(vec3(sin(t.add(p.z).add(p.y)).mul(uv().y).mul(0.15), 0, 0))
  } else if (kind === 'jelly') {
    const phase = t.mul(attribute('tissue', 'vec3').z).add(modelScale.x.mul(8))
    const depth = max(0, p.y.negate())
    const beat = sin(phase.add(p.y.mul(1.38)))
      .mul(0.5)
      .add(0.5)
      .pow(2)
    const wave = beat.mul(-0.175).add(1.05)
    const curl = sin(t.mul(1.34).sub(depth.mul(3.5)).add(p.z))
    m.positionNode = vec3(
      p.x.mul(wave).add(curl.mul(depth).mul(0.115)),
      p.y.add(beat.mul(p.y.max(-0.22)).mul(0.15)),
      p.z.mul(wave).add(
        cos(phase.sub(depth.mul(2.4)))
          .mul(depth)
          .mul(0.071),
      ),
    )
    m.transparent = true
    m.depthWrite = false
    m.forceSinglePass = true
  }
  m.fragmentNode = Fn(() => {
    const pos = positionWorld,
      n = normalWorldGeometry
    const v = direction.negate()
    const painted = kind === 'fish' && skin
    const foil = smoothstep(1.1, 1.9, uv().x)
    const fishUV = uv().sub(vec2(foil.mul(2), 0))
    const c = painted ? texture(skin, fishUV).rgb : vertexColor().rgb
    const edge = pow(abs(dot(n, v)).oneMinus().saturate(), 3)
    const top = dot(n, normalize(vec3(0.32, 1, -0.26))).saturate()

    const caustic = ripple(pos)
    if (kind === 'jelly') {
      const tissue = attribute('tissue', 'vec3')
      const noise = texture(dermis, uv().mul(vec2(4, 1))).r
      const grain = noise.mul(0.46).add(0.77)
      const range = pos.sub(cameraPosition).length()
      const rim = edge.mul(0.86)
      const phase = t.mul(tissue.z).add(modelScale.x.mul(8)).add(uv().y.mul(5))
      const emission = tissue.y.mul(sin(phase).mul(0.19).add(0.84))
      const scatter = top.mul(0.43).add(emission).add(0.35).add(cone(direction).mul(0.72))
      const color = c
        .mul(grain)
        .mul(scatter)
        .add(
          c
            .mul(0.71)
            .add(vec3(0.14, 0.21, 0.27))
            .mul(rim),
        )
      const opacity = tissue.x
        .add(rim.mul(0.75))
        .saturate()
        .mul(exp(range.mul(-0.058)))
      return vec4(color.mul(light).div(color.mul(0.29).add(0.86)), opacity)
    }
    const rock = kind === 'reef' || kind === 'sand'
    let albedo = c,
      normal = n
    if (rock) {
      const uvw = pos.xz.add(vec2(0.51, 0.82).mul(pos.y))
      const q = kind === 'sand' ? pos.xz.mul(0.224) : uvw.mul(0.23)
      const [diff, bump, ao] = seaMaps[kind === 'sand' ? 0 : 1]
      const tex = texture(diff, q).rgb
      const detail = texture(bump, q).xyz.mul(2).sub(1)
      normal = n.add(vec3(detail.x, 0, detail.y).mul(0.8)).normalize()
      albedo = tex.mul(texture(ao, q).r).mul(c.mul(kind === 'sand' ? 4.7 : 3.95))
      if (kind === 'sand') {
        const coord = vec2(pos.x.div(42).add(0.5), pos.z.add(24).div(46))
        albedo = albedo.mul(texture(occlusionTexture, coord).r)
      }
      if (kind === 'reef') {
        const w = pos.xy.sub(pos.z.mul(vec2(0.43, 0.27))).mul(0.34)
        const [diff, bump, ao] = seaMaps[2]
        const grit = texture(bump, w).xyz.sub(0.5)
        normal = normal.add(grit.mul(0.66)).normalize()
        albedo = albedo.add(
          texture(diff, w)
            .rgb.mul(texture(ao, w).r)
            .mul(vec3(0.22, 0.43, 0.4))
            .mul(0.56),
        )
      }
    }
    if (kind === 'scan') {
      const ao = texture(skin.aoMap, uv()).r
      const detail = texture(skin.map, uv()).rgb
      const hue = attribute('pigment', 'vec3')
      const micro = texture(water, pos.xz.add(pos.y.mul(vec2(0.32, 0.59))).mul(2.1))
      normal = skin.normalMap
        ? normalMap(texture(skin.normalMap), vec2(1.08)).transformDirection(cameraWorldMatrix)
        : n
      const color = skin.shell ? detail : mix(detail, detail.ggg.mul(hue).mul(3.76), 0.93)
      albedo = color.mul(c).mul(ao.pow(1.62)).mul(micro.b.mul(0.43).add(0.84))
    }
    if (kind === 'coral' || kind === 'grass' || kind === 'benthos') {
      const q = pos.xz.add(pos.y.mul(vec2(0.41, 0.59)))
      const fleck = texture(water, q.mul(1.62))
      const tint = texture(lightMap, q.mul(0.39)).b
      albedo = c.mul(fleck.b.mul(1.29).add(tint.mul(0.85)).pow(1.48))
      normal = n.add(fleck.rgb.sub(0.5).mul(0.68)).normalize()
    }
    if (kind === 'crustacean') {
      const shellGrain = texture(dermis, positionLocal.xz.add(positionLocal.y.mul(vec2(0.52, 0.75))).mul(4))
      albedo = c.mul(shellGrain.g.mul(0.42).add(0.78))
      normal = n.add(shellGrain.rgb.sub(0.5).mul(0.15)).normalize()
    }
    if (kind === 'benthos' && skin) {
      const [diff, bump] = seaMaps[skin - 29]
      const q = skin === 32 ? uv().mul(vec2(1.21, 0.85)) : pos.xy.add(pos.z.mul(vec2(0.74, 0.23))).mul(0.86)
      const oxide = texture(diff, q).rgb
      albedo = albedo.mul(0.39).add(oxide.mul(0.67))
      normal = normal.add(texture(bump, q).rgb.sub(0.5).mul(0.94)).normalize()
    }
    if (kind === 'ray') {
      const q = positionLocal.xz
      const grain = texture(dermis, q.mul(0.82))
      const skinUV = uv().sub(vec2(2, 0)).add(grain.rg.sub(0.5).mul(0.008))
      const marking = texture(skin, skinUV).r.mul(smoothstep(1.6, 2, uv().x))
      albedo = mix(c, vec3(0.8, 0.875, 0.86), marking).mul(grain.g.mul(0.38).add(0.82))
      normal = n.add(grain.rgb.sub(0.5).mul(0.097)).normalize()
    }
    if (kind === 'shark') {
      const grain = texture(dermis, uv().mul(vec2(3, 2)))
      const bodyUV = vec2(uv().x, abs(uv().y.sub(0.5)).mul(2.57).sub(0.28))
      const skinSpots = texture(ros, bodyUV).r
      const finSpots = texture(spots, uv()).r
      const marking = mix(skinSpots.sub(0.212).max(0).pow(1.33), finSpots.mul(0.28), smoothstep(1, 2, uv().x))
      const mask = smoothstep(0, 0.08, uv().x).mul(smoothstep(0.12, 0.36, c.r).oneMinus())
      albedo = c
        .mul(0.96)
        .add(vec3(0.85, 0.95, 1).mul(marking.mul(mask)))
        .mul(grain.r.mul(0.61).add(0.72))
      normal = n.add(grain.rgb.sub(0.5).mul(0.097)).normalize()
    }
    if (kind === 'predator' || kind === 'cetacean') {
      const derm = texture(dermis, uv().mul(vec2(2.17, 1.19)))
      const grain = texture(dermis, uv().mul(6))
      const textureWeight = [0.28, 0.35, 0.54, 0.86, 0.31, 0.65, 1.28][skin]
      const blotch = derm.r.sub(0.5).mul(textureWeight).add(grain.g.sub(0.5).mul(0.19))
      albedo = c.mul(blotch.add(1)).add(vec3(0.02, 0.032, 0.04).mul(derm.b.pow(5)))
      normal = n.add(grain.rgb.sub(0.5).mul(0.078)).normalize()
    }
    if (kind === 'turtle') {
      const fleck = texture(water, uv().mul(5)).b
      const shell = texture(carapace, uv().sub(vec2(2, 0))).rgb
      const face = texture(chelonia, uv().sub(vec2(4, 0))).rgb
      const dorsal = smoothstep(-0.013, 0.034, positionLocal.y.add(positionLocal.x.mul(0.047)))
      const plates = mix(c, shell.mul(1.27), smoothstep(1, 2, uv().x).mul(dorsal))
      const paddle = texture(flipper, uv().sub(vec2(6, 0))).rgb
      const hide = mix(plates, face, smoothstep(3, 4, uv().x))
      albedo = mix(hide, paddle, smoothstep(5, 6, uv().x)).mul(fleck.mul(0.44).add(0.78))
    }
    const lightDir = normalize(vec3(0.29, 1, -0.4))
    const facing = dot(normal, lightDir).max(0)
    const shine = pow(dot(normal, normalize(v.add(lightDir))).saturate(), 32)
    const bounce = normal.y.mul(0.26).add(0.66)
    const fixed = rock || kind === 'coral' || kind === 'scan' || kind === 'benthos' || kind === 'grass'
    const occlusion = smoothstep(-5.2, 0.5, pos.y).mul(0.42).add(0.58)
    const shadow = pos.xz.sub(whaleCenter.xz).add(pos.y.sub(whaleCenter.y).mul(vec2(-0.29, 0.4)))
    const shade = exp(
      abs(dot(shadow, vec2(0.4, 0.91)))
        .pow(2)
        .negate()
        .mul(0.69)
        .sub(shadow.x.mul(shadow.x).mul(0.059)),
    ).mul(smoothstep(0, 1.4, whaleCenter.y.sub(pos.y)))
    const sunlight = facing
      .mul(1.04)
      .add(caustic.mul(facing.add(0.075)).mul(1.34))
      .mul(shade.mul(-0.65).add(1))
    const ambient = vec3(0.46, 0.68, 0.89).mul(bounce.mul(fixed ? 0.79 : 0.78))
    let rgb = albedo.mul(ambient.add(vec3(1, 1, 0.93).mul(sunlight)))
    if (fixed) {
      rgb = rgb.mul(occlusion).mul(glow.mul(-0.82).add(1))
      if (kind === 'benthos') rgb = rgb.add(albedo.mul(0.52))
      if (!rock) {
        rgb = rgb.add(albedo.mul(edge.mul(0.18).add(0.16)).mul(glow.oneMinus()))
        rgb = rgb.add(
          albedo
            .mul(vec3(0.36, 0.62, 1.5))
            .add(albedo.bgr.mul(0.19))
            .mul(glow)
            .mul(edge.add(0.17)),
        )
      }
    } else {
      const fresnel = edge.mul(top.mul(0.25).add(0.014))
      rgb = rgb.add(vec3(0.33, 0.78, 1).mul(fresnel.add(shine.mul(0.17))))
      if (kind === 'fish') {
        const grain = texture(water, uv().mul(4)).b
        const scales = sin(
          uv()
            .x.mul(236)
            .add(sin(uv().y.mul(190))),
        ).mul(sin(uv().y.mul(190)))
        rgb = rgb
          .mul(grain.mul(0.34).add(0.83))
          .add(c.mul(0.34))
          .add(vec3(0.6, 0.95, 1).mul(scales.mul(0.19).mul(shine)))
        if (!painted) rgb = rgb.add(vec3(0.46, 0.79, 0.91).mul(shine.mul(1.5)))
        if (painted) {
          const bands = cos(fishUV.y.mul(685).add(fishUV.x.mul(143))).mul(0.094)
          rgb = mix(rgb, rgb.mul(0.77).add(vec3(0.22, 0.29, 0.32).mul(bands.add(0.16))), foil)
        }
        rgb = rgb.mul(glow.mul(-0.68).add(1))
      }
      if (kind === 'predator' || kind === 'cetacean' || kind === 'shark') {
        const glints = pow(dot(normal, normalize(v.add(lightDir))).saturate(), 9)
        const scatter = edge.mul(top.mul(0.24).add(0.02))
        rgb = rgb.mul(1.14).add(vec3(0.23, 0.55, 0.75).mul(glints.mul(0.16).add(scatter)))
      }
      if (kind === 'crustacean') rgb = rgb.add(albedo.mul(0.21)).add(vec3(0.7, 0.93, 1).mul(shine.mul(0.17)))
      if (kind === 'turtle') rgb = rgb.add(albedo.mul(0.36))
      if (kind === 'shark' || kind === 'ray')
        rgb = rgb.add(vec3(0.21, 0.66, 1).mul(edge.mul(top.add(0.043)).mul(0.32)))
    }
    const falloff = float(1).div(pos.sub(cameraPosition).length().mul(0.21).pow(2).add(0.72))
    const sunspot = cone(direction).mul(falloff).mul(dot(normal, v).max(0.16))
    rgb = rgb.add(albedo.mul(vec3(2.36, 1.98, 1.46)).mul(sunspot))
    rgb = rgb.div(rgb.mul(0.38).add(0.91))
    return vec4(fog(rgb).add(vec3(0.034, 0.048, 0.054).mul(cone(direction))), 1)
  })()
  return m
}
