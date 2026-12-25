import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } })
  page.setDefaultTimeout(5000)
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (
      u.hostname === 'openlibrary.org' &&
      ((u.pathname.startsWith('/search.json') &&
        u.searchParams.get('q') === 'tolkien') ||
        /^\/books\/OL\d+M.json$/.test(u.pathname))
    )
      return r.continue()
    if (
      u.hostname === 'life.test' &&
      (/^\/assets\/[\w.-]+$/.test(u.pathname) || u.pathname === '/')
    )
      return r.fulfill({
        path: 'dist' + (u.pathname === '/' ? '/index.html' : u.pathname),
      })
    return r.abort()
  })
  let errors = 0
  page.on('pageerror', () => errors++)
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await page.emulateMedia({ colorScheme: width === 375 ? 'light' : 'dark' })
    await page.goto('https://life.test/?width=' + width + '#/auth-register')
    await page.locator('.auth-card input').first().waitFor()
    const borders = await page
      .locator('.auth-card input')
      .evaluateAll((nodes) =>
        nodes.map((el) => getComputedStyle(el).borderTopWidth),
      )
    console.log('Auth', width, borders)
    if (borders.length < 4 || borders.includes('0px'))
      throw Error('Auth borders')
    for (const [id, button, choice] of [
      ['habits', 'Habit hinzufügen', 'Symbol wählen'],
      ['tasks', 'Aufgabe erstellen', 'Schule & Bildung'],
      ['school', 'Fach hinzufügen', 'Fach aus Vorlage wählen'],
      ['statistics', '', 'Habits'],
      ['reading', 'Buch hinzufügen', 'Online suchen'],
    ]) {
      await page.goto('https://life.test/?test=' + id + '#/' + id)
      if (button)
        await page
          .getByRole('button', { name: button, exact: true })
          .first()
          .click()
      if (id === 'statistics')
        await page.locator('.insight summary').first().click()
      else
        await page
          .locator('.modal')
          .getByText(choice, { exact: false })
          .first()
          .click()
      if (id === 'school')
        await page
          .getByRole('button', { name: 'Mathematik', exact: true })
          .click()
      if (id === 'habits')
        await page.getByRole('button', { name: 'Hantel', exact: true }).click()
      if (
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth > innerWidth ||
            [...document.querySelectorAll('.modal')].some(
              (d) => d.scrollWidth > d.clientWidth + 1,
            ),
        )
      )
        throw Error(id + ' overflow')
      console.log(
        id,
        await page.evaluate(() => [
          document.documentElement.scrollWidth,
          ...Array.from(document.querySelectorAll('.modal')).map(
            (d) => d.scrollWidth - d.clientWidth,
          ),
        ]),
      )
      if (id === 'school' && width === 375) {
        await page.locator('.modal button[type=submit]').click()
        await page.locator('.modal').waitFor({ state: 'hidden' })
      }
      if (id === 'tasks') {
        await page.locator('.modal input').first().fill('Testaufgabe')
        await page.locator('.modal button[type=submit]').click()
        await page.locator('.modal').waitFor({ state: 'hidden' })
        await page.reload()
        await page
          .getByRole('button', { name: 'Schule & Bildung', exact: true })
          .first()
          .waitFor()
      }
      if (id === 'reading' && width === 375) {
        await page.getByPlaceholder('Titel, Autor oder ISBN').fill('tolkien')
        await page
          .locator('.discovery-card')
          .first()
          .waitFor({ timeout: 18000 })
        await page.locator('.discovery-card button').first().click()
        await page
          .getByText('Übernommen · Angaben unten prüfen')
          .waitFor({ timeout: 18000 })
        await page.getByRole('button', { name: 'Fantasy', exact: true }).click()
        await page
          .getByRole('button', { name: 'Klassiker', exact: true })
          .click()
        await page.locator('.modal').getByLabel('Lesestatus').selectOption('read')
        await page.locator('.modal').getByLabel('Abschlussdatum').fill('2026-12-25')
        await page.locator('.modal button[type=submit]').click()
        await page.reload()
        await page.getByLabel('Zieljahr').selectOption('2026')
        await page.getByText('1 von 12 Büchern').waitFor()
        await page
          .getByText('Klassiker', { exact: true })
          .first()
          .waitFor({ state: 'attached' })
        await page.getByText('Bücher entdecken').click()
        await page.getByPlaceholder('Interesse oder Autor').fill('tolkien')
        await page.getByText('Vorschläge von Open Library abrufen').click()
        await page
          .getByRole('button', { name: '+ Wunschliste', exact: true })
          .first()
          .click({ timeout: 18000 })
        console.log(
          'live search, selection, genre persistence, wishlist passed',
        )
      }
    }
  }
  if (errors) throw Error('Browserfehler')
} finally {
  await browser.close()
}
