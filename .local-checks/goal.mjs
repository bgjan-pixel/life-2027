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
    await page.clock.setFixedTime(new Date('2026-12-25T18:00:00Z'))
    await go('reading')
    const year=page.getByLabel('Zieljahr')
    const count=async n=>{await page.getByText(n+' von 12 Büchern').waitFor();console.log(width,n)}
    await year.selectOption('2026')
    await count(0)
    for(const title of ['Eins','Zwei']){
      await button('Buch hinzufügen').click()
      await modal.getByLabel('Titel',{exact:true}).fill(title)
      await modal.getByLabel('Autor',{exact:true}).fill('Test')
      await modal.getByLabel('Lesestatus').selectOption('reading')
      await save()
    }
    await button('Als gelesen markieren').click()
    await count(1)
    await button('Als gelesen markieren').click()
    await count(2)
    await page.reload()
    await count(2)
    await year.selectOption('2027')
    await count(0)
    await year.selectOption('2026')
    await count(2)
    await go('dashboard')
    await page.getByText('2 / 12 Bücher · 2026').waitFor()
    for(const route of ['statistics','statistics/reading']){
      await go(route)
      await button('Jahr').click()
      if(route==='statistics')await button('Weitere Bereichskennzahlen').click()
      await page.locator('.statistics-kpi[data-area=reading] strong').first().waitFor()
      assert.equal(await page.locator('.statistics-kpi[data-area=reading] strong').first().innerText(),'2')
      if(route==='statistics') await page.locator('summary').filter({hasText:'Lesen'}).click()
      await page.getByText('Jahresziel 2026 · 2 / 12').waitFor()
    }
    await go('reading')
    const edit=async()=>{
      const card=page.locator('.book-card').filter({hasText:'Eins'}).first()
      await card.locator('[popovertarget]').click()
      await card.getByTitle('Bearbeiten').click()
    }
    await edit()
    await modal.getByLabel('Lesestatus').selectOption('reading')
    await save()
    await count(1)
    await edit()
    await modal.getByLabel('Lesestatus').selectOption('read')
    await modal.getByLabel('Abschlussdatum').fill('2027-01-02')
    await save()
    await count(1)
    await year.selectOption('2027')
    await count(1)
    await page.reload()
    await count(1)
    assert.equal(await year.inputValue(),'2027')
    await year.selectOption('2026')
    await layout()
    await page.evaluate(()=>{
      const k='life-2027.data.v2',d=JSON.parse(localStorage.getItem(k))
      d.schemaVersion=2
      d.data.reading.books[0].completionDate='25.12.2026'
      delete d.data.reading.books[1].completionDate
      localStorage.setItem(k,JSON.stringify(d))
    })
    await page.reload()
    await count(1)
    await button('Abschlussdatum ergänzen').click()
    await modal.getByLabel('Abschlussdatum').fill('2026-01-02')
    await save()
    await count(2)
    await page.reload()
    await count(2)
    assert.equal(errors.length,0)
    await page.close()
  }
} finally {await browser.close()}
