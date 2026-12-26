import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const width of [1280, 768, 375]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: width < 1000,
      timezoneId: 'Europe/Berlin',
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 120))
    })
    page.setDefaultTimeout(5000)
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url())
      if (
        u.hostname === 'life.test' &&
        (u.pathname === '/' || /^\/assets\/[\w.-]+$/.test(u.pathname))
      )
        return r.fulfill({
          path: 'dist' + (u.pathname === '/' ? '/index.html' : u.pathname),
        })
      return r.abort()
    })
    await page.clock.setFixedTime(new Date('2027-01-20T12:00Z'))
    const btn = (name) =>
      page.getByRole('button', { name, exact: true }).first()
    const go = (id) => page.goto('https://life.test/#/' + id)
    const check = async () =>
      assert.equal(
        await page.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll('dialog[open] .modal,.metric-tile'),
          ].every((e) => e.scrollWidth <= e.clientWidth + 2),
        ),
        true,
      )
    await page.goto('https://life.test/')
    await btn('Überspringen').click()
    await page.locator('[data-widget=score]').waitFor()
    await page.evaluate((width) => {
      const k = 'life-2027.data.v2',
        d = JSON.parse(localStorage.getItem(k))
      d.data.spaces.guest.mode = width === 768 ? 'Hell' : 'Dunkel'
      localStorage.setItem(k, JSON.stringify(d))
    }, width)
    await page.reload()
    await go('tracker')
    await btn('Tracker hinzufügen').click()
    await btn('Schlafdauer').click()
    await check()
    await btn('Speichern').click()
    await btn('Eintragen').click()
    await page.getByLabel('Schlafzeiten verwenden').check()
    await page.getByLabel('Einschlafzeit').fill('23:30')
    await page.getByLabel('Aufwachzeit').fill('07:45')
    await page.context().setOffline(true)
    await btn('Speichern').click()
    await page.getByText('8 h 15 min', { exact: true }).first().waitFor()
    await page.context().setOffline(false)
    await page.reload()
    await page.locator('.tracker-panel .metric-open').click()
    await page.locator('.metric-report .recharts-surface').first().waitFor()
    await check()
    assert.equal(await page.locator('.metric-calendar button').count(), 31)
    await page
      .getByRole('dialog')
      .getByLabel('Zeitraum', { exact: true })
      .selectOption('week')
    await btn('Vorheriger Zeitraum').click()
    await btn('Nächster Zeitraum').click()
    await btn('Bearbeiten').click()
    await page.getByLabel('Aufwachzeit').fill('08:00')
    await btn('Speichern').click()
    await btn('Schließen').click()
    await page.getByText('8 h 30 min', { exact: true }).first().waitFor()
    await btn('Verwalten').click()
    await btn('Archivieren').click()
    await btn('Wiederherstellen').click()
    await btn('Fertig').click()
    await go('dashboard')
    await btn('Dashboard bearbeiten').click()
    await btn('+ Schlafdauer').click()
    await btn('+ Schlafdauer').click()
    const tiles = page.locator('[data-widget=metric]')
    assert.equal(await tiles.count(), 2)
    await tiles
      .first()
      .getByRole('button', { name: 'Schlafdauer einstellen' })
      .click()
    await page.getByLabel('Darstellung', { exact: true }).selectOption('line')
    await page
      .getByRole('dialog')
      .getByLabel('Zeitraum', { exact: true })
      .selectOption('month')
    await page.getByLabel('Schnelleingabe', { exact: true }).check()
    await btn('Fertig').click()
    await btn('Speichern').click()
    await page.reload()
    await tiles.first().locator('.recharts-surface').first().waitFor()
    assert.equal(await tiles.count(), 2)
    await tiles.first().getByText('Eintragen').click()
    await page.getByLabel('Aufwachzeit').fill('08:30')
    await btn('Speichern').click()
    await tiles.last().getByText('9 h 0 min').waitFor()
    await check()
    await page.locator('[data-widget=score] .metric-open').click()
    await page.getByText('Keine geplanten Aktivitäten').waitFor()
    await page.keyboard.press('Escape')
    await go('tracker')
    await btn('Tracker hinzufügen').click()
    await btn('Bildschirmzeit').click()
    await btn('Speichern').click()
    const screen = page
      .locator('.tracker-panel')
      .filter({ hasText: 'Bildschirmzeit' })
    await screen.getByText('Eintragen').click()
    await page.getByLabel('Stunden').fill('4')
    await btn('Speichern').click()
    await screen.locator('.metric-open').click()
    await page.getByText('Ziel je Tag · 3 h 0 min · Nicht erreicht').waitFor()
    await check()
    page.on('dialog', (d) => d.accept())
    await btn('Löschen').click()
    await page
      .getByText('Löschen', { exact: true })
      .waitFor({ state: 'hidden' })
    await btn('Schließen').click()
    await go('habits')
    await btn('Habit hinzufügen').click()
    await page.getByLabel('Name', { exact: true }).fill('Morgens')
    await page.locator('.modal button[type=submit]').click()
    await btn('Morgens für heute erledigen').click()
    await go('dashboard')
    const score = page.locator('[data-widget=score]')
    await score.getByText('100', { exact: true }).waitFor()
    await score.locator('.metric-open').click()
    await page.getByText('✓ Erledigt · Morgens').waitFor()
    await check()
    assert.deepEqual(errors, [])
    console.log(
      width,
      'tracker, sleep, offline, history, chart, archive, widget instances, quick entry, score OK',
    )
    await page.close()
  }
} finally {
  await browser.close()
}
