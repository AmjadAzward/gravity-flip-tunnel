import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4312 } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/api/**', (route) =>
    route.fulfill({
      json: {
        rows: Array.from({ length: 50 }, (_, i) => ({
          id: String(i),
          name: 'Long player name',
          score: 10000 - i,
          survivalMs: 123000,
        })),
        rank: 1,
        id: '0',
      },
    }),
  )
  await page.goto(server.resolvedUrls.local[0])
  await page.tap('#daily')
  const sizes = [
    [320, 480],
    [320, 568],
    [568, 320],
    [667, 375],
    [844, 390],
    [390, 844],
    [740, 510],
    [768, 1024],
    [1024, 768],
    [430, 932],
  ]
  async function check(selector) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
      const bounds = await page.evaluate((selector) => {
        const panel = document.querySelector(selector)
        const rect = panel.getBoundingClientRect()
        if (selector === '.launch') {
          const letters = document.querySelectorAll('.tunnel-title g path')
          const title = document.querySelector('.tunnel-title').getBoundingClientRect()
          if (letters.length !== 6) throw Error('Incomplete TUNNEL title')
          for (const letter of letters) {
            const box = letter.getBoundingClientRect()
            if (
              box.width < 5 ||
              box.height < 6 ||
              box.left < Math.max(0, title.left) ||
              box.right > Math.min(innerWidth, title.right) ||
              box.top < 0 ||
              box.bottom > rect.bottom
            )
              throw Error('Clipped title at ' + innerWidth + '×' + innerHeight)
          }
        }
        return {
          width: innerWidth,
          canvas: document.querySelector('canvas').clientWidth,
          canvasHeight: document.querySelector('canvas').clientHeight,
          inside:
            rect.left >= -1 &&
            rect.right <= innerWidth + 1 &&
            rect.top >= -1 &&
            rect.bottom <= innerHeight + 1,
          overflow: panel.scrollWidth - panel.clientWidth,
        }
      }, selector)
      assert.deepEqual(
        bounds,
        { width, canvas: width, canvasHeight: height, inside: true, overflow: 0 },
        selector + ' ' + width + 'x' + height,
      )
    }
  }
  await check('.launch')
  await page.tap('#openGoals')
  await check('#missions')
  await page.tap('#showProfile')
  await check('#missions')
  await page.tap('#dismiss')
  await page.tap('#settings')
  await check('#options')
  await page.fill('#nickname', 'Mobile check')
  await page.keyboard.press('Enter')
  await page.tap('#styleTab')
  await check('#options')
  await page.tap('#zones button:nth-child(2)')
  assert.equal(await page.evaluate(() => localStorage.getItem('gft:zones')), '1')
  assert.equal(await page.isDisabled('#trails button:last-child'), true)
  await page.tap('#close')
  await page.tap('#leaders')
  await page.waitForSelector('#rows li')
  await check('#board')
  await page.tap('#boardPlay')
  await page.waitForSelector('#points')
  await page.tap('#pauseGame')
  await page.waitForSelector('#paused')
  assert.equal(await page.isVisible('#pauseGame'), false)
  await page.tap('#paused')
  await page.waitForSelector('#pauseGame')
  await page.touchscreen.tap(200, 300)
  await page.tap('#replay', { timeout: 45000 })
  await page.waitForSelector('#retry')
  await check('#card')
  const session = await page.context().newCDPSession(page)
  await page.setViewportSize({ width: 375, height: 812 })
  for (const scale of [1.5, 2, 1]) {
    await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: scale })
    await page.waitForFunction((scale) => Math.abs(visualViewport.scale - scale) < 0.01, scale)
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
    const clipped = await page.evaluate(() => {
      const v = visualViewport
      return ['card', 'retry', 'share', 'save', 'home'].filter((id) => {
        const rect = document.getElementById(id).getBoundingClientRect()
        return (
          rect.left < v.offsetLeft - 1 ||
          rect.top < v.offsetTop - 1 ||
          rect.right > v.offsetLeft + v.width + 1 ||
          rect.bottom > v.offsetTop + v.height + 1
        )
      })
    })
    assert.deepEqual(clipped, [], 'Controls outside visible screen at ' + scale + 'x')
  }
  await page.tap('#retry')
  await page.waitForSelector('#hud')
  assert.deepEqual(errors, [])
  console.log('Mobile rotation and touch checks passed')
} finally {
  await browser.close()
  server.httpServer.close()
}
