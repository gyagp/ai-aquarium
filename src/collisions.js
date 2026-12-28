import { Matrix4, Vector3 } from 'three/webgpu'

// Fit overlapping spheres to longitudinal slices of the actual model once.
// Wide animals use transverse slices as well, so a ray's wings don't turn
// its entire swimming space into one solid ball.
const shapes = new WeakMap()
function hull(mesh) {
  const geo = mesh.geometry
  if (shapes.has(geo)) return shapes.get(geo)
  const id = mesh.userData.species
  const small = mesh.isInstancedMesh,
    wide = id === 6 || id === 38
  const step = small ? 0.32 : id === 38 ? 0.55 : wide ? 0.87 : 1.25
  const bins = new Map(),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const cx = Math.round(x / step) * step
    const cz = wide ? Math.round(z / step) * step : 0
    const cy = small ? 0 : Math.round(y / step) * step
    const key = cx + ',' + cy + ',' + cz
    let ball = bins.get(key)
    if (!ball) {
      ball = { x: cx, y: cy, z: cz, r: 0 }
      bins.set(key, ball)
    }
    // Enclose the lateral and vertical excursions used by the swim shaders.
    const bend = small
      ? 0.29 * Math.max(0, x + 0.2) ** 2 + 0.03
      : id === 0
        ? 0.07 + 1.13 * ((x + 4.5) / 9) ** 2
        : id === 6
          ? 0.57 * Math.max(0, Math.abs(z) - 0.82) + 0.04 * Math.max(x - 2.02, 0) ** 2
          : id === 38
            ? 0.37 * Math.max(0, Math.abs(z) - 0.37)
            : 0.06 + Math.min(1, Math.max(0, (x + 2.5) / 7.5)) ** 2 * 1.15
    ball.r = Math.max(ball.r, Math.hypot(x - cx, y - cy, z - cz) + bend)
  }
  const balls = [...bins.values()]
  shapes.set(geo, balls)
  return balls
}

const m = new Matrix4()
function body(mesh, index) {
  const local = hull(mesh)
  return {
    mesh,
    index,
    local,
    balls: local.map(() => new Vector3()),
    center: new Vector3(),
    offset: new Vector3(),
    route: new Vector3(),
    velocity: new Vector3(),
    steer: new Vector3(),
    drift: new Vector3(),
    reach: 0,
    radius: 0,
    weight: 1,
    frame: -1,
  }
}
function prepare(b, frame, dt) {
  const { mesh, index, center, offset, balls, local } = b
  if (mesh.isInstancedMesh) mesh.getMatrixAt(index, m)
  else {
    mesh.updateMatrix()
    m.copy(mesh.matrix)
  }
  center.setFromMatrixPosition(m)
  if (b.frame !== frame - 1 || center.distanceToSquared(b.route) > 4) {
    offset.setScalar(0)
    b.velocity.setScalar(0)
    b.drift.setScalar(0)
  } else if (dt > 0) {
    // Follow the undisturbed trajectory. Contact corrections must never feed
    // back into our prediction of the next encounter.
    delta
      .subVectors(center, b.route)
      .multiplyScalar(1 / dt)
      .clampLength(0, 4)
    b.velocity.lerp(delta, 1 - Math.exp(-dt * 9))
  }
  b.frame = frame
  b.route.copy(center)
  b.steer.setScalar(0)
  center.add(offset)
  const scale = m.getMaxScaleOnAxis()
  m.setPosition(0, 0, 0)
  b.radius = 0
  for (let i = 0; i < balls.length; i++) {
    const q = balls[i].copy(local[i]).applyMatrix4(m)
    q.r = local[i].r * scale + 0.009
    b.radius = Math.max(b.radius, q.length() + q.r)
  }
  b.weight = 1 / (b.radius * b.radius * b.radius + 0.001)
  if (mesh.userData.showcase === index) b.weight *= 0.08
  b.reach = b.radius * 1.14 + 0.08 + Math.min(2.4, b.velocity.length() * 1.6)
}
const relative = new Vector3(),
  side = new Vector3(),
  nearest = new Vector3()
// Predict closest approach and steer laterally. Parallel shoal members
// can keep their formation. Head-on swimmers consistently pass on the right.
function anticipate(a, b) {
  const range = a.reach + b.reach
  if (a.center.distanceToSquared(b.center) > range * range) return
  relative.subVectors(a.velocity, b.velocity)
  const speed2 = relative.lengthSq()
  if (speed2 < 0.001) return
  const large = a.radius > 1.25 || b.radius > 1.25
  const horizon = large ? 2.7 : 1.65
  const first = a.radius > b.radius ? a : b
  const second = first === a ? b : a
  if (first !== a) relative.negate()
  const sections = large ? first.balls : null
  const width = second.radius * 1.08 + 0.055
  let urgency = 0
  for (let i = 0; i < (sections?.length ?? 1); i++) {
    delta.subVectors(first.center, second.center)
    if (sections) delta.add(sections[i])
    const closing = -delta.dot(relative)
    if (closing <= 0) continue
    const clearance = width + (sections ? sections[i].r : first.radius) * 1.13
    const t = Math.min(horizon, closing / speed2)
    delta.addScaledVector(relative, t)
    if (delta.lengthSq() >= clearance * clearance) continue
    const miss = delta.length()
    const risk = (clearance - miss) * (1 - (0.76 * t) / horizon)
    if (risk <= urgency) continue
    urgency = risk
    // Project away the component along the swimming axis to avoid braking.
    nearest.copy(delta).addScaledVector(relative, -delta.dot(relative) / speed2)
    if (nearest.lengthSq() < 0.0004) {
      nearest.set(-relative.z, 0, relative.x)
      if (nearest.lengthSq() < 0.00001) nearest.set(1, 0, 0)
    }
  }
  if (!urgency) return
  side
    .copy(nearest)
    .normalize()
    .multiplyScalar((urgency * 3.6) / (first.weight + second.weight))
  first.steer.addScaledVector(side, first.weight)
  second.steer.addScaledVector(side, -second.weight)
}
function steerSchool(active, dt) {
  active.sort((a, b) => a.center.x - a.reach - (b.center.x - b.reach))
  for (let i = 0; i < active.length; i++) {
    const a = active[i],
      edge = a.center.x + a.reach
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j]
      if (b.center.x - b.reach > edge) break
      anticipate(a, b)
    }
  }
  const response = 1 - Math.exp(-dt * 6)
  for (const fish of active) {
    // Keep separation through the pass, then ease back onto the patrol route.
    const limit = Math.min(2.3, 0.33 + fish.radius * 0.64 + fish.velocity.length() * 0.47)
    fish.steer.clampLength(0, limit)
    fish.drift.lerp(fish.steer, response)
    const recovery = fish.steer.lengthSq() > 0.001 ? 0.24 : 0.79
    fish.offset.multiplyScalar(Math.exp(-dt * recovery)).addScaledVector(fish.drift, dt)
    fish.center.copy(fish.route).add(fish.offset)
  }
}
const correction = new Vector3(),
  delta = new Vector3()
function separate(a, b, checkOnly = false) {
  const distance = a.radius + b.radius
  if (a.center.distanceToSquared(b.center) >= distance * distance) return 0
  let penetration = 0
  const x = a.center.x - b.center.x,
    y = a.center.y - b.center.y,
    z = a.center.z - b.center.z
  for (const left of a.balls) {
    const dx = x + left.x,
      dy = y + left.y,
      dz = z + left.z
    const range = left.r + b.radius
    if (dx * dx + dy * dy + dz * dz >= range * range) continue
    for (const right of b.balls) {
      delta.set(dx - right.x, dy - right.y, dz - right.z)
      const gap = left.r + right.r,
        d2 = delta.lengthSq()
      if (d2 >= gap * gap) continue
      const d = Math.sqrt(d2)
      if (gap - d <= penetration) continue
      penetration = gap - d
      if (d < 1e-7) correction.set(0, 1, 0)
      else correction.copy(delta).multiplyScalar(1 / d)
    }
  }
  if (penetration > 0 && !checkOnly) {
    const push = (penetration + 0.002) / (a.weight + b.weight)
    a.center.addScaledVector(correction, push * a.weight)
    a.offset.addScaledVector(correction, push * a.weight)
    b.center.addScaledVector(correction, -push * b.weight)
    b.offset.addScaledVector(correction, -push * b.weight)
  }
  return penetration
}
const byLeftEdge = (a, b) => a.center.x - a.radius - (b.center.x - b.radius)
// If dense contacts fail to converge, settle the lighter fish in the closest
// free vertical gap. Merge forbidden intervals for all overlapping cross sections.
function freeLane(fish, active) {
  const spans = []
  for (const other of active) {
    if (other === fish) continue
    const x = fish.center.x - other.center.x,
      z = fish.center.z - other.center.z
    if (x * x + z * z > (fish.radius + other.radius) ** 2) continue
    for (const a of fish.balls)
      for (const b of other.balls) {
        const r = a.r + b.r + 0.006
        const width = r * r - (x + a.x - b.x) ** 2 - (z + a.z - b.z) ** 2
        if (width <= 0) continue
        const y = other.center.y + b.y - a.y,
          h = Math.sqrt(width)
        spans.push([y - h, y + h])
      }
  }
  spans.sort((a, b) => a[0] - b[0])
  let lo = Infinity,
    hi = -Infinity
  const y = fish.center.y
  for (const [start, end] of spans) {
    if (start > hi) {
      if (start > y) break
      lo = start
    }
    hi = Math.max(hi, end)
  }
  if (y >= lo && y <= hi) {
    const shift = y - lo < hi - y ? lo - y : hi - y
    fish.center.y += shift
    fish.offset.y += shift
  }
}
export function collisions() {
  const cache = new WeakMap(),
    active = [],
    pairs = []
  let frame = 0,
    lastArea
  return (meshes, area, dt) => {
    frame += lastArea === area ? 1 : 2
    lastArea = area
    active.length = 0
    for (const mesh of meshes) {
      if (!mesh.visible || mesh.userData.fixed || mesh.userData.jelly) continue
      if (!cache.has(mesh)) cache.set(mesh, [])
      const pool = cache.get(mesh)
      const count = mesh.isInstancedMesh ? mesh.count : 1
      for (let i = 0; i < count; i++) {
        const item = (pool[i] ??= body(mesh, i))
        prepare(item, frame, dt)
        active.push(item)
      }
    }
    if (dt > 0) steerSchool(active, dt)
    // Sweep and prune, retaining nearby pairs for the iterative contact solver.
    // Rebuild the candidate list after large movements and before convergence.
    let rebuild = true
    for (let pass = 0; pass < 7; pass++) {
      if (rebuild) {
        active.sort(byLeftEdge)
        pairs.length = 0
        for (let i = 0; i < active.length; i++) {
          const a = active[i]
          const edge = a.center.x + a.radius + 0.1
          for (let j = i + 1; j < active.length; j++) {
            const b = active[j]
            if (b.center.x - b.radius > edge) break
            const r = a.radius + b.radius + 0.1
            if (a.center.distanceToSquared(b.center) < r * r) pairs.push(a, b)
          }
        }
      }
      let max = 0
      for (let j = 0; j < pairs.length; j += 2) max = Math.max(max, separate(pairs[j], pairs[j + 1]))
      if (max < 0.001 && rebuild) break
      rebuild = max > 0.04 || max < 0.001 || pass % 4 === 3
    }
    // Verify actual final positions, including contacts introduced on the last pass.
    active.sort(byLeftEdge)
    for (let i = 0; i < active.length; i++) {
      const a = active[i]
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j]
        if (b.center.x - b.radius > a.center.x + a.radius) break
        if (separate(a, b, true) > 0.002) freeLane(a.weight > b.weight ? a : b, active)
      }
    }
    for (const { mesh, index, center } of active) {
      if (mesh.isInstancedMesh) {
        const data = mesh.instanceMatrix.array,
          k = index * 16
        center.toArray(data, k + 12)
      } else mesh.position.copy(center)
    }
    return active
  }
}
