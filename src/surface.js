import * as T from 'three/webgpu'
import {
  Fn,
  atan,
  asin,
  cameraPosition,
  modelPosition,
  positionGeometry,
  positionWorld,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
  float,
  mix,
  smoothstep,
  sin,
  cos,
  normalize,
  dot,
  reflect,
  pow,
  max,
} from 'three/tsl'

const clouds = await new T.TextureLoader().loadAsync('./public/sky.webp')
clouds.colorSpace = T.SRGBColorSpace
clouds.wrapS = T.RepeatWrapping
export const seaLevel = uniform(8)
const solar = normalize(vec3(0.16, 0.75, -1))
const daylight = Fn(([d]) => {
  const u = atan(d.x, d.z.negate())
    .div(2 * Math.PI)
    .add(0.48)
  const v = asin(d.y.clamp(0, 1)).mul(2 / Math.PI)
  const cloud = texture(clouds, vec2(u, v)).rgb
  const sun = pow(max(dot(d, solar), 0), 650)
  return cloud.mul(vec3(1.03, 1.18, 1.35)).add(vec3(1, 0.94, 0.77).mul(sun.mul(2)))
})
export const horizon = Fn(([d, submerged]) => {
  const air = smoothstep(-0.14, 0.075, cameraPosition.y.sub(seaLevel))
  const beyond = mix(vec3(0.035, 0.17, 0.24), daylight(d), smoothstep(-0.008, 0.006, d.y))
  return mix(submerged, beyond, air.mul(smoothstep(-0.65, -0.05, d.y)))
})

// A nonuniform grid concentrates wave crests and reflected detail around the viewer.
export function surface(clock, water, blue, light) {
  const geo = new T.PlaneGeometry(2, 2, 224, 224).rotateX(-Math.PI / 2)
  const attr = geo.attributes.position
  const stretch = (n) => n * (3.4 + Math.pow(n, 4) * 95)
  for (let i = 0; i < attr.count; i++) attr.setXYZ(i, stretch(attr.getX(i)), 0, stretch(attr.getZ(i)))
  const mat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
  mat.forceSinglePass = true
  const waves = Fn(([xz]) => {
    let h = float(0),
      slope = vec2(0)
    for (const [x, z, a] of [
      [0.7, 1.15, 0.083],
      [-2.3, 1.4, 0.044],
      [1.6, 4.6, 0.019],
      [6.1, -2.1, 0.009],
      [-5.5, 10.1, 0.006],
    ]) {
      const k = vec2(x, z)
      const phase = dot(xz, k).sub(clock.mul(Math.sqrt(9.81 * Math.hypot(x, z))))
      h = h.add(sin(phase).mul(a))
      slope = slope.add(k.mul(cos(phase).mul(a)))
    }
    return vec3(slope, h)
  })
  mat.positionNode = Fn(() => {
    const local = positionGeometry
    const sample = waves(local.xz.add(modelPosition.xz))
    return local.add(vec3(0, sample.z, 0))
  })()
  mat.fragmentNode = Fn(() => {
    const delta = positionWorld.sub(cameraPosition)
    const d = normalize(delta)
    const q = positionWorld.xz
    const w = waves(q)
    const a = texture(water, q.mul(0.16).add(vec2(clock.mul(0.033), clock.mul(0.019)))).rg.sub(0.5)
    const b = texture(water, q.mul(0.53).sub(vec2(clock.mul(0.065), clock.mul(0.024)))).rg.sub(0.5)
    const slope = w.xy.add(a.mul(0.53)).add(b.mul(0.29))
    const n = normalize(vec3(slope.x.negate(), 1, slope.y.negate()))
    const r = reflect(d, n)
    const grazing = dot(n, d.negate()).saturate().oneMinus()
    const fresnel = pow(grazing, 4).mul(0.89).add(0.055)
    const shine = pow(max(dot(r, solar), 0), 780).mul(4)
    const sky = daylight(vec3(r.x, r.y.abs(), r.z))
    const tint = blue.mul(vec3(0.25, 0.75, 0.59)).add(vec3(0.002, 0.032, 0.05))
    const waterColor = mix(tint, sky, fresnel).add(vec3(1, 0.94, 0.74).mul(shine))
    const distant = smoothstep(8, 74, delta.length())
    const opacity = smoothstep(-0.12, 0.09, cameraPosition.y.sub(seaLevel)).mul(
      smoothstep(0.64, 0.05 + 1, d.y.negate())
        .mul(-0.35)
        .add(1),
    )
    return vec4(mix(waterColor, vec3(0.16, 0.32, 0.42), distant.mul(0.77)).mul(light), opacity)
  })()
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 100
  return mesh
}
