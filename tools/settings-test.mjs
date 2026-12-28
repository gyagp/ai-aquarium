import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await p.goto(process.env.URL || 'http://localhost:5174')
  const ready = () => p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 90000 })
  await ready()
  const backend = await p.textContent('#backend')
  assert.equal(await p.isVisible('#fps'), false)
  await p.click('#next')
  await p.click('#settings')
  await p.check('#showFps')
  await p.locator('#swimSpeed').fill('15')
  await p.click('#settings')
  await p.waitForFunction(() => /^[1-9][0-9]* FPS$/.test(document.getElementById('fps').textContent))
  assert.ok(await p.isVisible('#fps'))
  await p.screenshot({ path: 'test-results/fps.jpg' })
  await p.click('#settings')
  for (const api of ['webgl', 'webgpu']) {
    if (api === (await p.inputValue('#renderer'))) continue
    await Promise.all([p.waitForEvent('domcontentloaded'), p.selectOption('#renderer', api)])
    await ready()
    assert.equal(await p.textContent('#backend'), api === 'webgl' ? 'WebGL 2' : backend)
    assert.equal(await p.textContent('h1'), 'Socorro Island')
    assert.ok(await p.isVisible('#fps'))
    assert.equal(await p.inputValue('#pace'), '15')
  }
  await p.uncheck('#showFps')
  assert.equal(await p.isVisible('#fps'), false)
  assert.deepEqual(errors, [])
  console.log('Renderer switching and FPS passed', backend)
} finally {
  await b.close()
}
