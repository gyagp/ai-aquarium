import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: [] })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  p.on('response', (r) => {
    if (r.status() >= 400) console.log('network', r.status(), r.url())
  })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(process.env.URL || 'http://localhost:5173')
  await p.waitForFunction(() => document.body.dataset.ready, {}, { timeout: 30000 })
  await p.waitForTimeout(1300)
  const backend = await p.textContent('#backend')
  if (process.env.URL?.includes('webgl')) assert.equal(backend, 'WebGL 2')
  const shot = async (name) =>
    p.screenshot({ path: 'test-results/' + backend + '-' + name + '.jpg', quality: 93 })
  await shot('screen')
  await p.click('#settings')
  console.log(await p.innerText('#stats'))
  await p.click('#settings')
  await p.click('#inspect')
  await p.mouse.click(700, 378)
  assert.equal(await p.textContent('#latin'), 'Rhincodon typus')
  await p.click('#follow')
  await p.waitForTimeout(950)
  assert.equal(await p.textContent('#follow'), 'Stop following')
  await shot('tracking')
  await p.click('#follow')
  assert.equal(await p.locator('#feed,#current').count(), 0)
  await p.click('#steer')
  await p.locator('#pace').fill('0.05')
  await p.keyboard.press('Minus')
  assert.equal(await p.inputValue('#swimSpeed'), '0.05')
  await p.keyboard.press('Equal')
  assert.equal(await p.inputValue('#pace'), '0.1')
  await p.locator('#pace').fill('100')
  await p.keyboard.press('Equal')
  assert.equal(await p.inputValue('#swimSpeed'), '100')
  await p.keyboard.press('Minus')
  assert.equal(await p.inputValue('#pace'), '95')
  await p.click('#faster')
  assert.equal(await p.inputValue('#pace'), '100')
  await p.click('#slower')
  assert.equal(await p.inputValue('#pace'), '95')
  await p.locator('#pace').fill('2.6')
  assert.equal(await p.inputValue('#swimSpeed'), '2.6')
  await p.keyboard.press('Minus')
  assert.equal(await p.inputValue('#pace'), '2.4')
  await p.keyboard.press('Equal')
  assert.equal(await p.inputValue('#pace'), '2.6')
  await shot('controls')
  const d = await p.locator('#dive').boundingBox()
  const depth = async () => parseFloat(await p.textContent('#depth'))
  const beforeDive = await depth()
  await p.mouse.move(d.x + 18, d.y + 18)
  await p.mouse.down()
  await p.waitForTimeout(740)
  await p.mouse.up()
  assert.ok((await depth()) > beforeDive + 0.3)
  await p.keyboard.press('c')
  assert.equal(await p.getAttribute('#cruise', 'aria-pressed'), 'true')
  await p.keyboard.press('c')
  assert.equal(await p.getAttribute('#cruise', 'aria-pressed'), 'false')
  const knob = await p.locator('#stick').boundingBox()
  await p.mouse.move(knob.x + 48, knob.y + 48)
  await p.mouse.down()
  await p.mouse.move(knob.x + 68, knob.y + 18)
  assert.match(await p.locator('#stick i').evaluate((el) => el.style.transform), /translate/)
  await p.waitForFunction(() => document.getElementById('motion').textContent === 'Forward')
  await p.waitForTimeout(330)
  assert.notEqual(await p.textContent('#heading'), 'N 000°')
  await p.mouse.move(knob.x + knob.width / 2, knob.y + knob.height - 4)
  await p.waitForFunction(() => document.getElementById('motion').textContent === 'Reverse')
  assert.equal(await p.textContent('#throttle'), '2.6 m/s')
  await shot('reverse')
  await p.mouse.up()
  await p.waitForFunction(() => document.getElementById('motion').textContent === 'Idle')
  await p.evaluate(() => {
    window.pad = { mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: { 6: { value: 0.5 } } }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.pad] })
  })
  await p.waitForFunction(() => document.getElementById('motion').textContent === 'Reverse')
  assert.equal(await p.textContent('#throttle'), '1.3 m/s')
  await p.evaluate(() => delete navigator.getGamepads)
  await p.keyboard.down('s')
  await p.waitForFunction(() => document.getElementById('throttle').textContent === '2.6 m/s')
  await p.keyboard.up('s')
  // Pitch down to measure reverse and forward motion against the depth gauge.
  await p.keyboard.press('r')
  await p.waitForTimeout(950)
  await p.mouse.move(760, 500)
  await p.mouse.down()
  await p.mouse.move(760, 270, { steps: 5 })
  await p.mouse.up()
  await p.waitForTimeout(320)
  const startDepth = await depth()
  await p.keyboard.down('s')
  await p.waitForTimeout(750)
  await p.keyboard.up('s')
  const reverseDepth = await depth()
  assert.ok(reverseDepth < startDepth - 0.3)
  await p.keyboard.down('w')
  await p.waitForTimeout(900)
  await p.keyboard.up('w')
  assert.ok((await depth()) > reverseDepth + 0.3)
  await p.click('#steer')
  await p.keyboard.press('r')
  await p.click('#swim')
  await p.mouse.move(800, 375)
  await p.mouse.down()
  await p.mouse.move(1024, 460, { steps: 5 })
  await p.mouse.up()
  await p.mouse.wheel(0, -160)
  await p.keyboard.down('w')
  await p.waitForTimeout(450)
  await p.keyboard.up('w')
  await p.keyboard.press('r')
  await p.keyboard.press('Space')
  assert.equal(await p.inputValue('#speed'), '0')
  await p.keyboard.press('Space')
  await p.click('#sound')
  assert.equal(await p.getAttribute('#sound', 'title'), 'Mute sound')
  await p.click('#sound')
  await p.keyboard.press('h')
  assert.equal(await p.locator('body').evaluate((e) => e.classList.contains('bare')), true)
  await p.keyboard.press('h')
  await p.waitForTimeout(1000)
  for (const name of ['ray', 'jelly']) {
    await p.click('#next')
    await p.waitForTimeout(1300)
    await shot(name)
  }
  assert.equal(await p.textContent('h1'), 'Monterey Bay')
  await p.click('#inspect')
  await p.mouse.click(680, 285)
  assert.equal(await p.textContent('#latin'), 'Chrysaora fuscescens')
  await p.click('#log')
  await p.click('[data-species="7"]')
  for (const name of [
    'Moon jelly',
    'Pacific sea nettle',
    'Fried egg jellyfish',
    'Australian spotted jellyfish',
    'Lion’s mane jellyfish',
    'Crystal jelly',
    'Compass jellyfish',
    'Australian box jellyfish',
  ]) {
    assert.equal(await p.textContent('#info h2'), name)
    if (name === 'Pacific sea nettle') {
      await p.waitForTimeout(1850)
      await shot('nettle')
    }
    await p.click('#nextJelly')
  }
  await p.click('#settings')
  await p.selectOption('#language', 'zh-CN')
  assert.equal(await p.textContent('#options h2'), '潜水设置')
  assert.equal(await p.textContent('#highlight'), '海带林与八种水母')
  assert.equal(await p.textContent('#swim'), '潜游')
  await shot('settings-zh')
  await p.click('#settings')
  assert.equal(await p.textContent('#info h2'), '海月水母')
  assert.equal(await p.textContent('#follow'), '结束跟随')
  await p.click('#map')
  assert.equal(
    await p
      .locator('#destinations strong')
      .nth(2)
      .innerText()
      .then((t) => t.split('\n')[0]),
    '蒙特雷湾',
  )
  await p.keyboard.press('Escape')
  await p.click('#settings')
  await p.selectOption('#language', 'en')
  await p.click('#settings')
  await p.click('#follow')
  await p.click('#info .close')
  await p.keyboard.press('m')
  assert.equal(await p.locator('#waters button').count(), 11)
  const features = await p.locator('#destinations .feature').allTextContents()
  assert.equal(new Set(features).size, 11)
  await shot('atlas')
  for (const [i, title] of [
    'Bimini',
    'Kaikōura',
    'Mākena',
    'Ras Mohammed',
    'Sipadan',
    'La Digue',
    'Suruga Bay',
    'Andaman Islands',
    'Ningaloo Reef',
  ].entries()) {
    if (i) await p.click('#map')
    await p.click('[data-area="' + ((i + 3) % 11) + '"]')
    await p.waitForTimeout(1220)
    assert.equal(await p.textContent('h1'), title)
    assert.equal(await p.textContent('#highlight'), features[(i + 3) % 11])
    assert.match(await p.textContent('#depth'), /^\d+\.\d m$/)
    await shot('area' + ((i + 3) % 11))
    if (i >= 5 && i <= 7) {
      assert.equal(await p.textContent('#groupFollow'), 'Look closer')
      await p.click('#groupFollow')
      const collection = new Set()
      for (let k = 0; k < 4; k++) {
        collection.add(await p.textContent('#latin'))
        await p.click('#nextSpecies')
      }
      assert.equal(collection.size, 4)
      if (i === 7) {
        await p.click('#log')
        await p.click('[data-species="84"]')
        for (const common of [
          'Blue sea star',
          'Chocolate chip sea star',
          'Pineapple sea cucumber',
          'Leopard sea cucumber',
        ]) {
          assert.equal(await p.textContent('#info h2'), common)
          assert.equal(await p.textContent('h1'), title)
          await p.click('#nextSpecies')
        }
      }
      await p.click('#info .close')
    }
  }
  const canvasSize = () => p.locator('#viewport canvas').evaluate((c) => [c.width, c.height])
  const before = await canvasSize()
  await p.click('#photo')
  await p.waitForFunction(
    () =>
      document.querySelector('#shot img').naturalWidth === 3840 &&
      document.querySelector('#shot img').naturalHeight === 2400,
  )
  const png = Buffer.from((await p.getAttribute('#shot a', 'href')).split(',')[1], 'base64')
  assert.ok(png.length > 1000000)
  writeFileSync('test-results/' + backend + '-4k.png', png)
  assert.deepEqual(await canvasSize(), before)
  await p.keyboard.press('Escape')
  await p.keyboard.press('f')
  assert.equal(await p.getAttribute('#lamp', 'aria-pressed'), 'true')
  await p.keyboard.press('j')
  assert.equal(await p.locator('#list button').count(), 88)
  assert.equal(await p.locator('#families button').count(), 4)
  await shot('families')
  const observed = new Set()
  for (const [name, n] of [
    ['Clownfish', 6],
    ['Butterflyfish', 6],
    ['Angelfish', 5],
    ['Surgeonfish', 8],
  ]) {
    await p.click('[data-family="' + name + '"]')
    assert.match(await p.textContent('#groupName'), new RegExp(name))
    await p.waitForTimeout(1100)
    await shot(name)
    await p.click('#groupFollow')
    const first = await p.textContent('#latin')
    if (name === 'Clownfish') {
      await p.waitForTimeout(2300)
      await shot('clownfish-detail')
    }
    for (let i = 0; i < n; i++) {
      observed.add(await p.textContent('#latin'))
      assert.equal(await p.textContent('#follow'), 'Stop following')
      await p.click('#nextSpecies')
    }
    assert.equal(await p.textContent('#latin'), first)
    await p.click('#info .close')
    await p.click('#leaveGroup')
    await p.click('#log')
  }
  assert.equal(observed.size, 25)
  await p.click('[data-species="71"]')
  assert.equal(await p.textContent('#latin'), 'Acanthurus olivaceus')
  await p.click('#log')
  assert.equal(await p.locator('#sites button').count(), 15)
  await p.click('#sites button:nth-child(2)')
  await p.waitForTimeout(1520)
  assert.ok(parseFloat(await p.textContent('#depth')) > 9)
  await shot('sand')
  await p.click('#log')
  await p.click('[data-species="17"]')
  await p.waitForTimeout(1800)
  assert.equal(await p.textContent('#latin'), 'Goniastrea favulus')
  await shot('coral')
  await p.click('#log')
  assert.ok(await p.locator('[data-species="17"]').evaluate((e) => e.classList.contains('seen')))
  await p.click('[data-species="38"]')
  await p.waitForTimeout(1700)
  await shot('turtle')
  await p.click('#log')
  await p.click('#sites button:first-child')
  await p.keyboard.press('f')
  await p.click('#settings')
  await p.locator('#swimSpeed').fill('100')
  assert.equal(await p.inputValue('#pace'), '100')
  await p.click('#settings')
  await p.keyboard.down('e')
  await p.waitForFunction(() => document.getElementById('depth').textContent === '0.0 m')
  await p.keyboard.up('e')
  await p.waitForTimeout(520)
  await shot('surface')
  await p.keyboard.down('q')
  await p.waitForTimeout(420)
  await p.keyboard.up('q')
  assert.ok((await depth()) > 6)
  await p.click('#settings')
  await p.check('#mask')
  assert.equal(await p.isVisible('#visor'), true)
  await p.click('#defaults')
  assert.equal(await p.inputValue('#pace'), '1.6')
  await p.click('#settings')
  await p.click('#vr')
  await p.waitForSelector('#xrHelp')
  assert.ok(await p.isVisible('#xrHelp'))
  await p.keyboard.press('Escape')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(1200)
  await shot('mobile')
  await p.click('#map')
  await shot('mobile-map')
  await p.click('[data-area="4"]')
  assert.equal(await p.textContent('h1'), 'Kaikōura')
  await p.click('#log')
  await p.click('[data-species="40"]')
  await p.waitForTimeout(1300)
  assert.equal(await p.textContent('#latin'), 'Sphyrna mokarran')
  assert.equal(await p.textContent('h1'), 'Bimini')
  assert.equal(await p.textContent('#follow'), 'Stop following')
  await p.click('#settings')
  await p.selectOption('#language', 'zh-CN')
  await p.reload()
  await p.waitForFunction(() => document.body.dataset.ready)
  assert.equal(await p.getAttribute('html', 'lang'), 'zh-CN')
  assert.equal(await p.textContent('h1'), '宁格鲁礁')
  await p.click('#steer')
  await p.waitForTimeout(2400)
  await shot('controls-mobile')
  await p.click('#help')
  assert.match(await p.textContent('#guide'), /方向摇杆/)
  assert.doesNotMatch(await p.textContent('#guide'), /The right trigger|Swim\.|投喂/)
  await p.keyboard.press('Escape')
  await p.click('#log')
  await p.click('[data-family="Clownfish"]')
  await p.waitForTimeout(1750)
  assert.equal(await p.isVisible('#piloting'), false)
  await shot('mobile-group')
  await p.click('#groupFollow')
  assert.equal(await p.textContent('#info h2'), '公子小丑鱼')
  await p.click('#nextSpecies')
  assert.equal(await p.textContent('#info h2'), '克氏双锯鱼')
  assert.deepEqual(errors, [])
  console.log('Interaction tests passed')
  console.log(await p.innerText('#stats'))
} finally {
  await b.close()
}
