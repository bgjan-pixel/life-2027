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
    await go('school')
    const modal = page.locator('.modal')
    const save = async () => {
      await modal.locator('button[type=submit]').click()
      await modal.waitFor({ state: 'hidden' })
    }
    await button('Fach hinzufügen').click()
    await modal.getByText('Fach aus Vorlage wählen').click()
    await button('Mathematik').click()
    await save()
    assert.equal(await page.locator('.school-actions').count(), 0)
    for (const [tab, add] of [
      ['Noten', 'Note'],
      ['Hausaufgaben', 'Hausaufgabe'],
      ['Lernzeit', 'Manuell erfassen'],
      ['Prüfungen', 'Prüfung'],
    ]) {
      await button(tab).click()
      await button(add).click()
      await modal.waitFor()
      if (tab !== 'Prüfungen') await page.keyboard.press('Escape')
    }
    await modal.getByLabel('Thema', { exact: true }).fill('Testprüfung')
    await modal.locator('.reminder summary').click()
    await modal.getByLabel('Zum Termin', { exact: true }).check()
    await save()
    await button('Prüfungen').click()
    await button('Prüfung bearbeiten').click()
    await modal.getByLabel('Thema', { exact: true }).fill('Examen')
    await save()
    assert.equal(
      await page
        .locator('.school-list-row')
        .filter({ hasText: 'Examen' })
        .count(),
      1,
    )
    await page.getByTitle('Zugehörige Note eintragen').first().click()
    await modal.getByLabel('Note/Punkte').fill('2')
    await save()
    await button('Noten').click()
    await page.locator('.grade-list').getByText('2', { exact: true }).waitFor()
    page.on('dialog', (d) => d.accept())
    await button('Note löschen').click()
    await page.reload()
    await button('Prüfungen').click()
    await page.getByTitle('Zugehörige Note eintragen').first().waitFor()
    await go('habits')
    await button('Habit hinzufügen').click()
    await modal.getByLabel('Name', { exact: true }).fill('Testhabit')
    await save()
    await go('dashboard')
    await page
      .locator('.today-list button')
      .filter({ hasText: 'Testhabit' })
      .click()
    await button('Rückgängig').click()
    await page.locator('.today-list').getByText('Noch offen').waitFor()
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'journeys passed')
    await page.close()
  }
} finally {
  await browser.close()
}
