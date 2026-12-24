const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', (e) => {
      console.log(e.message)
      errors.push(e.message)
    })
    page.on('console', (msg) => {
      if (['error', 'warning'].includes(msg.type())) {
        console.log(msg.text().slice(0, 280))
        if (msg.type() === 'error') errors.push(msg.text())
      }
    })
    const el = (s) => page.locator(s),
      go = (s) => page.goto((process.env.BASE || 'http://127.0.0.1:5173') + s),
      click = (s) => el(s).first().click()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first().click()
    const wait = (s) => el(s).first().waitFor()
    const has = (t) => page.getByText(t, { exact: false }).first().waitFor()
    const size = async (w) => page.setViewportSize({ width: w, height: w > 700 ? 900 : 844 })
    const check = async () =>
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Overflow on ' + page.url(),
      )

    await page.addInitScript(() => {
      window.metrics = { cls: 0, lcp: 0, longestEvent: 0 }
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) metrics.cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((l) => {
        metrics.lcp = l.getEntries().at(-1).startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          if (e.interactionId) metrics.longestEvent = Math.max(metrics.longestEvent, e.duration)
      }).observe({ type: 'event', durationThreshold: 16 })
    })
    const fill = (q) => el('.search input').fill(q)
    const dialogHas = async (t) =>
      assert.ok((await el('dialog').innerText()).includes(t), t + ' missing')
    const open = async (n) => {
      await go('/menu?table=' + n)
      await wait('.feature')
      await page.evaluate(() => document.fonts.ready)
    }
    const close = async () => {
      await btn('Close')
      await el('dialog').waitFor({ state: 'detached' })
    }
    for (const w of [320, 360, 390, 430, 768, 1366]) {
      await size(w)
      await open(w === 1366 ? 88 : w)
      await check()
      assert.ok(
        await page.evaluate(() =>
          [...document.querySelectorAll('.category-nav div button')].every(
            (e) => e.scrollWidth <= e.clientWidth + 2,
          ),
        ),
      )
      await btn('View White Sauce Pasta')
      await wait('.sheet.dish')
      await check()
      assert.ok(await el('dialog').evaluate((d) => d.clientWidth >= d.scrollWidth - 1))
      await close()
      await btn('All categories')
      await click('dialog button.choice:nth-of-type(3)')
      await page.waitForTimeout(210)
      await check()
      assert.equal(await el('[aria-current=true]').textContent(), 'Fries')
      console.log(w, await el('[aria-current=true]').textContent(), await page.evaluate(() => metrics))
    }
    await size(390)
    await open(11)
    await fill('white pasta')
    await btn('View White Sauce Pasta')
    await click('.sheet .primary')
    await wait('.sheet.list')
    await btn('Add Garlic Bread recommendation')
    await dialogHas('Subtotal · ₹200')
    await page.reload()
    await wait('.sheet.list')
    await dialogHas('Subtotal · ₹200')
    await btn('Remove Garlic Bread')
    await click('dialog .undo button')
    await dialogHas('₹200')
    await btn('Clear list')
    await dialogHas('empty')
    await open(12)
    await btn('Veg only')
    await fill('chicken')
    await has('No matching dishes')
    await btn('Clear filters')
    await has('Chicken Mayo Sandwich')
    await btn('Filters')
    await el('dialog input[type=number]').fill('100')
    await btn('Apply filters')
    await has('No matching dishes')
    await open(13)
    await btn('Help me choose')
    await wait('dialog')
    await el('dialog select').first().selectOption('Veg')
    await dialogHas('₹40 remaining')
    await btn('Add both · ₹260')
    await wait('dialog.list')
    await dialogHas('Subtotal · ₹260')
    await btn('Show waiter')
    await btn('I’ve ordered with the waiter')
    await wait('dialog.wait')
    assert.equal(await el('dialog input').count(), 0)
    await dialogHas('₹40')
    await btn('Edit budget')
    await wait('dialog.help')
    await el('dialog input').fill('400')
    await btn('Save preferences')
    await page.goBack()
    await wait('dialog.wait')
    await click('input[value=coffee]')
    await click('dialog .primary')
    await wait('dialog.list')
    assert.equal(await el('details[open]').count(), 0)
    await btn('Show waiter')
    await wait('dialog.waiter')
    await dialogHas('1 × Cold Coffee')
    assert.ok(!(await el('dialog').innerText()).includes('Pasta'))
    await open(14)
    await fill('corn')
    await btn('View Cheesy Corn Bites')
    await btn('Increase people')
    await dialogHas('2 each with 2 remaining')
    await btn('Increase quantity')
    await dialogHas('5 each with 1 remaining')
    await page.keyboard.press('Escape')
    await el('dialog').waitFor({ state: 'detached' })
    assert.equal(await el('.search input').inputValue(), 'corn')
    await open(15)
    await btn('Save White Sauce Pasta')
    await btn('Save Red Sauce Pasta')
    await btn('Saved dishes 2')
    await el('dialog .check').first().click()
    await el('dialog .check').last().click()
    await btn('Compare (2)')
    await wait('table')
    await click('table .quick')
    await click('dialog .primary')
    await wait('dialog.list')
    await dialogHas('₹130')
    await open(16)
    await btn('Add White Sauce Pasta')
    await click('.dock .primary')
    await btn('Dismiss Garlic Bread')
    await close()
    await btn('View White Sauce Pasta')
    assert.equal(await el('dialog .suggest').count(), 0)
    await open(17)
    await btn('Already ordered?')
    await wait('dialog.wait')
    assert.equal(await el('dialog :checked').count(), 0)
    await click('input[value=coffee]')
    await btn('Add Cold Coffee · ₹70')
    await wait('dialog.list')
    await btn('Remove Cold Coffee')
    await dialogHas('Nothing new')
    await go('/menu?table=45')
    await has('Table 45')
    await click('.brand')
    await click('dialog a')
    await wait('.hero')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await go('/')
    await wait('.hero')
    await page.waitForTimeout(5900)
    assert.equal(await el('.slide-title').textContent(), 'Sandwiches')
    await btn('Previous photo')
    assert.equal(await el('.slide-title').textContent(), 'White Sauce Pasta')
    await btn('Pause slideshow')
    await btn('Next photo')
    await go('/qr')
    await wait('form')
    await el('input[type=url]').fill('https://example.com/index.html')
    await click('form button')
    await has('https://example.com/menu?table=07')
    await go('/missing')
    await has('Off the menu.')
    assert.deepEqual(errors, [])
    console.log('passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
