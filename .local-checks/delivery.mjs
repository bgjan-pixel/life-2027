import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const ctx = await browser.newContext({ timezoneId: 'Europe/Berlin' })
  ctx.setDefaultTimeout(7500)
  const calls = []
  await ctx.exposeFunction('recordSignal', (kind) => calls.push(kind))
  await ctx.addInitScript(() => {
    window.Notification = class {
      static permission = 'granted'
      static async requestPermission() {
        await window.recordSignal('permission')
        return 'granted'
      }
      constructor() {
        void window.recordSignal('signal')
      }
    }
  })
  await ctx.route('**/*', (r) => {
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
  const page = await ctx.newPage(),
    other = await ctx.newPage()
  page.on('pageerror', (err) => console.log(err.message.slice(0, 120)))
  const at = (t) => new Date('2027-01-18T' + t + ':00+01:00')
  await page.clock.setFixedTime(at('10:00'))
  await page.goto('https://life.test/#/settings')
  await page
    .locator('summary')
    .filter({ hasText: 'Benachrichtigungen' })
    .click()
  assert.deepEqual(calls, [])
  await page.getByLabel('Browserhinweise', { exact: true }).click()
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem('life-2027.data.v2'))?.data.spaces.guest
        .alerts.browser,
  )
  assert.deepEqual(calls, ['permission'])
  const settings = page.locator('details.reminder')
  await settings.getByLabel('Von', { exact: true }).fill('10:02')
  await settings.getByLabel('Bis', { exact: true }).fill('11:00')
  await page.goto('https://life.test/#/tasks')
  await page.locator('.quick-toggle').click()
  await page.locator('.quick').getByText('Aufgabe', { exact: true }).click()
  const modal = page.locator('.modal')
  await modal.getByLabel('Titel').fill('Test')
  await modal.locator('.reminder summary').click()
  await modal.getByLabel('Einmaliger Zeitpunkt').fill('2027-01-18T10:01')
  await modal.locator('button[type=submit]').click()
  await modal.waitFor({ state: 'hidden' })
  await other.goto('https://life.test/#/tasks')
  const bell = (p, n) =>
    p.getByRole('button', {
      name: 'Benachrichtigungen (' + n + ')',
      exact: true,
    })
  await bell(other, 0).waitFor()
  await ctx.setOffline(true)
  async function advance(t) {
    await page.clock.setFixedTime(at(t))
    await Promise.all(
      [page, other].map((p) =>
        p.evaluate(() => window.dispatchEvent(new Event('focus'))),
      ),
    )
    await Promise.all([page, other].map((p) => bell(p, 1).waitFor()))
    await page.waitForFunction(() =>
      Object.values(
        JSON.parse(localStorage.getItem('life-2027.data.v2')).data.spaces.guest
          .notices ?? {},
      ).some((v) => v.sent),
    )
    await page.waitForTimeout(300)
  }
  await advance('10:01')
  assert.deepEqual(calls, ['permission', 'signal'])
  await bell(page, 1).click()
  await page.locator('.inbox summary').click()
  await page.getByRole('button', { name: '5 min', exact: true }).click()
  await bell(other, 0).waitFor()
  await advance('10:06')
  assert.deepEqual(calls, ['permission', 'signal'])
  await page.locator('.inbox').getByText('Alle als gelesen markieren').click()
  await bell(other, 0).waitFor()
  await ctx.setOffline(false)
  await other.reload()
  await bell(other, 0).waitFor()
  assert.deepEqual(calls, ['permission', 'signal'])
  console.log(
    'Two tabs, offline catch-up, explicit permission, quiet snooze, read and reload passed',
  )
} finally {
  await browser.close()
}
