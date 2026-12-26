import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
    timezoneId: 'Europe/Berlin',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5000)
  const issues = new Set()
  page.on('pageerror', () => issues.add('pageerror'))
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
  await page.goto('https://life.test/#/dashboard')
  const button = (name) =>
    page.getByRole('button', { name, exact: true }).first()
  const sizes = [320, 375, 390, 430, 768, 1024, 1280, 1920]
  let checks = 0
  for (const [id, trigger, tab] of [
    ['tasks', 'Aufgabe erstellen'],
    ['habits', 'Habit hinzufügen'],
    ['reading', 'Buch hinzufügen'],
    ['school', 'Fach hinzufügen'],
    ['school', 'Note', 'Noten'],
    ['school', 'Hausaufgabe', 'Hausaufgaben'],
    ['school', 'Manuell erfassen', 'Lernzeit'],
    ['school', 'Prüfung', 'Prüfungen'],
    ['school', 'Stunde', 'Stundenplan'],
    ['school', 'Ferien hinzufügen', 'Ferien'],
    ['sport', 'Einheit hinzufügen'],
    ['calendar', 'Termin erstellen'],
    ['dashboard', 'Fokus öffnen'],
    ['settings', 'Benachrichtigungen'],
    ['dashboard', 'Suche'],
    ['notes', 'Neue Notiz'],
    ['settings', 'Papierkorb'],
    ['auth-login'],
    ['auth-register'],
    ['auth-forgot'],
    ['auth-reset'],
  ]) {
    await page.goto('https://life.test/?test=' + id + '#/' + id)
    await page.locator('h1').first().waitFor()
    const dialog = trigger && id !== 'settings'
    if (dialog) {
      if (tab) await button(tab).click()
      await button(trigger).click()
      await page.locator('dialog[open]').first().waitFor()
      if (trigger === 'Fokus öffnen') await button('Individuell').click()
      const reminder = page.locator('dialog[open] .reminder summary')
      if (await reminder.count()) await reminder.first().click()
    } else if (trigger)
      await page.locator('summary').filter({ hasText: trigger }).click()
    const root = dialog
      ? 'dialog[open]'
      : id === 'settings'
        ? trigger === 'Papierkorb'
          ? 'details.trash'
          : 'details.reminder'
        : 'body'
    for (const width of sizes)
      for (const height of [
        Math.min(950, Math.round(width * 1.35)),
        Math.min(720, Math.round(width * 0.65)),
      ]) {
        await page.setViewportSize({ width, height })
        const result = await page.evaluate((root) => {
          const problems = []
          for (const d of document
            .querySelector(root)
            .querySelectorAll('details'))
            d.open = true
          let count = 0
          for (const el of document
            .querySelector(root)
            .querySelectorAll('input,textarea,select,button[type=submit]')) {
            if (
              el.closest('dialog:not([open])') ||
              !el.checkVisibility() ||
              !el.getClientRects().length ||
              el.type === 'hidden' ||
              el.type === 'file'
            )
              continue
            count++
            if (
              !el.labels?.length &&
              !el.getAttribute('aria-label') &&
              !el.getAttribute('aria-labelledby') &&
              !el.title &&
              !el.textContent?.trim()
            ) {
              problems.push(['label', el.type, el.placeholder])
            }
            el.scrollIntoView({
              block: 'center',
              inline: 'nearest',
              behavior: 'instant',
            })
            const r = el.getBoundingClientRect(),
              css = getComputedStyle(el)
            const top = document.elementFromPoint(
              r.x + r.width / 2,
              r.y + r.height / 2,
            )
            const label =
              el.getAttribute('aria-label') ||
              el.placeholder ||
              el.labels?.[0]?.textContent.trim().slice(0, 20) ||
              el.type
            if (
              r.left < -1 ||
              r.right > innerWidth + 1 ||
              r.width < 15 ||
              r.height < 15 ||
              css.opacity === '0' ||
              !el.contains(top)
            )
              problems.push([
                label,
                Math.round(r.x),
                Math.round(r.width),
                top?.className?.toString().slice(0, 20),
              ])
          }
          return { problems, count }
        }, root)
        checks += result.count
        if (result.problems.length)
          issues.add(
            id +
              ' ' +
              width +
              ' ' +
              JSON.stringify(result.problems).slice(0, 125),
          )
      }
    console.log(id, trigger ?? '', issues.size)
    if (trigger === 'Fach hinzufügen') {
      await button('Mathematik').click()
      await page.locator('.modal button[type=submit]').click()
      await page.locator('.modal').waitFor({ state: 'hidden' })
    } else if (dialog) await page.keyboard.press('Escape')
  }
  console.log(checks, [...issues])
  assert.equal(issues.size, 0)
} finally {
  await browser.close()
}
