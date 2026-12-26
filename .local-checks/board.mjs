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
    await page.goto('https://life.test/')
    if (width === 375) await button('Überspringen').click()
    else {
      for (let i = 0; i < 3; i++) await button('Weiter').click()
      await button('Salbeigrün').click()
      await button('Dunkel').click()
      await button('Weiter').click()
      await button('Zum Dashboard').click()
    }
    await button('Dashboard bearbeiten').click()
    await button('+ Angeheftete Notizen').click()
    await button('Angeheftete Notizen einstellen').click()
    await button('Angeheftete Notizen nach oben').click()
    await button('Angeheftete Notizen anheften').click()
    await page.getByLabel('Angeheftete Notizen Größe').selectOption('Groß')
    await button('Fertig').click()
    await button('Jahresfortschritt einstellen').click()
    await button('Jahresfortschritt entfernen').click()
    await layout()
    await button('Speichern').click()
    await page.reload()
    const pins = page.locator('[data-widget=pins]')
    await pins.waitFor()
    assert.equal(await pins.getAttribute('data-size'), 'Groß')
    assert.equal(
      await page.locator('[data-widget]').first().getAttribute('data-widget'),
      'pins',
    )
    assert.equal(await page.locator('[data-widget=year]').count(), 0)
    if (width === 1280)
      assert.equal(await page.locator('html').getAttribute('data-mode'), 'dark')
    for (const state of [false, true]) {
      await go('settings')
      await page.locator('.preferences summary').first().click()
      await page
        .locator('.preferences')
        .getByLabel('Notizen', { exact: true })
        .setChecked(state)
      await go('dashboard')
      await button('Dashboard bearbeiten').waitFor()
      assert.equal(await pins.count(), Number(state))
    }
    assert.equal(await pins.getAttribute('data-size'), 'Groß')
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'board passed')
    await page.close()
  }
} finally {
  await browser.close()
}
