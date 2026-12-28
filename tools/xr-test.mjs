import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => {
    if (!errors.length) console.log(e.stack)
    errors.push(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    if (errors.length < 4) console.log(m.text().slice(0, 500))
  })
  await p.addInitScript({
    content:
      readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
      '\nwindow.quest=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});quest.installRuntime({forceInstall:true,polyfillLayers:false});',
  })
  await p.goto(process.env.URL || 'http://localhost:5173')
  await p.waitForFunction(() => document.body.dataset.ready)
  await p.click('#vr')
  await p.waitForTimeout(2400)
  assert.equal(await p.isVisible('#xrHelp'), false)
  const session = await p.evaluate(() => [
    quest.activeSession?.visibilityState,
    quest.appCanvas?.width,
    quest.appCanvas?.height,
  ])
  console.log('Emulated Quest 3', session)
  await p.screenshot({ path: 'test-results/xr.jpg' })
  assert.equal(session[0], 'visible')
  await p.evaluate(() => quest.controllers.right.updateAxes('thumbstick', 1, 0))
  await p.waitForTimeout(560)
  assert.equal(await p.inputValue('#pace'), '1.8')
  await p.screenshot({ path: 'test-results/xr-speed.jpg' })
  await p.evaluate(() => quest.controllers.right.updateAxes('thumbstick', 0, 0))
  for (const value of [1, 0]) {
    await p.evaluate((v) => quest.controllers.left.updateButtonValue('trigger', v), value)
    await p.waitForTimeout(370)
  }
  assert.equal(await p.getAttribute('#lamp', 'aria-pressed'), 'true')
  for (const key of ['trigger', 'squeeze']) {
    for (const value of [1, 0]) {
      await p.evaluate(([key, value]) => quest.controllers.right.updateButtonValue(key, value), [key, value])
      await p.waitForTimeout(340)
    }
  }
  assert.equal(await p.textContent('h1'), 'Socorro Island')
  for (const value of [1, 0]) {
    await p.evaluate((v) => quest.controllers.left.updateButtonValue('squeeze', v), value)
    await p.waitForTimeout(400)
  }
  await p.evaluate(() => {
    quest.controllers.right.position.x -= 0.77
    quest.controllers.right.position.y += 0.35
  })
  await p.waitForTimeout(500)
  await p.screenshot({ path: 'test-results/xr-map.jpg' })
  for (const value of [1, 0]) {
    await p.evaluate((v) => quest.controllers.right.updateButtonValue('trigger', v), value)
    await p.waitForTimeout(450)
  }
  assert.equal(await p.textContent('h1'), 'Bimini')
  await p.evaluate(() => quest.activeSession.end())
  await p.waitForTimeout(550)
  await p.click('#next')
  await p.waitForTimeout(980)
  await p.screenshot({ path: 'test-results/restored.jpg' })
  assert.equal(await p.textContent('h1'), 'Kaikōura')
  assert.deepEqual(errors, [])
  console.log('WebXR session and controller tests passed')
} finally {
  await b.close()
}
