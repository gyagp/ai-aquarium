import { bottomGarden } from './benthos.js'
import { collisions } from './collisions.js'
import { seaLevel } from './surface.js'
import { reefFish, firstReefId } from './reef-families.js'
import { jellyGarden } from './jellyfish.js'
import { pelagic } from './pelagic.js'
import { zones } from './chart.js'
import { turtle } from './turtle.js'
import { seabed } from './seabed.js'
import { floor } from './reef.js'
import { bubbles, regulator, air } from './audio.js'
import * as T from 'three/webgpu'
import { V, sin, cos, rand, TAU } from './geometry.js'
import { material, setPalette, ocean, clock, waterline } from './ocean.js'
import { whale, fish, manta } from './animals.js'
import { skins } from './collection.js'
import { whaleCenter } from './ocean.js'
import { reef, strait } from './reef.js'

function particles(scene) {
  const n = 1450,
    bubbles = 95
  const data = Array.from({ length: n }, (_, i) => [
    rand(-15, 15),
    rand(-6, 7),
    rand(-12, 15),
    rand(0.004, 0.022),
    rand(0, 6),
    i < bubbles,
  ])
  const dust = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: particleMap(false),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.61,
    }),
    n - bubbles,
  )
  const air = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: particleMap(true),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.68,
    }),
    bubbles,
  )
  scene.add(dust, air)
  dust.frustumCulled = air.frustumCulled = false
  const o = new T.Object3D()
  return (t, camera) => {
    dust.visible = air.visible = camera.getWorldPosition(o.position).y < seaLevel.value
    if (!dust.visible) return
    o.quaternion.copy(camera.quaternion)
    for (let i = 0; i < n; i++) {
      const [x, y, z, r, p, b] = data[i]
      const Y = ((y + 6 + t * (b ? 0.42 : 0.038)) % 13) - 6
      o.position.set(
        (b ? Math.sign(x) * (4 + p * 0.31) + r * 12 : x) + 0.28 * sin(p + t * 0.56 + Y),
        Y,
        b ? z * 0.47 + 1 : z,
      )
      o.scale.setScalar(r * (b ? 6 : 1.53))
      o.updateMatrix()
      if (b) air.setMatrixAt(i, o.matrix)
      else dust.setMatrixAt(i - bubbles, o.matrix)
    }
    dust.instanceMatrix.needsUpdate = air.instanceMatrix.needsUpdate = true
  }
}
function particleMap(ring) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d'),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [d, a] of ring
    ? [
        [0, 0],
        [0.62, 0.03],
        [0.79, 0.26],
        [0.85, 0.91],
        [0.9, 0],
      ]
    : [
        [0, 0.89],
        [0.32, 0.62],
        [1, 0],
      ])
    g.addColorStop(d, 'rgba(155,242,255,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  if (ring) {
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.ellipse(21, 14, 7, 4, -0.58, 0, TAU)
    ctx.fill()
  }
  return new T.CanvasTexture(canvas)
}
function schools(scene, targets) {
  const groups = [
    // species, count, center, radii, size, direction
    [1, 32, -4, -0.82, 0.66, 3.1, 1.18, 2, 0.39, -1],
    [1, 29, 5, 0.15, -2, 2.6, 1.51, 1.8, 0.41, 1],
    [2, 4, 2.95, -1.4, 2.32, 1.83, 1.13, 1.1, 0.86, 1],
    [2, 5, -6, 1, -2, 1.8, 1.24, 1, 0.75, -1],
    [3, 7, -3.65, -1.93, 2, 1.74, 0.82, 1.21, 0.62, -1],
    [3, 7, 5, -1.14, -2, 1.7, 0.8, 2, 0.63, 1],
    [4, 8, -0.66, -2.01, 0.6, 3.21, 0.82, 1.43, 0.65, -1],
    [4, 9, 6, 1.75, -3, 1.94, 1.27, 1.45, 0.67, 1],
    [5, 270, -6, 3.4, -4.2, 5, 1.46, 3, 0.41, -1],
    [5, 195, 6, 2.9, -5.6, 5, 1.8, 2.3, 0.49, 1],
    [5, 142, 0, -0.62, -8, 5, 1.23, 2.12, 0.34, 1],
    [5, 246, 0, 2, 21, 8, 2, 3, 0.43, -1],
    [1, 36, -1, 0.1, 17, 4, 1.4, 1.2, 0.47, 1],
    [3, 17, 2, 0, 18, 4, 1.5, 2, 0.6, -1],
    [8, 3, 2.91, -1.12, 2.61, 2.24, 0.85, 0.91, 0.93, 1],
    [9, 5, -3.38, -1.12, 1.21, 2.21, 1.1, 1.22, 0.67, -1],
    [10, 5, -4.11, -0.62, -1, 1.8, 0.61, 0.8, 0.66, 1],
    [11, 3, 4.6, 0.81, -2.2, 2, 0.7, 0.87, 0.73, -1],
    [12, 3, -1.6, -1.96, 1.1, 1.86, 0.71, 1, 0.7, 1],
    [13, 24, 4.72, 0.69, -1.71, 2.35, 1.14, 0.89, 0.35, 1],
    [14, 3, -3.5, -2.6, -0.25, 1.92, 0.8, 1, 0.98, -1],
    [15, 4, 5, 0.11, -1.47, 1.7, 0.62, 1.1, 0.84, 1],
    [16, 7, 3.6, -1.8, 1.21, 2.21, 0.71, 0.82, 0.38, -1],
  ]
  // Small shoals at regular dive sites. All members also have a dedicated group dive.
  reefFish.forEach((_, i) => {
    const sign = i % 2 ? -1 : 1
    groups.push([
      firstReefId + i,
      5,
      sign * (2.8 + 0.62 * (i % 5)),
      -1.55 + 0.54 * (i % 4),
      -0.7 + (i % 3),
      1.65,
      0.74,
      1.24,
      i < 6 ? 0.43 : 0.74,
      sign,
    ])
  })
  const list = [],
    m = material('fish')
  for (let id = 1; id < skins.length; id++) {
    if (!skins[id] && id !== 5) continue
    const shoal = []
    for (const [key, n, x, y, z, dx, dy, dz, s, sign] of groups) {
      if (key !== id) continue
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU),
          r = Math.sqrt(rand()),
          X = r * cos(a),
          Y = r * sin(a)
        shoal.push({
          x,
          y,
          z,
          dx,
          dy,
          dz,
          sign,
          X,
          Y,
          Z: rand(-1, 1),
          size: rand(0.66, 1.31) * s,
          p: rand(0, TAU),
          pos: V(),
          heading: V(),
        })
      }
    }
    const baseCount = shoal.length
    // Interleave different areas so density changes are visible in all directions.
    for (let i = shoal.length - 1; i > 0; i--) {
      const j = Math.floor(rand(0, i + 1))
      const temp = shoal[i]
      shoal[i] = shoal[j]
      shoal[j] = temp
    }
    if ([8, 9, 12].includes(id)) {
      for (let i = 0; i < 24; i++)
        shoal.push({
          ...shoal[i % baseCount],
          X: rand(-1, 1),
          Y: rand(-1, 1),
          Z: rand(-1, 1),
          p: rand(0, TAU),
          pos: V(),
          heading: V(),
        })
    }
    const capacity = Math.max(24, shoal.length * (id === 5 ? 2 : 4))
    const mesh = new T.InstancedMesh(
      skins[id]?.geometry ?? fish(id),
      skins[id] ? material('fish', skins[id].map) : m,
      capacity,
    )
    const side = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    mesh.geometry.setAttribute('sideAxis', side)
    mesh.userData.species = id
    mesh.frustumCulled = false
    scene.add(mesh)
    targets.push(mesh)
    list.push({ mesh, shoal, id, side, baseCount })
  }
  const o = new T.Object3D(),
    goal = V(),
    delta = V()
  const localFish = {
    0: [53, 54, 58, 60, 61, 62, 65, 68, 70, 71],
    5: [63, 68, 71],
    6: [57, 59, 62, 67, 68, 69],
  }
  // Shoals occupy world-space sectors around the entry point. Their phase is
  // independent of the diver's heading, even when turning in place in VR.
  const sideRoutes = [0, 2, 1, 0, 2]
  function surround(mesh, side, shoal, start, extra, id, t, zone, group, diver, center, elapsed) {
    const jacks = id === 5
    const wide = [3, 4, 7].includes(zone)
    for (let j = 0; j < extra; j++) {
      const a = shoal[j % shoal.length]
      const band = jacks && ![4, 7].includes(zone) ? sideRoutes[j % 5] : j % 3
      const k = jacks ? j : Math.floor(j / 3)
      const drift = t * (jacks ? 0.23 : 0.32) + id * 4.55 + band * 1.77
      const offset = (((k * 0.61803399 + id * 0.38197) % 1) - 0.5) * 1.35
      const theta = ((band + 1) * Math.PI) / 2 + offset + 0.16 * sin(drift + a.X)
      const r =
        (jacks ? (wide ? 12 : 9.6) : group ? 5.7 : 7.35) +
        a.Z * (jacks ? 2.9 : 1.38) +
        0.72 * cos(drift + a.Y)
      const h = jacks ? (wide ? 0.25 : 1.65) + a.Y * (wide ? 4 : 2.45) : -0.28 + a.Y * 2.75
      o.position.set(sin(theta) * r, h + 0.46 * sin(a.p + t * 0.43 + band), 10 - cos(theta) * r)
      if (zone === 7) {
        const phase = t * 0.52 + a.p
        const radius = 3.3 + a.Z * 1.45
        o.position.set(
          11 * sin(((band + 1) * Math.PI) / 2) + radius * cos(phase),
          a.Y * 5,
          10 - 11 * cos(((band + 1) * Math.PI) / 2) + radius * sin(phase),
        )
        o.rotation.set(0, Math.atan2(cos(phase), sin(phase)), 0.08 * sin(phase), 'YXZ')
      } else {
        o.rotation.set(
          0,
          theta + Math.atan2(0.41 * sin(drift + a.Y), -cos(drift + a.X)),
          0.12 * cos(a.p + t * 0.42),
          'YXZ',
        )
      }
      if (elapsed < 2.7) {
        delta.subVectors(o.position, center)
        const pulse = Math.max(0, 1 - delta.length() / 4) * sin(Math.sqrt(elapsed / 2.7) * Math.PI)
        o.position.addScaledVector(delta.normalize(), pulse * 1.6)
      }
      delta.subVectors(o.position, diver)
      const range = delta.length()
      if (range < 1.35) o.position.addScaledVector(delta.normalize(), 1.35 - range)
      o.scale.setScalar(
        group ? group.size * (0.65 + 0.21 * a.X) : a.size * (zone === 7 ? 1.2 : zone === 0 ? 0.83 : 1),
      )
      o.updateMatrix()
      mesh.setMatrixAt(start + j, o.matrix)
      const e = o.matrix.elements
      side.setXYZ(start + j, e[8], e[9], e[10])
    }
    mesh.count = start + extra
  }
  let lastZone, lastGroup
  return (t, dt, density, zone, center, elapsed, diver, group, age, camera) => {
    const narrow = !camera.parent && camera.aspect < 0.86
    const span = camera.parent
      ? 7.3
      : 2 * (narrow ? 5.4 : 4.58) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect

    for (const { mesh, shoal, id, side, baseCount } of list) {
      if (group !== lastGroup) {
        delete mesh.userData.cruise
        delete mesh.userData.showcase
      }
      if (group) {
        const slot = group.ids.indexOf(id)
        mesh.visible = slot >= 0
        if (slot < 0) continue
        // One foreground fish per species, even at minimum density. Stagger the
        // two rows and swim along shallow ellipses so their profiles stay legible.
        mesh.count = 1 + Math.round(density * (group.size < 1 ? 2 : 4))
        mesh.userData.showcase = 0
        mesh.userData.cruise = group.size * 2.15
        const columns = narrow ? 2 : Math.ceil(group.ids.length / 2)
        const rows = Math.ceil(group.ids.length / columns)
        const row = Math.floor(slot / columns)
        const count = Math.min(columns, group.ids.length - row * columns)
        const phase = age * (group.size < 1 ? 0.42 : 0.31) + row * 2.8 + (slot % columns) * 0.69
        for (let i = 0; i < mesh.count; i++) {
          const p = i ? phase + i * 2.37 + slot * 2.17 : phase
          const a = slot + i * group.ids.length
          const sideSign = row % 2 ? -1 : 1
          if (!i) {
            const width = Math.min(span * 0.89, narrow ? 3.6 : 7.32)
            const height = narrow ? 5.5 : 3.04
            o.position.set(
              (((slot % columns) + 0.5) / count - 0.5) * width + sideSign * (narrow ? 0.26 : 0.44) * sin(p),
              (0.5 - (row + 0.5) / rows) * height + 0.26 * sin(p * 1.6 + slot * 2.6),
              (narrow ? 4.6 : 5.42) + 0.23 * cos(p) + 0.19 * sin(slot * 3.4),
            )
          } else {
            o.position.set(
              5.5 * sin(p + a * 0.21),
              -0.18 + 2.3 * cos(a * 1.78 + p * 0.61),
              0.25 + 2.2 * cos(p + a * 0.21),
            )
          }
          if (elapsed < 2.7) {
            delta.subVectors(o.position, center)
            const impulse = Math.max(0, 1 - delta.length() / 3) * sin(Math.sqrt(elapsed / 2.7) * Math.PI)
            o.position.addScaledVector(delta.normalize(), impulse * 1.12)
          }
          const angle = i ? p + a * 0.21 : p
          o.rotation.set(
            0,
            Math.atan2(-sin(angle) * (i ? 0.4 : 0.21), -cos(angle) * (i ? 1 : sideSign)),
            0.105 * sin(p * 1.6 + slot),
            'YXZ',
          )
          o.scale.setScalar(
            group.size *
              (i
                ? 0.54 + 0.18 * sin(a)
                : (1.06 + 0.09 * sin(slot * 2)) * Math.min(1, span / (columns * 1.72))),
          )
          o.updateMatrix()
          mesh.setMatrixAt(i, o.matrix)
          const e = o.matrix.elements
          side.setXYZ(i, e[8], e[9], e[10])
        }
        surround(mesh, side, shoal, mesh.count, 3 * mesh.count, id, t, zone, group, diver, center, elapsed)
        side.needsUpdate = mesh.instanceMatrix.needsUpdate = true
        mesh.boundingSphere = null
        continue
      }
      const garden = zone === 6 && [8, 9, 12].includes(id)
      const storm = zone === 7
      const ratio =
        id >= firstReefId
          ? localFish[zone]?.includes(id)
            ? 0.4
            : 0
          : [
              1,
              id === 5 ? 0.48 : 0,
              0,
              id === 5 ? 0.55 : 0,
              id === 5 ? 0.2 : 0,
              [2, 3, 5, 9, 12].includes(id) ? 0.25 : 0,
              garden ? 1 : [1, 5, 13, 14].includes(id) ? 0.14 : 0,
              id === 5 ? 1 : 0,
              [1, 3, 5, 13].includes(id) ? 0.23 : 0,
              [1, 4, 5, 14].includes(id) ? 0.19 : 0,
              [1, 8, 9, 5].includes(id) ? 0.23 : 0,
            ][zone]
      const total = Math.ceil((garden ? shoal.length : baseCount) * density * ratio)
      mesh.count = id === 5 ? Math.ceil(total * (storm ? 0.5 : 0.48)) : total
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      for (let i = 0; i < mesh.count; i++) {
        const a = shoal[i],
          { x, y, z, dx, dy, dz, X, Y, Z, p, size, sign, pos, heading } = a
        const phase = t * (id === 5 ? 0.165 : 0.263) + p * 0.16 + X * 0.69 - 0.8
        const radius = id === 5 ? 3.18 : 1.76
        goal.set(
          x + dx * X - sign * radius * sin(phase) + 0.26 * cos(t * 0.71 + p),
          y + dy * Y + 0.28 * sin(X * 2 + t * 0.61) + 0.14 * cos(t + p),
          z + dz * Z + 1.08 * cos(phase) - 0.62,
        )
        if (storm) {
          const theta = t * 0.54 + p + Y * 1.3
          const r = 3.3 + Z * 1.31 + 0.52 * cos(Y * 4 + t * 0.48)
          goal.set(
            r * cos(theta) + 1.2 * sin(Y * 2 + t * 0.34),
            Y * 5.4 + 0.52 * sin(2 * theta + X),
            r * sin(theta) - 1.1,
          )
        } else if (garden) {
          const k = [9, 8, 12].indexOf(id)
          goal.set(
            3.57 * sin(0.32 * t + k * 2.09 + X * 0.74) + Z,
            1.45 * Y + 0.9 * cos(k * 2 + 0.43 * t),
            1.76 * Z + 1.2 * cos(k * 2 + 0.32 * t) + 1,
          )
        } else if (zone === 4) goal.set(goal.x * 1.45, goal.y + 3.2, goal.z - 12)
        if (id !== 5 || storm) {
          // The pressure wave from a tap disperses fish along the direction away from the source.
          if (elapsed < 2.7) {
            delta.subVectors(goal, center)
            const k = Math.max(0, 1 - delta.length() / 4.3) * Math.sin(Math.sqrt(elapsed / 2.7) * Math.PI)
            goal.addScaledVector(delta.normalize(), k * 2.9)
          }
          delta.subVectors(goal, diver)
          if (delta.lengthSq() < 3.61) goal.addScaledVector(delta.normalize(), 1.9 - goal.distanceTo(diver))
        }
        const fresh = !!lastGroup || lastZone !== zone || heading.lengthSq() === 0
        if (fresh) {
          pos.copy(goal)
          if (storm) heading.set(-sin(t * 0.54 + p + Y * 1.3), 0.08, cos(t * 0.54 + p + Y * 1.3))
          else heading.set(-sign * cos(phase), 0.13 * sin(p), -0.48 * sin(phase))
        }
        delta.subVectors(goal, pos)
        if (!fresh && delta.lengthSq() > 0.0001) {
          delta.normalize()
          delta.y = T.MathUtils.clamp(delta.y, -0.38, 0.38)
          heading.lerp(delta, 1 - Math.exp(-dt * 3.5))
        }
        pos.lerp(goal, 1 - Math.exp(-dt * 2.2))

        o.position.copy(pos)
        o.rotation.set(
          0,
          Math.atan2(heading.z, -heading.x),
          -Math.atan2(heading.y, Math.hypot(heading.x, heading.z)),
          'YXZ',
        )
        o.scale.setScalar(size * (storm ? 1.2 : garden ? 1.18 : 1))
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
        const e = o.matrix.elements
        side.setXYZ(i, e[8], e[9], e[10])
      }
      const extra =
        id === 5
          ? storm
            ? total * 2 - mesh.count
            : Math.ceil(total * (zone === 4 ? 0.82 : 0.92))
          : Math.ceil(total * (zone === 0 ? 1.27 : 2.1))
      surround(mesh, side, shoal, mesh.count, extra, id, t, zone, group, diver, center, elapsed)
      side.needsUpdate = mesh.instanceMatrix.needsUpdate = true
      mesh.boundingSphere = null
    }
    lastZone = zone
    lastGroup = group
  }
}
export function createWorld() {
  const scene = new T.Scene(),
    targets = [],
    heroes = zones.map(() => [])
  const dome = ocean(),
    waves = waterline()
  scene.add(dome, waves)
  const { setDepth, detailAt, loadDetails, sandHeight } = reef(scene, targets)
  const animateDust = particles(scene),
    animateFish = schools(scene, targets)
  const shark = whale(),
    ray = manta()
  heroes[0].push(shark)
  heroes[1].push(ray, ray.clone(), ray.clone())
  const halo = particleMap(false)
  const driftJellies = jellyGarden(heroes[2], halo)
  const cruise = pelagic(heroes, shark)
  const swimmer = turtle()
  swimmer.userData.species = 38
  for (let i = 0; i < 9; i++) heroes[5].push(swimmer.clone())
  heroes.forEach((set, zone) =>
    set.forEach((obj) => {
      if (zone < 2) obj.userData.species = [0, 6][zone]
      targets.push(obj)
      scene.add(obj)
    }),
  )
  const resolveContacts = collisions()
  const flanks = []
  const axis = V(0, 1, 0)
  for (const [area, count] of [
    [0, 1],
    [1, 2],
    [3, 3],
    [4, 3],
    [5, 5],
  ]) {
    for (let sector = 1; sector <= 3; sector++) {
      for (let i = 0; i < count; i++) {
        const source = heroes[area][(i + sector - 1) % heroes[area].length]
        const copy = source.clone()
        copy.visible = false
        flanks.push({ source, copy, angle: (sector * Math.PI) / 2, area, i })
        targets.push(copy)
        scene.add(copy)
      }
    }
  }
  const shiftBed = seabed(scene, targets, floor)
  const placeBottom = bottomGarden(scene, targets, sandHeight)
  scene.add(swimmer)
  targets.push(swimmer)
  const arch = strait()
  scene.add(arch)
  const bubble = new T.Object3D()
  const center = V()
  const breath = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: particleMap(true),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.84,
    }),
    28,
  )
  breath.frustumCulled = false
  scene.add(breath)
  let breathing = false
  const inhaleOrigin = V(),
    dir = V(),
    head = V()
  function breathe(t, camera) {
    const phase = (t + 1.45) % 6.35
    regulator(phase)
    breath.visible = head.y < seaLevel.value - 0.2 && phase < 2.85
    if (!breath.visible) {
      breathing = false
      return
    }
    camera.getWorldPosition(head)
    if (!breathing) {
      breathing = true
      inhaleOrigin.copy(head)
      bubbles()
    }
    for (let i = 0; i < breath.count; i++) {
      const age = Math.max(0, phase - (i % 13) * 0.084)
      const s = i % 2 ? 1 : -1
      dir.set(s * (0.47 + 0.064 * sin(i)), -0.46, -0.79).applyQuaternion(camera.quaternion)
      bubble.position.copy(inhaleOrigin).add(dir)
      bubble.position.y += age * 0.69
      bubble.position.x += s * age * 0.109 + 0.027 * sin(14 * age + i)
      bubble.position.z += 0.028 * cos(i + age * 9)
      bubble.quaternion.copy(camera.quaternion)
      const r =
        Math.min(1, age * 7) * (0.008 + (0.029 * (i % 6)) / 6) * Math.max(0, Math.min(1, (2.85 - phase) * 3))
      bubble.scale.set(r * 1.28, r, r)
      bubble.updateMatrix()
      breath.setMatrixAt(i, bubble.matrix)
    }
    breath.instanceMatrix.needsUpdate = true
  }
  let arrival = 0
  let elapsed = 10
  function splash(p) {
    center.copy(p)
    elapsed = 0
  }
  let zone = 0
  let group
  function change(i, family) {
    group = family
    zone = i
    arrival = clock.value
    seaLevel.value = zones[zone][2]
    setPalette([5, 1, 6][zone - 8] ?? zone)
    setDepth(zone >= 8 ? 0 : zone, zone === 9 || zone === 10)
    shiftBed(zone >= 8 ? 0 : zone)

    for (const obj of targets)
      if (obj.userData.fixed)
        obj.visible = ![2, 4, 7].includes(zone) && (zone < 8 || obj.userData.species <= 26)
    placeBottom(zone)
    swimmer.visible = !group && zone < 2
    arch.visible = zone === 1
    heroes.forEach((set, j) => set.forEach((o) => (o.visible = !group && j === zone)))
    elapsed = 10
  }
  change(0)
  function update(t, dt, camera, density) {
    clock.value = t
    const scale = camera.parent ? 1 : T.MathUtils.clamp(camera.aspect * 1.16, 0.66, 1)
    shark.scale.setScalar(scale)
    shark.position.set(
      scale * (0.76 - 0.98 * sin(t * 0.151)),
      0.93 + 0.23 * sin(t * 0.3),
      -0.15 + 0.53 * sin(0.27 * t),
    )
    whaleCenter.value.copy(shark.position)
    if (zone !== 0 || group) whaleCenter.value.y = -100
    shark.rotation.set(
      0.08 * sin(0.35 * t) + 0.196,
      0.46 + 0.157 * sin(t * 0.24),
      0.022 + 0.044 * cos(t * 0.264),
      'YXZ',
    )
    cruise(t - arrival, zone)
    if (zone === 5)
      heroes[5].forEach((o, i) => {
        const a = 0.2 * (t - arrival) + i * 2.4
        const x = [0, -3.4, 4, -1, 4.7, -6, 7, -5.7, 1.8][i]
        const y = [0.24, 1.55, -0.69, -1.56, 2.85, -0.72, 1.96, 3.26, 0.9][i]
        o.position.set(
          x - 1.54 * sin(a),
          y + 0.39 * sin(a * 1.9),
          [2.8, -0.23, 1, -0.46, -4, -2, -3, -4, -6][i] + 1.3 * cos(a),
        )
        o.rotation.set(
          0.35 + 0.32 * sin(a),
          Math.atan2(-1.3 * sin(a), 1.54 * cos(a)) + 0.48,
          0.1 * sin(a * 2),
          'YXZ',
        )
        o.scale.setScalar(i ? 0.66 + 0.29 * cos(i * 1.7) : 1.29)
      })
    const orbit = t * 0.145 - 0.44
    swimmer.position.set(-3.46 * sin(orbit), -1.13 + 0.45 * cos(t * 0.28), -1.21 + 2.8 * cos(orbit))
    swimmer.rotation.set(
      0.34 + 0.12 * cos(t * 0.39),
      Math.atan2(-2.8 * sin(orbit), 3.46 * cos(orbit)),
      0.12 * sin(t * 0.28),
      'YXZ',
    )
    swimmer.scale.setScalar(1.01)
    heroes[1].forEach((o, i) => {
      o.scale.setScalar(i ? 0.67 : 1.04 * scale)
      o.position.set(
        [0, -5, 6][i] + 1.2 * sin(t * 0.25 + i),
        [0.83, 2, -0.27][i] + 0.46 * cos(t * 0.42 + i * 3),
        [0.6, -4, -4][i],
      )
      o.rotation.set(
        0.166 * sin(t * 0.35 + 2 * i) + (i ? 0.19 : 0),
        1.23 + i * 0.35,
        (i ? -0.41 : -0.23) + 0.106 * sin(t * 0.61),
        'YXZ',
      )
    })
    for (const { source, copy, angle, area, i } of flanks) {
      copy.visible = area === zone && !group
      if (!copy.visible) continue
      const phase = t * 0.18 + angle * 2.2 + i * 1.7
      const reach = area === 4 ? 14 : area === 3 ? 9 : area === 5 ? 7.3 : 8
      copy.position.set(
        (i % 2 ? 1 : -1) * i * 2.9 + 1.55 * sin(phase),
        source.position.y * 0.68 + 0.68 * sin(phase * 0.7) + (area === 3 || area === 4 ? (i - 1) * 1.74 : 0),
        -reach - 1.1 * cos(phase) - i * 1.8,
      )
      copy.position.applyAxisAngle(axis, -angle)
      copy.position.z += 10
      copy.quaternion.copy(source.quaternion)
      copy.rotateOnWorldAxis(axis, -angle + 0.28 * sin(phase))
      copy.scale.copy(source.scale).multiplyScalar(area === 0 ? 0.76 : 0.91)
    }
    if (zone === 2) driftJellies(t - arrival)
    elapsed += dt
    camera.getWorldPosition(head)
    if (![2, 4, 7].includes(zone)) detailAt(head)
    animateFish(t, dt, density, zone, center, elapsed, head, group, t - arrival, camera)
    resolveContacts(targets, group ?? zone, dt)
    if (shark.visible) whaleCenter.value.copy(shark.position)
    dome.position.copy(head)
    waves.position.set(head.x, seaLevel.value, head.z)
    waves.visible = head.y > seaLevel.value - 0.25
    air(head.y >= seaLevel.value)
    animateDust(t, camera)
    breathe(t, camera)
  }
  return { scene, targets, update, change, splash, loadDetails }
}
