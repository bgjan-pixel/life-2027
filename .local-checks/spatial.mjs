import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { syntheticData } from '../tests/syntheticData.ts'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const width of [1280, 768, 375]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: true,
      timezoneId: 'Europe/Berlin',
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(4500)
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
    await page.goto('https://life.test/')
    await btn('Überspringen').click()
    await btn('Dashboard bearbeiten').waitFor()
    await page.waitForTimeout(300)
    const overflow=await page.locator('.grid-body').evaluateAll(nodes=>nodes.filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.parentElement.dataset.widget))
    assert.deepEqual(overflow,[])
    if(process.argv.includes('--preview'))await page.screenshot({path:'dist/board-'+width+'.png'})
    await page.evaluate(
      ({ data, width }) => {
        const k = 'life-2027.data.v2',
          d = JSON.parse(localStorage.getItem(k))
        d.data.habits = data.habits
        Object.assign(d.data.spaces.guest, {
          mode: width === 375 ? 'Dunkel' : 'Hell',
          layout: ['year', 'today', 'reading'].map((id) => ({
            id,
            size: 'Mittel',
            pinned: false,
          })),
        })
        localStorage.setItem(k, JSON.stringify(d))
      },
      { data: syntheticData(), width },
    )
    await page.reload()
    const grid = page.locator('.board.spatial'),
      card = page.locator('[data-widget=year]')
    await card.waitFor()
    const size = await grid.evaluate(
      (e) => getComputedStyle(e).gridTemplateColumns.split(' ').length,
    )
    assert.equal(size, width === 1280 ? 12 : width === 768 ? 6 : 4)
    const check = async () =>
      assert.equal(
        await grid.evaluate((e) => {
          const rects = [...e.children].map((c) => c.getBoundingClientRect())
          return (
            document.documentElement.scrollWidth <= innerWidth &&
            rects.every((a, i) =>
              rects
                .slice(i + 1)
                .every(
                  (b) =>
                    a.right <= b.left ||
                    b.right <= a.left ||
                    a.bottom <= b.top ||
                    b.bottom <= a.top,
                ),
            )
          )
        }),
        true,
      )
    await check()
    await btn('Dashboard bearbeiten').click()
    const cdp = await page.context().newCDPSession(page)
    const drag = async (name, dx, dy) => {
      const handle = btn('Jahresfortschritt ' + name)
      await handle.scrollIntoViewIfNeeded()
      const a = await handle.boundingBox(),
        x = a.x + a.width / 2,
        y = a.y + a.height / 2
      if (width === 1280) {
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + dx, y + dy, { steps: 6 })
      } else {
        for (const [type, tx, ty] of [
          ['touchStart', x, y],
          ['touchMove', x + dx, y + dy],
        ])
          await cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: [{ x: tx, y: ty }],
          })
      }
      await page.locator('[data-preview=true]').waitFor()
      await check()
      if (width === 1280) await page.mouse.up()
      else
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        })
      await page.locator('[data-preview=true]').waitFor({ state: 'hidden' })
    }
    const col = ((await grid.boundingBox()).width + 16) / size
    const style = () => card.getAttribute('style')
    const old = await style()
    await drag('skalieren', -col, 48)
    assert.notEqual(await style(), old)
    await btn('Rückgängig').click()
    assert.equal(await style(), old)
    await drag('skalieren', -col, 48)
    await drag('verschieben', col, 96)
    const changed = await style()
    assert.deepEqual(
      await card.evaluate((e) => [
        e.style.gridColumnStart,
        e.style.gridRowStart,
      ]),
      ['2', '3'],
    )
    await btn('Speichern').click()
    await page.reload()
    await card.waitFor()
    assert.equal(await style(), changed)
    await check()
    await btn('Dashboard bearbeiten').click()
    await btn('Standardlayout').click()
    await btn('Verwerfen').click()
    assert.equal(await style(), changed)
    if (width === 1280) {
      const menu = page.locator('.sidebar nav')
      assert.deepEqual(await menu.locator('.rail-group').allTextContents(), [
        'Organisation',
        'Mein Leben',
        'Analyse',
      ])
      await btn('Sidebar einklappen').click()
      await btn('Sidebar ausklappen').click()
      await go('settings')
      await page.locator('.preferences summary').first().click()
      await page
        .locator('.preferences')
        .getByLabel('Notizen', { exact: true })
        .uncheck()
      await menu
        .getByRole('button', { name: 'Notizen' })
        .waitFor({ state: 'hidden' })
      await btn('Standardnavigation wiederherstellen').click()
      await menu.getByRole('button', { name: 'Notizen' }).waitFor()
    }
    console.log(width, 'grid OK')
    await go('habits')
    await page.getByTitle('Einträge', { exact: true }).first().click()
    const date = page.locator('.entry-picker input[type=date]')
    await page.context().setOffline(true)
    await date.fill('2027-01-11')
    await page.getByLabel('Anzahl', { exact: true }).fill('3')
    await btn('Anzahl speichern').click()
    await btn('Zurücknehmen').waitFor()
    await page.context().setOffline(false)
    await page.reload()
    await page.getByTitle('Einträge', { exact: true }).first().click()
    await date.fill('2027-01-11')
    assert.equal(
      await page.getByLabel('Anzahl', { exact: true }).inputValue(),
      '3',
    )
    await btn('Zurücknehmen').click()
    await btn('Abhaken').waitFor()
    await date.fill('2027-01-21')
    assert.equal(await btn('Abhaken').isDisabled(), true)
    await date.fill('2026-12-31')
    assert.equal(await btn('Abhaken').isDisabled(), true)
    await page.keyboard.press('Escape')
    await go('reading')
    await btn('Ziel bearbeiten').click()
    await page.getByLabel('Bücherziel').fill('18')
    await btn('Abbrechen').click()
    await page.getByText('0 von 12 Büchern').waitFor()
    await btn('Ziel bearbeiten').click()
    await page.getByLabel('Bücherziel').fill('17')
    await page.getByLabel('Seitenziel (optional)').fill('999')
    await btn('Ziel speichern').click()
    await page.reload()
    await page.getByText('0 von 17 Büchern').waitFor()
    await page.getByText('0 / 999 Seiten').waitFor()
    assert.deepEqual(errors, [])
    console.log(width, 'corrections and goal OK')
    await page.close()
  }
} finally {
  await browser.close()
}
