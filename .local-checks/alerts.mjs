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
    await go('tasks')
    await button('Schnellaktionen').click()
    await page.locator('.quick').getByText('Aufgabe', { exact: true }).click()
    const modal = page.locator('.modal')
    await modal.getByLabel('Titel').fill('Testfokus')
    await modal.locator('.reminder summary').click()
    const stamp = await page.evaluate(() => {
      const n = new Date()
      return new Date(+n - n.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    })
    await modal.getByLabel('Einmaliger Zeitpunkt').fill(stamp)
    await modal.locator('button[type=submit]').click()
    await button('Benachrichtigungen (1)').click()
    await page.locator('.inbox summary').click()
    await button('5 min').click()
    await button('Anstehend').click()
    await page.locator('.inbox article').getByText('Testfokus').waitFor()
    await button('Schließen').click()
    await page.reload()
    await button('Benachrichtigungen (0)').waitFor()
    await button('Fokus für Testfokus').click()
    await button('Start').click()
    await page.waitForTimeout(1400)
    await button('Anhalten').click()
    await button('Fokus schließen').click()
    await page.reload()
    await button('Fokus öffnen').click()
    await button('Fortsetzen').click()
    await button('Beenden').click()
    await page.getByLabel('Aufgabe erledigen').check()
    await button('Sitzung speichern').click()
    await page.locator('.focus-dialog').waitFor({ state: 'hidden' })
    assert.equal(await button('Testfokus erledigen').count(), 0)
    await go('statistics')
    await page.locator('summary').filter({hasText:'Fokuszeit'}).click()
    await page.getByRole('region',{name:'Fokusstatistik'}).getByText('Mit Aufgabe').waitFor()
    assert.equal(await page.locator('.focus-summary dd').nth(1).innerText(),'1')
    await go('settings')
    await page.locator('.preferences summary').first().click()
    await page
      .locator('.preferences')
      .getByLabel('Schule', { exact: true })
      .uncheck()
    await button('Fokus öffnen').click()
    await button('Deep Focus 50/10').click()
    await button('Start').click()
    await layout()
    await button('Fokus schließen').click()
    await page.reload()
    await button('Fokus öffnen').click()
    await button('Anhalten').waitFor()
    await button('Fokus schließen').click()
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'alerts passed')
    await page.close()
  }
} finally {
  await browser.close()
}
