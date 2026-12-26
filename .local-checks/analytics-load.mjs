import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const width of [375, 1280]) {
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
    page.setDefaultTimeout(20000)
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
    await page.locator('.tracker-panel').waitFor()
    await page.evaluate(() => {
      const k = 'life-2027.data.v2',
        d = JSON.parse(localStorage.getItem(k)),
        s = d.data.spaces.guest
      const model = s.trackers[0]
      s.trackers = Array.from({ length: 36 }, (_, i) => ({
        ...model,
        id: crypto.randomUUID(),
        name: 'Messung ' + i,
        entries: Array.from({ length: 120 }, (_, j) => {
          const created = new Date(
            Date.UTC(2017 + Math.floor(j / 12), j % 12, 1, 12),
          ).toISOString()
          return {
            id: crypto.randomUUID(),
            value: 420 + (j % 45),
            note: '',
            date: created.slice(0, 10),
            created,
            changed: created,
            zone: 'Europe/Berlin',
          }
        }),
      }))
      const saved = Array.from({ length: 120 }, (_, i) => ({
        id: crypto.randomUUID(),
        name: 'Analyse ' + i,
        lines: s.trackers.slice(i % 30, (i % 30) + 5).map((t, j) => ({
          key: 't:' + t.id,
          color: ['#9470bc', '#35867c', '#bf6784', '#5878ba', '#ab732e'][j],
          show: true,
        })),
        chart: 'line',
        rule: 'custom',
        fixed: { start: '2017-01-01', end: '2026-12-31' },
        stat: 'auto',
        mean: true,
        target: false,
        labels: false,
        compare: true,
      }))
      s.analytics = { saved, cards: s.trackers.map((t) => 't:' + t.id) }
      s.layout = saved.slice(0, 4).map((v) => ({
        id: 'analysis',
        linked: v.id,
        size: 'Groß',
        instance: crypto.randomUUID(),
        pinned: false,
      }))
      localStorage.setItem(k, JSON.stringify(d))
    })
    await page.reload()
    const start = performance.now()
    await go('statistics')
    await page.locator('.la-grid article').nth(11).waitFor()
    await check()
    await btn('Vergleiche').click()
    await btn('Öffnen').click()
    await page.locator('.la .recharts-line').first().waitFor()
    await check()
    const middle = performance.now()
    await go('dashboard')
    const widgets = page.locator('[data-widget=analysis]')
    await widgets.nth(3).waitFor()
    for (const widget of await widgets.all()) {
      const curve = widget.locator('.recharts-line-curve').first()
      await curve.scrollIntoViewIfNeeded()
      await curve.waitFor()
      assert.equal(await widget.locator('.recharts-line-curve').count(), 5)
    }
    await check()
    assert.deepEqual(errors, [])
    console.log(
      width,
      'overview and comparison ms',
      Math.round(middle - start),
      'four widgets ms',
      Math.round(performance.now() - middle),
    )
    await page.close()
  }
} finally {
  await browser.close()
}
