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
    page.setDefaultTimeout(10000)
    await go('tasks')
    await button('Aufgabe erstellen').click()
    const modal = page.locator('.modal')
    await modal.getByLabel('Titel').fill('Sicherungsprobe')
    await modal.locator('.reminder summary').click()
    await modal.getByLabel('Zum Termin', { exact: true }).check()
    await modal.locator('button[type=submit]').click()
    await modal.waitFor({ state: 'hidden' })
    await go('settings')
    await page.locator('summary').filter({hasText:'Daten und Speicher'}).click()
    await button('Daten exportieren').waitFor()
    const original = await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError')
      }
      return localStorage.getItem('life-2027.data.v2')
    })
    await button('Daten exportieren').click()
    await page
      .getByText('Der lokale Speicher ist voll.', { exact: false })
      .first()
      .waitFor()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button('Letzten Speicherstand herunterladen').click(),
    ])
    const chunks = []
    for await (const chunk of await download.createReadStream())
      chunks.push(chunk)
    const buffer = Buffer.concat(chunks)
    assert.equal(JSON.parse(buffer).data.tasks[0].title, 'Sicherungsprobe')
    assert.equal(
      await page.evaluate(() => localStorage.getItem('life-2027.data.v2')),
      original,
    )
    const fresh = await browser.newPage({ viewport: { width, height: 812 } })
    await fresh.route('**/*', (r) => {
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
    await fresh.goto('https://life.test/#/settings')
    await fresh.locator('summary').filter({hasText:'Daten und Speicher'}).click()
    await fresh
      .locator('input[type=file]')
      .setInputFiles({
        name: 'test.json',
        mimeType: 'application/json',
        buffer,
      })
    await fresh
      .locator('.settings-import-preview')
      .getByText('Erinnerungsregeln: 1')
      .waitFor()
    fresh.once('dialog', (d) => d.accept())
    await Promise.all([
      fresh.waitForEvent('load'),
      fresh.getByRole('button', { name: 'Import bestätigen' }).click(),
    ])
    await fresh.goto('https://life.test/#/tasks')
    await fresh.getByText('Sicherungsprobe', { exact: true }).first().waitFor()
    await fresh.close()
    await layout()
    assert.deepEqual(errors, [])
    console.log(width, 'backup passed')
    await page.close()
  }
} finally {
  await browser.close()
}
