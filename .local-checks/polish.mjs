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
  const go = async (id) => {
    await page.goto('https://life.test/?polish=' + id + '#/' + id)
    await page.locator('h1').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const shot = async (name) => {
    await page.screenshot({
      path: 'dist/' + name + '.png',
      animations: 'disabled',
    })
  }
  const layout = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  await go('settings')
  await page.getByText('Design', { exact: true }).click()
  await button('Dunkel').click()
  await button('Salbeigrün').click()
  await page.locator('.previews').scrollIntoViewIfNeeded()
  await shot('design')
  assert.equal(await page.locator('.mini').count(), 6)
  assert.ok(
    await page.evaluate(
      async () =>
        (await document.fonts.load('600 16px "Plus Jakarta Sans"', 'ÄÖÜäöüß'))
          .length > 0,
    ),
  )
  const spacing = []
  for (const density of ['Kompakt', 'Standard', 'Großzügig']) {
    await button(density).click()
    spacing.push(
      await page
        .locator('.preferences')
        .evaluate((e) => parseFloat(getComputedStyle(e).paddingLeft)),
    )
  }
  assert.ok(spacing[0] < spacing[1] && spacing[1] < spacing[2])
  await button('Sidebar einklappen').click()
  await page.reload()
  await button('Sidebar ausklappen').waitFor()
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.density),
    'Großzügig',
  )
  await button('Einstellungsbereich Dashboard').click()
  await button('Dashboard bearbeiten').click()
  await page.locator('.settings-layout .board [data-widget]').first().waitFor()
  await button('Einstellungsbereich Allgemein').click()
  await page.getByLabel('Startansicht im Kalender').selectOption('Woche')
  await go('calendar')
  await page.locator('.week-panels').waitFor()
  await go('settings')
  await button('Einstellungsbereich Allgemein').click()
  await page.getByLabel('Startansicht im Kalender').selectOption('')
  await go('habits')
  await button('Habit hinzufügen').click()
  const modal = page.locator('.modal')
  await modal
    .getByLabel('Name', { exact: true })
    .fill('Morgens eine Runde spazieren gehen')
  await modal.locator('button[type=submit]').click()
  await page.locator('.habit-card').first().waitFor()
  await shot('habit')
  const trigger = page.locator('.habit-card [popovertarget]').first()
  await trigger.focus()
  await page.keyboard.press('Enter')
  await page.locator('.more-actions:popover-open').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.more-actions').waitFor({ state: 'hidden' })
  await button('Sidebar ausklappen').click()
  await go('calendar')
  await button('Monat').click()
  const grid = page.locator('.calendar-grid')
  assert.equal(await grid.locator('strong').count(), 7)
  assert.equal(await grid.locator('[aria-current=date]').count(), 1)
  await shot('month')
  await page.getByLabel('Kalenderdatum').fill('2028-02-01')
  assert.ok(
    await grid
      .locator('[data-outside=false] b')
      .getByText('29', { exact: true })
      .count(),
  )
  assert.equal(await grid.locator('[data-outside=false]').count(), 29)
  assert.ok((await grid.locator('[data-outside=true]').count()) > 0)
  await page.getByLabel('Kalenderdatum').fill('2026-12-01')
  await button('Weiter').click()
  await page.getByText('Januar 2027').waitFor()
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 815 })
    await layout()
    await grid.locator('[data-outside=false]').first().click()
    await page.getByRole('dialog', { name: 'Tagesdetails' }).waitFor()
    await layout()
    await page.keyboard.press('Escape')
    await button('Woche').click()
    await layout()
    await button('Monat').click()
  }
  await page.setViewportSize({ width: 375, height: 812 })
  await grid.scrollIntoViewIfNeeded()
  await shot('phone')
  await button('Woche').click()
  await page.locator('summary').filter({ hasText: 'Wochenplanung' }).click()
  for (const name of ['Ziel A', 'Ziel B']) {
    await page.getByLabel('Neues Wochenziel').fill(name)
    await button('Ziel hinzufügen').click()
  }
  await button('Ziel nach unten').click()
  assert.equal(await page.getByLabel('Wochenziel 1').inputValue(), 'Ziel B')
  await page.getByLabel('Wochenziel 1').fill('Neues Ziel')
  await page.getByLabel('Neues Ziel erreicht').check()
  page.once('dialog', (d) => d.accept())
  await button('Ziel löschen').click()
  assert.equal(await page.getByLabel('Wochenziel 1').inputValue(), 'Ziel A')
  await layout()
  await go('school')
  await button('Stundenplan').click()
  await page.getByText('Stundenplaneinstellungen', { exact: true }).click()
  await page.getByLabel('Modell').selectOption('alternating')
  await page.getByLabel('Referenzwoche A').fill('2026-12-30')
  await page.reload()
  await button('Stundenplan').click()
  await page.getByText('Stundenplaneinstellungen', { exact: true }).click()
  assert.equal(
    await page.getByLabel('Referenzwoche A').inputValue(),
    '2026-12-30',
  )
  await page.getByLabel('Modell').selectOption('weekly')
  assert.equal(await button('A-Woche').count(), 0)
  await go('reading')
  await shot('reading')
  const gap = await page
    .locator('.reading-tabs')
    .evaluate(
      (el) =>
        el.getBoundingClientRect().top -
        el.previousElementSibling.getBoundingClientRect().bottom,
    )
  assert.ok(gap >= 16 && gap <= 24, gap)
  await page.evaluate(() => {
    const key = 'life-2027.data.v2'
    const state = JSON.parse(localStorage.getItem(key))
    const prototype = state.data.habits[0]
    state.data.habits = Array.from({ length: 8 }, (_, i) => ({
      ...prototype,
      id: crypto.randomUUID(),
      isMain: true,
      name: 'Lange Gewohnheit Nummer ' + (i + 1),
      entries: i % 2 ? [prototype.startDate] : [],
    }))
    localStorage.setItem(key, JSON.stringify(state))
  })
  await go('statistics/habits')
  const radar = page.locator('.radar-chart')
  await radar
    .locator('svg.recharts-surface')
    .first()
    .waitFor({ state: 'attached' })
  assert.equal(await page.locator('.radar-key li').count(), 8)
  assert.equal(await page.locator('.habit-streak-grid article').count(), 8)
  assert.ok((await page.locator('.heatmap-day').count()) > 0)
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 820 })
    await page.waitForTimeout(250)
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      console.log(
        width,
        await page.evaluate(() =>
          [...document.querySelectorAll('body *')]
            .filter((el) => el.getBoundingClientRect().right > innerWidth)
            .slice(0, 12)
            .map((el) => [
              el.tagName,
              el.className.toString().slice(0, 30),
              el.getBoundingClientRect().right,
            ]),
        ),
      )
    await layout()
  }
  await page.setViewportSize({ width: 390, height: 812 })
  await radar.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(300)
  await shot('radar')
  await go('settings')
  await page.getByText('Design', { exact: true }).click()
  await button('Hell').click()
  await button('Pastellblau').click()
  await go('habits')
  await shot('blue')
  await go('calendar')
  await button('Monat').click()
  await page.locator('.calendar-filter summary').click()
  await page.getByLabel('Lebensbereich', { exact: true }).selectOption('school')
  assert.equal(await page.locator('.calendar-day .day-tag').count(), 0)
  await button('Woche').click()
  assert.equal(await page.getByText(/Schulwoche|A-Woche/).count(), 0)
  assert.equal(issues.size, 0)
  console.log('Polishing passed', spacing)
} finally {
  await browser.close()
}
