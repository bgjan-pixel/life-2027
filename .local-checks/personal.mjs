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
    const modal = page.locator('.modal')
    const layout = async () =>
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      )
    await go('dashboard')
    const plus = button('Schnellaktionen')
    await plus.click()
    assert.deepEqual(
      await page.locator('.quick button:not(.quick-toggle)').allTextContents(),
      ['Aufgabe', 'Training', 'Notiz'],
    )
    await page.keyboard.press('Escape')
    assert.equal(await plus.getAttribute('aria-expanded'), 'false')
    for (const action of ['Aufgabe', 'Training']) {
      await plus.click()
      await page.locator('.quick').getByText(action).click()
      await modal.waitFor()
      assert.ok(page.url().endsWith('#/dashboard'))
      await page.keyboard.press('Escape')
    }
    await plus.click()
    await page.locator('.quick').getByText('Notiz').click()
    await page.getByLabel('Notiztext').fill('Gedanke')
    await button('+ Listenpunkt').click()
    await page.getByLabel('Punkt 1').fill('Plan')
    await page.getByLabel('Erledigt', { exact: true }).check()
    await page.getByLabel('Kategorie', { exact: true }).fill('Privat')
    await page.getByText('Lokal gespeichert').waitFor()
    await layout()
    await go('notes')
    await page.locator('del').getByText('Plan', { exact: false }).waitFor()
    await button('Anheften').click()
    await button('Favorit').click()
    await button('Favoriten').click()
    await button('Archivieren').click()
    await button('Archiv').click()
    await button('Zurückholen').click()
    await page
      .locator('.note-tools')
      .getByText('Notizen', { exact: true })
      .click()
    await button('Löschen').click()
    await button('Papierkorb').click()
    await button('Wiederherstellen').click()
    await layout()
    await go('settings')
    await page.locator('.preferences summary').first().click()
    await button('Notizen favorisieren').click()
    await page
      .locator('.preferences')
      .getByLabel('Sport', { exact: true })
      .uncheck()
    if(width<1100)await button('Zurück zur Übersicht').click()
    await page
      .locator('.preferences summary')
      .filter({ hasText: 'Schnellaktionen' })
      .click()
    await page
      .locator('.preferences')
      .getByLabel('Buch', { exact: true })
      .check()
    await layout()
    await go('dashboard')
    await plus.click()
    assert.deepEqual(
      await page.locator('.quick button:not(.quick-toggle)').allTextContents(),
      ['Aufgabe', 'Notiz', 'Buch'],
    )
    assert.equal(await page.locator('.dashboard-sport-section').count(), 0)
    await page.locator('.quick').getByText('Buch').click()
    await modal.waitFor()
    await page.keyboard.press('Escape')
    await go('notes')
    await page.locator('.note-content').click()
    await page.getByLabel('Notiztext').fill('Sofort')
    await page.reload()
    await page.getByText('Sofort', { exact: false }).first().waitFor()
    await layout()
    await go('settings')
    const prefs = page.locator('.preferences')
    await prefs.locator('summary').first().click()
    await prefs.getByLabel('Aufgaben', { exact: true }).uncheck()
    await prefs.getByLabel('Sport', { exact: true }).check()
    if(width<1100)await button('Zurück zur Übersicht').click()
    await prefs
      .locator('summary')
      .filter({ hasText: 'Schnellaktionen' })
      .click()
    await prefs.getByLabel('Buch', { exact: true }).uncheck()
    await prefs.getByLabel('Hausaufgabe', { exact: true }).check()
    await go('dashboard')
    await plus.click()
    assert.deepEqual(
      await page.locator('.quick button:not(.quick-toggle)').allTextContents(),
      ['Training', 'Notiz', 'Hausaufgabe'],
    )
    await page.locator('.quick').getByText('Hausaufgabe').click()
    await modal.getByText('Fach aus Vorlage wählen').click()
    await button('Mathematik').click()
    await modal.locator('button[type=submit]').click()
    await modal.getByLabel('Titel').fill('Testaufgabe')
    await modal.locator('button[type=submit]').click()
    await modal.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.dashboard-task-section').count(), 0)
    await go('school')
    await button('Hausaufgaben').click()
    await button('Erledigen').waitFor()
    await button('Hausaufgabe bearbeiten').click()
    await modal.locator('.reminder summary').click()
    await modal.getByLabel('15 Minuten vorher').check()
    await modal.locator('button[type=submit]').click()
    await modal.waitFor({state:'hidden'})
    await page.reload()
    await button('Hausaufgaben').click()
    await button('Hausaufgabe bearbeiten').click()
    await modal.locator('.reminder summary').click()
    assert.ok(await modal.getByLabel('15 Minuten vorher').isChecked())
    await page.keyboard.press('Escape')
    await go('statistics')
    await button('Weitere Bereichskennzahlen').click()
    await page.locator('.statistics-kpi').first().waitFor()
    assert.equal(
      await page
        .locator('.statistics-kpi')
        .filter({ hasText: 'Aufgaben' })
        .count(),
      0,
    )
    await go('notes')
    await page.locator('.note-content').click()
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new Error('test')
      }
    })
    await page.getByLabel('Notiztext').fill('Ungesichert')
    await button('Fertig').click()
    await page.getByText('Speicherfehler – bitte Inhalt kopieren.').waitFor()
    assert.equal(await page.getByLabel('Notiztext').inputValue(), 'Ungesichert')
    await page.evaluate(() => {
      window.location.hash = '/dashboard'
    })
    await page.waitForURL(/#\/notes$/)
    assert.equal(await page.getByLabel('Notiztext').inputValue(), 'Ungesichert')
    assert.deepEqual(errors, [])
    console.log(width, 'notes and personalization passed')
    await page.close()
  }
} finally {
  await browser.close()
}
