import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
    timezoneId: 'Europe/Berlin',
  })
  page.setDefaultTimeout(20000)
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
  const metrics = {}
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  async function measure(id, selector, action) {
    const start = performance.now()
    await action()
    await page.locator(selector).first().waitFor({ state: 'attached' })
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    )
    const ms = Math.round(performance.now() - start)
    const values = (await cdp.send('Performance.getMetrics')).metrics
    const heap = Math.round(
      values.find((v) => v.name === 'JSHeapUsedSize').value / 1048576,
    )
    const nodes = await page.locator('*').count()
    ;(metrics[id] ??= []).push([ms, nodes, heap])
  }
  const go = (id) => page.goto('https://life.test/?p=' + id + '#/' + id)
  for (let i = 0; i < 3; i++)
    await measure('initial', '.board', () => go('dashboard'))
  const bytes = await page.evaluate(() => {
    const now = new Date(),
      date = new Date(+now - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10),
      stamp = now.toISOString()
    const list = (n, f) =>
      Array.from({ length: n }, (_, i) =>
        f({
          id: 's' + i,
          createdAt: stamp,
          updatedAt: stamp,
          title: 'Benchmark ' + i,
        }),
      )
    const data = {
      tasks: list(1200, (v) => ({
        ...v,
        dueDate: date,
        priority: 'medium',
        recurrence: { type: 'once' },
        completionHistory: [],
        description: '',
      })),
      habits: [],
      taskCategories: [],
      sportCategories: [],
      sportActivities: [],
      school: {
        subjects: [],
        grades: [],
        exams: [],
        learningSessions: [],
        timetable: [],
        holidays: [],
        timer: null,
      },
      reading: {
        goals: [],
        books: list(450, (v) => ({
          ...v,
          author: 'Probe',
          status: 'reading',
          notes: '',
          review: '',
          favoriteQuotes: '',
          insights: '',
          currentPage: 0,
          isArchived: false,
          isExample: false,
          progressHistory: [],
          coverUrl: 'https://life.test/cover/' + v.id,
        })),
      },
    }
    const value = JSON.stringify({ data, schemaVersion: 8, updatedAt: stamp })
    localStorage.setItem('life-2027.data.v2', value)
    return value.length
  })
  for (let i = 0; i < 3; i++) {
    for (const [id, selector] of [
      ['tasks', '.task-card'],
      ['reading', '.book-card'],
      ['calendar', '.calendar-day .day-tag'],
      ['statistics', '.la-grid .la-value'],
    ])
      await measure(id, selector, () => go(id))
    await page.keyboard.press('Control+k')
    await measure('search', 'dialog .agenda-row', () =>
      page.getByLabel('Globale Suche').fill('Benchmark'),
    )
  }
  console.log('chars', bytes)
  for (const [id, values] of Object.entries(metrics))
    console.log(
      id,
      [0, 1, 2]
        .map((n) => values.map((v) => v[n]).sort((a, b) => a - b)[1])
        .join(' '),
    )
  assert.ok(metrics.search)
  await go('settings')
  await page.getByText('Design',{exact:true}).click()
  const font=await page.evaluate(async()=>{
    await document.fonts.ready
    const f=performance.getEntriesByType('resource').find(e=>e.name.includes('plus-jakarta-sans'))
    return f&&[Math.round(f.duration), f.decodedBodySize]
  })
  assert.ok(font)
  const switches=[]
  for(const name of ['Rosé','Pastellblau','Salbeigrün']){
    const elapsed=await page.getByRole('button',{name,exact:true}).evaluate(async el=>{
      const start=performance.now()
      el.click()
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      return Math.round(performance.now()-start)
    })
    assert.equal(await page.locator('html').getAttribute('data-theme'),name)
    switches.push(elapsed)
  }
  console.log('font ms and bytes',font,'theme switch ms',switches)
} finally {
  await browser.close()
}
