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
    await go('statistics')
    const label = (name) => page.getByLabel(name, { exact: true }).first()
    await label('Bereich').selectOption('Vergleiche')
    await label('Zeitraum').selectOption('lastMonth')
    await btn('Nächster Zeitraum').click()
    await label('Zeitraum').selectOption('month')
    await label('Datenquelle 2').selectOption({ label: 'Schlafdauer' })
    await label('Darstellung').selectOption('heat')
    await page.locator('[data-day=value]').first().click()
    await page.getByRole('dialog').getByText(/495/).first().waitFor()
    await btn('Schließen').click()
    await check()
    await label('Darstellung').selectOption('area')
    for (let i = 0; i < 3; i++) await btn('+ Datenreihe').click()
    assert.equal((await page.locator('.la .recharts-area').count()) >= 1, true)
    await label('Analysename').fill('Meine Woche')
    await page.context().setOffline(true)
    await btn('Analyse speichern').click()
    await btn('Zum Dashboard hinzufügen · verknüpft').click()
    await btn('Unabhängige Kopie hinzufügen').click()
    await page.context().setOffline(false)
    await page.reload()
    await btn('Vergleiche').click()
    await btn('Öffnen').click()
    await label('Analysename').fill('Aktualisiert')
    await btn('Änderungen speichern').click()
    await go('dashboard')
    const tiles = page.locator('[data-widget=analysis]')
    await tiles.nth(1).waitFor()
    assert.match(await tiles.first().innerText(), /Aktualisiert/)
    assert.match(await tiles.nth(1).innerText(), /Meine Woche/)
    await check()
    await go('statistics')
    await btn('Vergleiche').click()
    await btn('Duplizieren').click()
    await page
      .getByText(/Kopie ·/)
      .first()
      .waitFor()
    page.once('dialog', (d) => d.accept())
    await btn('Löschen').click()
    await go('dashboard')
    await tiles.first().waitFor()
    assert.equal(await tiles.count(), 1)
    await btn('Dashboard bearbeiten').click()
    await btn('Meine Woche einstellen').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Widget-Titel').fill('Meine Kopie')
    await dialog
      .getByLabel(/^Zeitraum/)
      .first()
      .selectOption('custom')
    await dialog.getByLabel('Von', { exact: true }).fill('2027-01-03')
    await dialog.getByLabel('Bis', { exact: true }).fill('2027-01-20')
    await dialog.getByLabel('Darstellung', { exact: true }).selectOption('bar')
    await btn('Fertig').click()
    await btn('Speichern').click()
    await page.reload()
    await tiles
      .locator('.recharts-bar .recharts-rectangle:visible')
      .first()
      .waitFor()
    assert.match(await tiles.innerText(), /Meine Kopie/)
    assert.match(await tiles.innerText(), /2027-01-03/)
    await go('tracker')
    await page.getByText('8 h 15 min', { exact: true }).first().waitFor()
    assert.deepEqual(errors, [])
    console.log(width, 'analytics passed')
    await page.close()
  }
} finally {
  await browser.close()
}
