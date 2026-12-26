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
    let allow = true,
      confirmations = 0
    page.on('dialog', async (dialog) => {
      confirmations++
      if (allow) await dialog.accept()
      else await dialog.dismiss()
    })
    await go('tasks')
    await button('Schnellaktionen').click()
    await page.locator('.quick').getByText('Aufgabe', { exact: true }).click()
    await page.locator('.modal').getByLabel('Titel').fill('Rücknahme')
    await page.locator('.modal button[type=submit]').click()
    await button('Rücknahme erledigen').click()
    await button('Rückgängig').click()
    await button('Rücknahme erledigen').waitFor()
    const remove = page.locator('.task-card').getByTitle('Löschen')
    await page.locator('.task-card [popovertarget]').click()
    await remove.click()
    await button('Rückgängig').click()
    await page.locator('.task-card [popovertarget]').click()
    await remove.click()
    await go('calendar')
    await button('Tag').click()
    await button('Termin erstellen').click()
    await page.locator('.modal').getByLabel('Titel').fill('Kalendertest')
    await button('Speichern').click()
    await page
      .locator('.agenda-row')
      .filter({ hasText: 'Kalendertest' })
      .first()
      .click()
    await button('Termin löschen').click()
    await button('Rückgängig').click()
    await page
      .locator('.agenda-row')
      .filter({ hasText: 'Kalendertest' })
      .first()
      .click()
    await button('Termin löschen').click()
    await go('settings')
    const trash = page.locator('.trash')
    await trash.locator('summary').click()
    assert.equal(await trash.locator('article').count(), 2)
    await trash.getByPlaceholder('Papierkorb durchsuchen').fill('kalender')
    assert.equal(await trash.locator('article').count(), 1)
    await trash.getByPlaceholder('Papierkorb durchsuchen').clear()
    for (const box of await trash.getByRole('checkbox').all()) await box.check()
    await button('Auswahl wiederherstellen (2)').click()
    assert.equal(await trash.locator('article').count(), 0)
    await go('tasks')
    await page.locator('.task-card [popovertarget]').click()
    await remove.click()
    await go('calendar')
    await button('Tag').click()
    await page
      .locator('.agenda-row')
      .filter({ hasText: 'Kalendertest' })
      .first()
      .click()
    await button('Termin löschen').click()
    await go('settings')
    await trash.locator('summary').click()
    allow = false
    const count = confirmations
    await button('Endgültig löschen').click()
    assert.equal(confirmations, count + 1)
    assert.equal(await trash.locator('article').count(), 2)
    allow = true
    await button('Endgültig löschen').click()
    assert.equal(await trash.locator('article').count(), 1)
    await button('Papierkorb vollständig leeren').click()
    assert.equal(confirmations, count + 3)
    await page.reload()
    await trash.locator('summary').click()
    assert.equal(await trash.locator('article').count(), 0)
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'recovery passed')
    await page.close()
  }
} finally {
  await browser.close()
}
