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
    const save = async () => {
      await modal.locator('button[type=submit]').click()
      await modal.waitFor({ state: 'hidden' })
    }
    const layout = async () =>
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      )
    await go('reading')
    await button('Genres verwalten').click()
    await page.getByPlaceholder('Genre', { exact: true }).fill('Testgenre')
    await button('Speichern').click()
    await page.keyboard.press('Escape')
    await button('Buch hinzufügen').click()
    await modal.getByLabel('Titel', { exact: true }).fill('Testbuch')
    await modal.getByLabel('Autor', { exact: true }).fill('Testautor')
    await button('Testgenre').click()
    await button('Fantasy').click()
    await modal.getByLabel('Lesestatus').selectOption('read')
    await modal.getByLabel('Abschlussdatum').fill('2026-12-25')
    await modal.getByLabel(/Bewertung/).fill('4.5')
    await save()
    await page.reload()
    const year = page.getByLabel('Zieljahr')
    await year.selectOption('2027')
    await page.getByText('0 von 12 Büchern').waitFor()
    await year.selectOption('2026')
    await page.getByText('1 von 12 Büchern').waitFor()
    const stars = page.getByLabel('Bewertung filtern')
    await stars.selectOption('5')
    assert.equal(await page.locator('.book-card').getByText('Testbuch').count(), 0)
    await stars.selectOption('4')
    await page.locator('.book-card').getByText('Testbuch').waitFor()
    assert.equal(await page.locator('.genre-list span').count(), 2)
    await layout()
    console.log('Reading', width)
    await go('school')
    await button('Fach hinzufügen').click()
    await modal.getByText('Fach aus Vorlage wählen').click()
    await button('Mathematik').click()
    await save()
    await button('Hausaufgaben').click()
    await button('Hausaufgabe').click()
    await modal.getByLabel('Titel').fill('Testaufgabe')
    await save()
    await button('Erledigen').click()
    await button('Erledigt').click()
    await button('Wieder öffnen').waitFor()
    await layout()
    await go('tasks')
    await button('Kategorien verwalten').click()
    await page.keyboard.press('Escape')
    await button('Alle offenen').click()
    assert.equal(await page.getByText('Testaufgabe').count(), 0)
    await button('Erledigt').click()
    await page.getByPlaceholder('Aufgaben durchsuchen').fill('testauf')
    await button('Testaufgabe als offen markieren').click()
    await layout()
    await go('school')
    await button('Hausaufgaben').click()
    await button('Erledigen').waitFor()
    await button('Lernzeit').click()
    await button('Pomodoro 25/5').click()
    await button('Start').click()
    await page.reload()
    await button('Lernzeit').click()
    await button('Anhalten').click()
    await button('Fortsetzen').click()
    await layout()
    await go('sport')
    await button('Einheit hinzufügen').click()
    await modal.getByText('Aus Vorlagen wählen').click()
    await button('Padel').click()
    await save()
    await page.reload()
    await button('Sportarten verwalten').click()
    await page
      .getByLabel('Sportart bearbeiten')
      .selectOption({ label: 'Padel' })
    await button('Archivieren').click()
    await button('Wiederherstellen').waitFor()
    await page.keyboard.press('Escape')
    await layout()
    console.log('Sport and timer', width)
    assert.equal(errors.length, 0)
    console.log('Homework and tasks', width)
    await page.close()
  }
} finally {
  await browser.close()
}
