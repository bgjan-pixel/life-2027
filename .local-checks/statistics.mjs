import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 812 },
      timezoneId: 'Europe/Berlin',
    })
    const errors = []
    page.on('pageerror', () => errors.push('page error'))
    page.setDefaultTimeout(4000)
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url())
      if (
        u.hostname === 'life.test' &&
        (/^\/assets\/[\w.-]+$/.test(u.pathname) || u.pathname === '/')
      )
        return r.fulfill({
          path: 'dist' + (u.pathname === '/' ? '/index.html' : u.pathname),
        })
      return r.abort()
    })
    const go = async (id) =>
      page.goto('https://life.test/?test=' + id + '#/' + id)
    const button = (name) =>
      page.getByRole('button', { name, exact: true }).first()

    const layout = async () =>
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      )
    const cards = page.locator('.statistics-kpi')
    const details = page.locator('.statistics-page details.insight')
    for (const id of ['reading', 'school', 'tasks', 'habits', 'sport']) {
      await go(id)
      const open = page
        .locator('.page-header')
        .getByRole('button', { name: 'Statistiken', exact: true })
      await open.click()
      await page.waitForURL((url) => url.hash === '#/statistics/' + id)
      for (let i = 0; i < 2; i++) {
        if (i) await page.reload()
        await details.first().waitFor()
        assert.equal(await details.count(), 1)
        assert.equal(await details.first().evaluate((d) => d.open), true)
        assert.deepEqual(
          [
            ...new Set(
              await cards.evaluateAll((els) => els.map((e) => e.dataset.area)),
            ),
          ],
          [id],
        )
        await layout()
      }
      await page.goBack()
      await open.waitFor()
    }
    if (width === 1280) {
      await page.locator('.sidebar').getByRole('button',{name:'Life Analytics',exact:true}).click()
    } else await go('statistics')
    await button('Weitere Bereichskennzahlen').click()
    await cards.first().waitFor()
    assert.equal(await cards.count(), 6)
    assert.equal(await details.count(), 6)
    const range = page.locator('.statistics-navigation strong')
    for (const label of ['Heute', 'Woche', 'Monat', 'Quartal', 'Jahr']) {
      await button(label).click()
      const text = await range.innerText()
      await button('Vorheriger Zeitraum').click()
      assert.notEqual(await range.innerText(), text)
      await button('Nächster Zeitraum').click()
      assert.equal(await range.innerText(), text)
    }
    await button('Eigener Zeitraum').click()
    await page.getByLabel('Von', { exact: true }).fill('2025-01-01')
    assert.match(await range.innerText(), /2025/)
    await button('Gesamter Zeitraum').click()
    assert.equal(
      await button('Gesamter Zeitraum').getAttribute('aria-pressed'),
      'true',
    )
    for (const w of [320, 375, 390, 430, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width: w, height: 820 })
      assert.equal(
        await cards.evaluateAll((els) =>
          els.every((e) => e.clientWidth >= e.scrollWidth),
        ),
        true,
      )
      assert.equal(
        await page
          .locator('.statistics-kpi-grid')
          .evaluate(
            (e) => getComputedStyle(e).gridTemplateColumns.split(' ').length,
          ),
        w < 511 ? 1 : w < 1101 ? 2 : 3,
      )
    }
    await page.setViewportSize({ width, height: 812 })
    await go('settings')
    const prefs = page.locator('.preferences')
    if (width === 375) {
      for (const mode of ['Hell', 'Dunkel']) {
        for (const theme of [
          'Salbeigrün',
          'Pastellblau',
          'Rosé',
          'Sand und Beige',
          'Neutrales Grau',
          'Pastell-Lila',
        ]) {
          await prefs.getByText('Design', { exact: true }).click()
          await button(mode).click()
          await button(theme).click()
          await go('statistics')
          await button('Weitere Bereichskennzahlen').click()
          await cards.first().waitFor()
          assert.deepEqual(
            await page.evaluate(() => [
              document.documentElement.dataset.theme,
              document.documentElement.dataset.mode,
            ]),
            [theme, mode === 'Hell' ? 'light' : 'dark'],
          )
          await layout()
          assert.equal(
            await cards.evaluateAll((els) =>
              els.every((e) => e.scrollWidth <= e.clientWidth),
            ),
            true,
          )
          await go('settings')
        }
      }
    }
    await prefs.locator('summary').first().click()
    await prefs.getByLabel('Life Analytics', { exact: true }).uncheck()
    await prefs.getByLabel('Sport', { exact: true }).uncheck()
    await go('statistics/sport')
    await page.locator('.board').waitFor()
    await go('statistics')
    await page.locator('.board').waitFor()
    await go('tasks')
    await button('Statistiken').click()
    await details.first().waitFor()
    assert.equal(await details.count(), 1)
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'statistics passed')
    await page.close()
  }
} finally {
  await browser.close()
}
