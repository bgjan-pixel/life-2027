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
    await go('calendar')
    await button('Tag').click()
    await button('Termin erstellen').click()
    const modal = page.locator('.modal')
    await modal.getByLabel('Titel').fill('Training Test')
    await modal.getByLabel('Wiederholung').selectOption('weekly')
    await modal.getByLabel('Geplantes Training').check()
    await button('Speichern').click()
    await page
      .locator('.agenda-row')
      .filter({ hasText: 'Training Test' })
      .waitFor()
    await button('Woche').click()
    await page.locator('summary').filter({hasText:'Wochenplanung'}).click()
    await page.getByLabel('Neues Wochenziel').fill('Ziel')
    await button('Ziel hinzufügen').click()
    await page.getByLabel('Ziel erreicht').check()
    await page.getByText('Wochenrückblick').click()
    await page.getByLabel('Was lief gut?').fill('Test')
    await button('Weiter').click()
    assert.equal(await page.getByLabel('Wochenziel 1').count(), 0)
    await page
      .locator('.agenda-row')
      .filter({ hasText: 'Training Test' })
      .waitFor()
    await button('Zurück').click()
    await page.reload()
    await button('Woche').click()
    await page.getByText('Wochenrückblick').click()
    assert.ok(await page.getByLabel('Ziel erreicht').isChecked())
    assert.equal(await page.getByLabel('Was lief gut?').inputValue(), 'Test')
    await button('Monat').click()
    await layout()
    await button('Agenda').click()
    await page.keyboard.press('Control+k')
    await page.getByLabel('Globale Suche').fill('training test')
    await page.keyboard.press('Enter')
    await modal.getByLabel('Titel').fill('Geändert')
    await button('Speichern').click()
    await page
      .locator('.agenda-row')
      .filter({ hasText: 'Geändert' })
      .first()
      .waitFor()
    await go('settings')
    await page.locator('.preferences summary').first().click()
    await page
      .locator('.preferences')
      .getByLabel('Sport', { exact: true })
      .uncheck()
    await page.keyboard.press('Control+k')
    await page.getByLabel('Globale Suche').fill('Geändert')
    await page.getByText(/Keine passenden Einträge/).waitFor()
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'planner passed')
    await page.close()
  }
} finally {
  await browser.close()
}
