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
          ? 0.12 * z * z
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
    radius: 0,
    weight: 1,
    frame: -1,
  }
}
function prepare(b, frame, decay) {
  const { mesh, index, center, offset, balls, local } = b
  if (mesh.isInstancedMesh) mesh.getMatrixAt(index, m)
  else {
    mesh.updateMatrix()
    m.copy(mesh.matrix)
  }
  if (b.frame !== frame - 1) offset.setScalar(0)
  b.frame = frame
  offset.multiplyScalar(decay)
  center.setFromMatrixPosition(m).add(offset)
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
    const decay = Math.exp(-dt * 3.5)
    active.length = 0
    for (const mesh of meshes) {
      if (!mesh.visible || mesh.userData.fixed || mesh.userData.jelly) continue
      if (!cache.has(mesh)) cache.set(mesh, [])
      const pool = cache.get(mesh)
      const count = mesh.isInstancedMesh ? mesh.count : 1
      for (let i = 0; i < count; i++) {
        const item = (pool[i] ??= body(mesh, i))
        prepare(item, frame, decay)
        active.push(item)
      }
    }
    // Sweep and prune, retaining nearby pairs for the iterative contact solver.
    // Rebuild the candidate list after large movements and before convergence.
    let rebuild = true
    for (let pass = 0; pass < 18; pass++) {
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
