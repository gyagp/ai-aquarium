import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage()
  // Use the same modules, meshes and seed as the renderer, without a second render loop.
  await p.route('**/src/main.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'window.testReady = true' }),
  )
  await p.route('**/src/world.js', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    await route.fulfill({
      response,
      body: source.replace('resolveContacts(targets,', 'window.contacts=resolveContacts(targets,'),
    })
  })
  await p.goto(process.env.URL || 'http://localhost:5174')
  await p.waitForFunction(() => window.testReady)
  const measurements = await p.evaluate(async () => {
    const { createWorld } = await import('./src/world.js')
    const { families } = await import('./src/reef-families.js')
    const { PerspectiveCamera } = await import('three/webgpu')
    const world = createWorld(),
      camera = new PerspectiveCamera(55, 1.6, 0.04, 150)
    camera.position.z = 10
    let t = 0
    const summary = []
    for (const area of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, ...families]) {
      const zone = area.zone ?? area
      world.change(zone, area.ids ? area : undefined)
      let worst = 0,
        pair,
        counts = [0, 0, 0, 0],
        time = 0
      for (let j = 0; j < 42; j++) {
        t += 0.04
        const start = performance.now()
        world.update(t, 0.04, camera, 1)
        time += performance.now() - start
        if (j % 8 !== 0) continue
        const list = window.contacts
        if (!j) {
          const at = (v) => Math.round((Math.atan2(v.x, 10 - v.z) * 2) / Math.PI + 4) % 4
          for (const a of list) counts[at(a.center)]++
          for (const m of world.targets) if (m.visible && m.userData.jelly) counts[at(m.position)]++
        }
        for (let i = 0; i < list.length; i++) {
          const a = list[i]
          for (let k = i + 1; k < list.length; k++) {
            const b = list[k]
            if (a.center.distanceToSquared(b.center) > (a.radius + b.radius) ** 2) continue
            for (const x of a.balls)
              for (const y of b.balls) {
                const distance = Math.hypot(
                  a.center.x + x.x - b.center.x - y.x,
                  a.center.y + x.y - b.center.y - y.y,
                  a.center.z + x.z - b.center.z - y.z,
                )
                const penetration = x.r + y.r - distance
                if (penetration > worst) {
                  worst = penetration
                  pair = [a.mesh.userData.species, b.mesh.userData.species, j]
                }
              }
          }
        }
      }
      summary.push({
        zone: area.name ?? zone,
        counts,
        worst: +worst.toFixed(4),
        pair,
        ms: +(time / 42).toFixed(2),
      })
    }
    return summary
  })
  console.table(measurements.map((m) => ({ ...m, counts: m.counts.join(' / ') })))
  for (const { counts, worst } of measurements) {
    assert.ok(Math.min(...counts) > 0)
    assert.ok(worst < 0.0021)
    assert.ok(Math.max(...counts) < Math.min(...counts) * 2)
  }
} finally {
  await b.close()
}
