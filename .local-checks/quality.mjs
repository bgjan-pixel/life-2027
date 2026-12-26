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
  const issues = new Set(),
    unnamed = new Set()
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
  const routes = [
    'dashboard',
    'tasks',
    'habits',
    'tracker',
    'sport',
    'school',
    'reading',
    'notes',
    'calendar',
    'statistics',
    'auth-login',
    'settings',
  ]
  let checks = 0
  for (const id of routes) {
    console.log(id)

    await page.goto('https://life.test/?route=' + id + '#/' + id)
    await page.locator('h1').first().waitFor()
    for (const width of sizes)
      for (const height of [
        Math.round(width * 1.35),
        Math.round(width * 0.65),
      ]) {
        await page.setViewportSize({ width, height })
        const result = await page.evaluate(() => {
          const missing = [
            ...document.querySelectorAll('button,input,textarea,select'),
          ]
            .filter(
              (el) =>
                el.getClientRects().length &&
                !el.textContent?.trim() &&
                !el.title &&
                !el.labels?.length &&
                !el.getAttribute('aria-label') &&
                !el.getAttribute('aria-labelledby'),
            )
            .map(
              (el) =>
                el.tagName +
                '.' +
                el.className +
                ':' +
                (el.placeholder ||
                  el.querySelector('svg')?.getAttribute('class') ||
                  el.outerHTML.slice(0, 100)),
            )
          const q = document
              .querySelector('.quick-toggle')
              ?.getBoundingClientRect(),
            nav = document.querySelector('.bottom-nav')?.getBoundingClientRect()
          return {
            wide: document.documentElement.scrollWidth - innerWidth,
            overlap: !!(
              q &&
              nav?.height &&
              q.bottom > nav.top &&
              q.top < nav.bottom &&
              q.left < nav.right &&
              q.right > nav.left
            ),
            missing,
          }
        })
        checks++
        for (const c of result.missing) unnamed.add(id + ' ' + c)
        if (result.wide || result.overlap)
          issues.add(
            id + ' ' + width + ' ' + result.wide + ' ' + result.overlap,
          )
      }
  }
  console.log(
    'views',
    checks,
    'issues',
    JSON.stringify([...issues].slice(0, 20)),
    'unnamed',
    JSON.stringify([...unnamed].slice(0, 16)),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  const design = page.locator('.preferences')
  await design.getByText('Design', { exact: true }).click()
  for (const mode of ['Hell', 'Dunkel']) {
    await button(mode).click()
    for (const theme of [
      'Salbeigrün',
      'Pastellblau',
      'Rosé',
      'Sand und Beige',
      'Neutrales Grau',
      'Pastell-Lila',
    ]) {
      await button(theme).click()
      const actual = await page.evaluate(() => [
        document.documentElement.dataset.theme,
        document.documentElement.dataset.mode,
      ])
      assert.deepEqual(actual, [theme, mode === 'Hell' ? 'light' : 'dark'])
      const contrast = await page.evaluate(() => {
        const ctx = document
          .createElement('canvas')
          .getContext('2d', { willReadFrequently: true })
        function luminance(color) {
          ctx.fillStyle = color
          ctx.fillRect(0, 0, 1, 1)
          const rgb = Array.from(ctx.getImageData(0, 0, 1, 1).data)
            .slice(0, 3)
            .map((v) => Number(v) / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            )
          return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
        }
        const ratios = [
          '.global-tools button',
          '.preferences',
          '.preferences .note-tools button[aria-pressed=true]',
          '.trash input[type=search]',
        ].map((sel) => {
          const el = document.querySelector(sel)
          const fg = luminance(getComputedStyle(el).color)
          let bg = el
          while (
            bg.parentElement &&
            getComputedStyle(bg).backgroundColor === 'rgba(0, 0, 0, 0)'
          )
            bg = bg.parentElement
          const back = luminance(getComputedStyle(bg).backgroundColor)
          return (Math.max(fg, back) + 0.05) / (Math.min(fg, back) + 0.05)
        })
        const field = document.querySelector('.trash input[type=search]')
        const style = getComputedStyle(field)
        const surface = luminance(style.backgroundColor)
        for (const color of [
          style.borderTopColor,
          getComputedStyle(field, '::placeholder').color,
        ]) {
          const ink = luminance(color)
          ratios.push(
            (Math.max(ink, surface) + 0.05) / (Math.min(ink, surface) + 0.05),
          )
        }
        const root = getComputedStyle(document.documentElement)
        const token = (k) => luminance(root.getPropertyValue('--' + k).trim())
        for (const [text, background] of [
          ['ink', 'paper'],
          ['hint', 'paper'],
          ['axis', 'surface'],
          ['chart', 'surface'],
          ['ink', 'soft'],
          ['on-accent', 'accent'],
          ['error', 'surface'],
          ['success', 'surface'],
        ]) {
          const a = token(text),
            b = token(background)
          ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
        }
        return ratios
      })
      if (contrast.some((c, i) => c < (i === 4 ? 3 : 4.5)))
        issues.add(theme + ' ' + mode + ' ' + contrast.map((c) => c.toFixed(2)))
    }
  }
  console.log('12 design combinations')
  for (const width of sizes) {
    await page.setViewportSize({ width, height: width < 768 ? 660 : 860 })
    if (await button('Mehr').isVisible()) {
      await button('Mehr').click()
      await page.locator('.mobile-menu').waitFor()
      await page.locator('.mobile-menu .icon-button').click()
    }
    await button('Schnellaktionen').click()
    await page.locator('.quick').getByText('Aufgabe', { exact: true }).click()
    const modal = page.locator('.modal')
    await modal.locator('.reminder summary').click()
    assert.ok(await modal.evaluate((e) => e.contains(document.activeElement)))
    if (await modal.evaluate((e) => e.scrollWidth - e.clientWidth > 1))
      issues.add('dialog ' + width)
    await page.keyboard.press('Escape')
    await modal.waitFor({ state: 'hidden' })
    await page.keyboard.press('Control+k')
    const search = page.getByRole('dialog', { name: 'Einträge suchen' })
    await search.getByLabel('Globale Suche').waitFor()
    await page.keyboard.press('Tab')
    assert.ok(await search.evaluate((d) => d.contains(document.activeElement)))
    await page.keyboard.press('Shift+Tab')
    assert.ok(
      await search
        .getByLabel('Globale Suche')
        .evaluate((e) => e === document.activeElement),
    )
    await page.keyboard.press('Escape')
    await search.waitFor({ state: 'hidden' })
  }
  console.log('dialog checks', JSON.stringify([...issues].slice(0, 20)))
  assert.equal(issues.size, 0)
  assert.equal(unnamed.size, 0)
} finally {
  await browser.close()
}
