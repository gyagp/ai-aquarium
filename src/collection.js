import { reefFish, firstReefId } from './reef-families.js'
import * as T from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { C, V, rand, pick, TAU } from './geometry.js'
import { material, shadowAt } from './ocean.js'

const root = './public/sea/'
const draco = new DRACOLoader().setDecoderPath('./public/draco/').setWorkerLimit(2)
const loader = new GLTFLoader().setDRACOLoader(draco)
const textures = new T.TextureLoader()
const speciesKeys = [null, 4, 10, 24, 34, null, null, null, 51, 65, 70, 114, 123, 140, 172, 185, 132]
reefFish.forEach(([key], i) => {
  speciesKeys[firstReefId + i] = key
})
async function loadFish(key) {
  if (!key) return
  const [buf, map] = await Promise.all([
    fetch('./public/fish/' + key + '.bin').then((r) => r.arrayBuffer()),
    textures.loadAsync('./public/fish/' + key + '.webp'),
  ])
  map.colorSpace = T.SRGBColorSpace
  // Little endian uint32 vertex count, interleaved positions and UVs, uint16 triangles.
  const n = new DataView(buf).getUint32(0, true)
  const vertices = new T.InterleavedBuffer(new Float32Array(buf, 4, n * 5), 5)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.InterleavedBufferAttribute(vertices, 3, 0))
  geometry.setAttribute('uv', new T.InterleavedBufferAttribute(vertices, 2, 3))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(buf, 4 + n * 20), 1))
  geometry.computeVertexNormals()
  return { geometry, map }
}
async function loadScan(key, detailed = false) {
  const shell = key === 'shell'
  const gltf = await loader.loadAsync(
    root + (shell ? 'lambis_shell.gltf' : 'coral' + key + (detailed ? '-detail.glb' : '.glb')),
  )
  const obj = gltf.scene.children[0],
    g = obj.geometry
  const surf = obj.material
  surf.shell = shell
  surf.proxy = !shell && !detailed
  if (shell) {
    const [map, ao, normal] = await Promise.all(
      ['Diffuse', 'AO', 'nor_gl'].map((s) => textures.loadAsync(root + 'lambis_shell' + s + '.webp')),
    )
    for (const tex of [map, ao, normal]) tex.flipY = false
    map.colorSpace = T.SRGBColorSpace
    surf.map = map
    surf.aoMap = ao
    surf.normalMap = normal
  }
  // Exclude the separate scale bar included in a few of the specimen scans.
  if (key === 11 || key === 8) {
    const p = g.attributes.position,
      triangles = g.index.array
    const parent = Int32Array.from({ length: p.count }, (_, i) => i)
    const find = (i) => {
      while (i !== parent[i]) {
        parent[i] = parent[parent[i]]
        i = parent[i]
      }
      return i
    }
    const unique = new Map()
    for (let i = 0; i < p.count; i++) {
      const code = [p.getX(i), p.getY(i), p.getZ(i)].join(',')
      if (unique.has(code)) parent[i] = unique.get(code)
      else unique.set(code, i)
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const root = find(triangles[i])
      parent[find(triangles[i + 1])] = root
      parent[find(triangles[i + 2])] = root
    }
    const counts = new Uint32Array(p.count)
    for (const t of triangles) counts[find(t)]++
    const biggest = counts.indexOf(counts.reduce((a, b) => Math.max(a, b), 0))
    const keep = triangles.filter((t) => find(t) === biggest)
    if (keep.length > triangles.length * 0.79) {
      g.setIndex(new T.BufferAttribute(keep, 1))
      const start = keep[0]
      for (let i = 0; i < p.count; i++)
        if (find(i) !== biggest) p.setXYZ(i, p.getX(start), p.getY(start), p.getZ(start))
    }
  }
  // Museum specimens are stored in different units and up axes.
  if ([1, 2, 3, 4, 8, 11].includes(key)) g.rotateX(-Math.PI / 2)
  g.center()
  g.computeBoundingBox()
  const size = g.boundingBox.getSize(V()),
    k = 1 / Math.max(size.x, size.y, size.z)
  g.scale(k, k, k)
  g.translate(0, size.y * k * (key === 11 || key === 8 ? 0.39 : 0.43), 0)
  const colors = [],
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const sun = T.MathUtils.clamp(p.getY(i) * 1.8 + 0.37, 0.06, 1.12)
    colors.push(sun, sun, sun)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  for (const tex of [surf.map, surf.normalMap, surf.aoMap]) if (tex) tex.anisotropy = 8
  return [key, { geometry: g, material: material('scan', surf) }]
}
const coralIds = [0, 1, 2, 3, 4, 7, 8, 11, 12]
export const [skins, scans] = await Promise.all([
  Promise.all(speciesKeys.map(loadFish)),
  Promise.all([...coralIds, 'shell'].map((k) => loadScan(k))).then(Object.fromEntries),
])

export function garden(parent, targets, floor) {
  const colonies = new Map()
  let shell
  const display = []
  const pairs = []
  // Keep stable instance indices for picking. Only the nearest large colonies
  // are replaced in the color pass, with a little hysteresis at the boundary.
  const center = V()
  function detailAt(eye) {
    for (const { low, high, instances, mask, tint } of pairs) {
      const candidates = []
      for (let i = 0; i < low.count; i++) {
        const matrix = instances[i].matrix
        center.setFromMatrixPosition(matrix).add(parent.position)
        const score = (center.distanceTo(eye) / matrix.getMaxScaleOnAxis()) * (mask.getX(i) ? 1 : 0.88)
        if (score < 4.35) candidates.push([i, score])
      }
      const ids = candidates
        .sort((a, b) => a[1] - b[1])
        .slice(0, 2)
        .map((c) => c[0])
      if (high.userData.ids === ids.join()) continue
      high.userData.ids = ids.join()
      high.count = ids.length
      high.visible = !!ids.length
      mask.array.fill(1)
      ids.forEach((i, j) => {
        mask.setX(i, 0)
        high.setMatrixAt(j, instances[i].matrix)
        const c = instances[i].color
        tint.setXYZ(j, c.r, c.g, c.b)
      })
      mask.needsUpdate = tint.needsUpdate = high.instanceMatrix.needsUpdate = true
    }
  }
  async function loadDetails() {
    await Promise.all(
      display.map(async (low) => {
        const { id, instances, mask } = low.userData.lod
        const [, scan] = await loadScan(id, true)
        const high = new T.InstancedMesh(scan.geometry, scan.material, 2)
        high.visible = false
        high.frustumCulled = false
        const tint = new T.InstancedBufferAttribute(new Float32Array(6), 3)
        high.geometry.setAttribute('pigment', tint)
        parent.add(high)
        pairs.push({ low, high, instances, mask, tint })
      }),
    ).finally(() => draco.dispose())
  }
  function plant(id, x, y, z, size, color, tilt = 0) {
    const o = new T.Object3D()
    o.rotation.set(tilt, rand(0, TAU), rand(-0.17, 0.17), 'YXZ')
    o.position.set(x, y, z)
    o.scale.set(size, size * rand(0.88, 1.12), size)
    o.updateMatrix()
    if (!colonies.has(id)) colonies.set(id, [])
    colonies.get(id).push({ matrix: o.matrix, color: C(color) })
  }
  const pigments = [0xf0724f, 0xe3975c, 0xc56397, 0x8a87bc, 0xd74b46, 0xd3ad66, 0x68ae95, 0xc88973]
  function colony(x, y, z, s) {
    plant(pick([3, 11, 12]), x, y - 0.12 * s, z, s * 1.34, pick(pigments))
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4
      const rad = rand(0.48, 0.86)
      plant(
        pick(coralIds),
        x + s * rad * Math.cos(a),
        y - s * (0.1 + 0.52 * rad * rad),
        z + s * rad * Math.sin(a) * 0.84,
        s * rand(0.42, 0.87),
        pick(pigments),
        rand(-0.32, 0.51),
      )
    }
  }
  function finish() {
    // A low reef along the open sand channel gives each scan a reachable viewpoint.
    for (const [i, id] of coralIds.entries()) {
      const x = (i % 2 ? 1 : -1) * (1.59 + 0.14 * Math.cos(i))
      const z = 3.84 + Math.floor(i / 2) * 1.26 + (i % 2) * 0.48
      plant(id, x, floor(x, z) - 0.062, z, 1.02, pigments[i % pigments.length], 0.035)
      shadowAt(x, z, 1.11, 0.96)
    }
    for (let i = 0; i < 20; i++) {
      const x = rand(-2.7, 2.7),
        z = rand(-1, 9)
      const size = rand(0.17, 0.48)
      plant('shell', x, floor(x, z) - 0.016, z, size, 0xfff7e7)
      shadowAt(x, z, size, 0.87)
    }
    for (const [id, instances] of colonies) {
      const scan = scans[id]
      const mesh = new T.InstancedMesh(scan.geometry, scan.material, instances.length)
      const tint = new T.InstancedBufferAttribute(new Float32Array(instances.length * 3), 3)
      instances.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix)
        tint.setXYZ(i, color.r, color.g, color.b)
      })
      mesh.geometry.setAttribute('pigment', tint)
      mesh.userData.species = id === 'shell' ? 26 : 17 + coralIds.indexOf(id)
      mesh.userData.fixed = true
      if (id !== 'shell') mesh.userData.showcase = instances.length - 1
      if (id === 'shell') shell = mesh
      else {
        const mask = new T.InstancedBufferAttribute(new Float32Array(instances.length).fill(1), 1)
        mesh.geometry.setAttribute('showScan', mask)
        mesh.userData.lod = { id, instances, mask }
        display.push(mesh)
      }
      targets.push(mesh)
      parent.add(mesh)
    }
  }
  return {
    colony,
    finish,
    detailAt,
    loadDetails,
    align(zone) {
      shell.position.y = [0, -3.85, -2.9, -4, -12][zone]
      for (const mesh of display) mesh.count = mesh.userData.showcase + (zone === 0 ? 1 : 0)
    },
  }
}
