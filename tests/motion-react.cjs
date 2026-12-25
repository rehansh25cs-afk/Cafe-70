const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

async function checkSwipe(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'no-preference',
  })
  page.setDefaultTimeout(5000)
  const session = await page.context().newCDPSession(page)
  const touch = (type, y) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 135, y }] : [] })
  async function drag(from, to) {
    await touch('touchStart', from)
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', from + ((to - from) * i) / 6)
    }
  }
  await page.goto(base + '/menu')
  const sheet = page.locator('dialog.dish')
  await page.locator('.feature .read').tap()
  await sheet.waitFor()
  await page.waitForTimeout(400)
  const top = (await sheet.boundingBox()).y
  await drag(top + 30, top + 58)
  assert.ok((await sheet.boundingBox()).y > top + 15)
  await touch('touchEnd')
  await page.waitForTimeout(320)
  assert.equal((await sheet.boundingBox()).y, top)
  await drag(490, 200)
  await touch('touchEnd')
  await page.waitForFunction(() => document.querySelector('dialog').scrollTop > 0)
  await drag(top + 30, top + 170)
  await touch('touchEnd')
  await sheet.waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => scrollY), 0)
  await page.close()
  console.log('Short pull, native scrolling and swipe dismissal passed')
}

async function run() {
  const browser = await chromium.launch({
    executablePath:
      process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ignoreDefaultArgs: ['--hide-scrollbars'],
  })
  try {
    const base = process.env.BASE || 'http://127.0.0.1:5173'
    await checkSwipe(browser, base)
    const page = await browser.newPage({ reducedMotion: 'no-preference' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(5000)
    const el = (s) => page.locator(s).first()
    const click = (s) => el(s).click()
    const delay = (ms) => page.waitForTimeout(ms)
    const go = (path) => page.goto(base + path)
    await page.addInitScript(() => {
      window.entrances = []
      document.addEventListener('animationstart', (event) => {
        if (event.animationName === 'hero-in') window.entrances.push(event.target.tagName)
      })
    })
    const shot = async (name) => {
      if (process.env.SHOTS) await page.screenshot({ path: 'tests/' + name + '.png' })
    }
    const remaining = () =>
      el('.slide-time span').evaluate(
        (s) => s.getBoundingClientRect().width / s.parentElement.getBoundingClientRect().width,
      )
    const position = () =>
      page.evaluate(() => [
        document.documentElement.clientWidth,
        scrollY,
        document.querySelector('.brand-row, .gallery').getBoundingClientRect().left,
      ])
    const scrollOutside = async () => {
      await page.mouse.move(5, 5)
      await page.mouse.wheel(0, 342)
      await delay(220)
    }
    await page.setViewportSize({ width: 1366, height: 840 })
    await go('/')
    await el('.slide-title').waitFor()
    await delay(700)
    await shot('hero-motion')
    const before = await remaining()
    await click('.plates img')
    await delay(250)
    assert.equal(new URL(page.url()).pathname, '/')
    assert.ok((await remaining()) < before)
    await click('[aria-label="Pause slideshow"]')
    const paused = await remaining()
    await delay(250)
    assert.equal(await remaining(), paused)
    await click('[aria-label="Next photo"]')
    assert.equal(await el('.slide-title').textContent(), 'Sandwiches')
    assert.ok((await remaining()) > 0.99)
    await click('[aria-label="Play slideshow"]')
    await delay(240)
    assert.ok((await remaining()) < 0.99)
    await click('.slide-title')
    await el('[data-category="Sandwiches"]').waitFor()
    assert.equal(new URL(page.url()).searchParams.get('category'), 'Sandwiches')
    await click('.menu-home')
    await el('.hero').waitFor()
    await delay(450)
    assert.deepEqual(await page.evaluate(() => window.entrances), ['H1', 'IMG'])
    await click('.gallery button')
    await delay(350)
    const gallery = await position()
    const frozen = await remaining()
    await scrollOutside()
    assert.deepEqual(await position(), gallery)
    assert.equal(await remaining(), frozen)
    await page.keyboard.press('Escape')
    await delay(230)
    assert.ok((await remaining()) < frozen)
    console.log('Hero, title links, countdown, gallery pause and scroll lock passed')

    await go('/menu')
    await el('.feature').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await el('.feature .read').hover()
    await delay(300)
    const scale = await el('.dish-photo img').evaluate(
      (img) => new DOMMatrix(getComputedStyle(img).transform).a,
    )
    assert.ok(scale > 1 && scale < 1.06)
    await page.mouse.down()
    await delay(180)
    assert.ok(await el('.feature').evaluate((card) => Number(getComputedStyle(card).scale) < 1))
    await page.mouse.up()
    await el('dialog.dish').waitFor()
    assert.ok(await el('dialog').evaluate((sheet) => sheet.style.clipPath.startsWith('inset(')))
    await page.keyboard.press('Escape')
    await el('dialog').waitFor({ state: 'detached' })
    for (const category of ['Burgers', 'Pizza']) {
      await page.getByRole('button', { name: category, exact: true }).click()
      await page.waitForFunction(
        (name) => document.querySelector('[aria-current]')?.textContent === name,
        category,
      )
      await delay(280)
      const tab = await el('[aria-current]').boundingBox()
      const line = await el('.category-indicator').boundingBox()
      assert.ok(Math.abs(tab.x - line.x) < 1 && Math.abs(tab.width - line.width) < 1)
    }
    await page.evaluate(() => scrollTo(0, 0))
    await click('.veg-toggle')
    const moving = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.catalogue article')].some((card) => card.getAnimations().length),
      )
    assert.ok(await moving())
    await el('.search input').fill('pa')
    assert.ok(await moving())
    await el('.search input').fill('corn')
    await delay(300)
    assert.equal(await moving(), false)
    await el('[aria-label="View Cheesy Corn Bites"]').waitFor()
    console.log('Card feedback, detail origin, category tracking and result movement passed')

    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      await go('/menu?table=' + (width % 1000))
      await el('.feature').waitFor()
      await page.evaluate(() => document.fonts.ready)
      await delay(400)
      await shot('menu-motion-' + width)
      assert.ok(await el('.brand').evaluate((b) => b.offsetHeight <= 44), 'brand wraps')
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      )
      await page.evaluate(() => scrollTo(0, 180))
      await delay(100)
      const initial = await position()
      await click('[aria-label="View White Sauce Pasta"]')
      await el('dialog.dish').waitFor()
      await delay(90)
      assert.notEqual(await el('dialog').evaluate((d) => getComputedStyle(d).transform), 'none')
      await delay(520)
      await shot('dish-motion-' + width)
      await scrollOutside()
      assert.deepEqual(await position(), initial)
      await page.mouse.move(width / 2, 460)
      await page.mouse.wheel(0, 600)
      await delay(250)
      assert.ok(await el('dialog').evaluate((d) => d.scrollTop > 0 || d.scrollHeight === d.clientHeight))
      assert.deepEqual(await position(), initial)
      await click('summary')
      const height = () => el('details > div').evaluate((d) => d.getBoundingClientRect().height)
      await delay(100)
      const middle = await height()
      await delay(340)
      const full = await height()
      assert.ok(middle > 0 && middle < full, 'expanding ' + middle + '/' + full)
      await page.keyboard.press('Enter')
      await delay(140)
      const closing = await height()
      assert.ok(closing > 0 && closing < full, 'collapsing ' + closing + '/' + full)
      await delay(300)
      assert.equal(await page.locator('details[open]').count(), 0)
      await page.keyboard.press('Enter')
      await delay(110)
      await page.keyboard.press('Enter')
      await delay(410)
      assert.equal(await page.locator('details[open]').count(), 0)
      await click('dialog .primary')
      await el('.order-item.added').waitFor()
      await delay(500)
      await shot('list-motion-' + width)
      await page.keyboard.press('PageDown')
      await delay(300)
      assert.deepEqual(await position(), initial)
      await page.mouse.move(width / 2, 460)
      await page.mouse.wheel(0, 600)
      await delay(250)
      assert.deepEqual(await position(), initial)
      await click('.list .primary')
      await el('dialog.waiter').waitFor()
      await delay(420)
      await page.keyboard.press('Escape')
      await el('dialog.list').waitFor()
      await delay(430)
      assert.equal(await el('dialog').evaluate((d) => getComputedStyle(d).opacity), '1')
      await page.keyboard.press('Escape')
      await el('dialog').waitFor({ state: 'detached' })
      assert.deepEqual(await position(), initial)
      await click('.row-tools .quick')
      assert.ok(await el('.dock span').evaluate((e) => e.getAnimations().length > 0))
      assert.ok((await el('.dock').innerText()).includes('2 items'))
      await click('.menu-home')
      await el('.hero').waitFor()
      await delay(700)
      await shot('hero-motion-' + width)
      assert.ok(await el('.slide-time').isVisible())
      console.log(width, 'sheet, disclosure, list, scroll and home passed')
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await go('/')
    await el('[aria-label="Play slideshow"]').waitFor()
    assert.deepEqual(await page.evaluate(() => window.entrances), [])
    await click('.slide-title')
    await el('dialog.dish').waitFor()
    await click('summary')
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    await click('summary')
    assert.equal(await page.locator('details[open]').count(), 0)
    assert.deepEqual(errors, [])
    console.log('Reduced motion passed')
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
