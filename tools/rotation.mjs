import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 760 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.URL || 'http://localhost:5174/', { waitUntil: 'domcontentloaded', timeout: 90000 })
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 95000 })
  const heading = (direction) =>
    p.waitForFunction(
      (dir) => document.getElementById('heading').textContent.startsWith(dir + ' '),
      direction,
      { timeout: 7500 },
    )
  const hold = async (key, bearings) => {
    await p.keyboard.down(key)
    try {
      for (const dir of bearings) await heading(dir)
    } finally {
      await p.keyboard.up(key)
    }
  }
  await p.keyboard.press('ArrowLeft')
  await p.waitForFunction(() => document.getElementById('heading').textContent !== 'N 000°')
  await hold('ArrowRight', ['E', 'S', 'W', 'N', 'E'])
  await hold('ArrowLeft', ['N', 'W'])
  assert.equal(await p.textContent('h1'), 'Ningaloo Reef')
  await p.keyboard.press('r')
  await heading('N')
  await p.waitForTimeout(600)
  // Past the zenith the compass reverses, then returns after crossing the nadir.
  await hold('ArrowUp', ['S', 'N', 'S'])
  await hold('ArrowDown', ['N'])
  await p.keyboard.press('r')
  await p.waitForTimeout(650)
  await p.keyboard.down('w')
  await p.keyboard.down('ArrowUp')
  await hold('ArrowRight', ['E'])
  await p.keyboard.up('ArrowUp')
  await p.keyboard.up('w')
  assert.ok(parseFloat(await p.textContent('#depth')) < 7.85)
  await p.keyboard.press('PageUp')
  assert.equal(await p.textContent('h1'), 'Andaman Islands')
  await p.click('#groupFollow')
  await p.waitForTimeout(1200)
  await hold('ArrowRight', ['E', 'S'])
  assert.equal(await p.textContent('#follow'), 'Stop following')
  assert.equal(await p.textContent('#latin'), 'Panulirus ornatus')
  await p.click('#info .close')
  await p.keyboard.press('PageDown')
  assert.equal(await p.textContent('h1'), 'Ningaloo Reef')
  assert.deepEqual(errors, [])
  console.log(
    'Keyboard rotation, swimming, orbit and site navigation passed',
    await p.textContent('#backend'),
  )
} finally {
  await browser.close()
}
