import { chromium } from 'playwright'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 4199 } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  let offline = false
  await page.route('**/api/**', (route) => {
    if (offline) return route.fulfill({ headers: { 'X-Offline': '1' }, json: {} })
    const rows = route.request().url().includes('mode=daily')
      ? []
      : [
          { id: 'a', score: 500, name: 'Pilot A', survivalMs: 9000 },
          { id: 'b', score: 500, name: 'Pilot B', survivalMs: 9900 },
          { id: 'c', score: 100, name: 'Pilot C', survivalMs: 3500 },
        ]
    return route.fulfill({ json: { rank: 1, id: 'test', rows } })
  })
  await page.addInitScript(() => localStorage.setItem('gft:mode', 'sprint'))
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#endless[aria-pressed=true]')
  await page.waitForTimeout(400)
  await page.screenshot({ path: '/tmp/tunnel.png' })
  for (const [width, height] of [
    [320, 568],
    [1024, 620],
    [740, 360],
    [390, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(140)
    await page.screenshot({ path: '/tmp/test' + width + '.png' })
  }
  await page.click('#openGoals')
  if ((await page.locator('#goals progress').count()) !== 3) throw Error('Missing missions')
  await page.click('#dismiss')
  await page.click('#leaders')
  await page.waitForSelector('#rows li')
  const ranks = await page.locator('#rows li span:first-child').allTextContents()
  if (ranks.join() !== '#1,#1,#3') throw Error('Tie ranking')
  await page.click('#today')
  await page.waitForSelector('#emptyTitle')
  offline = true
  await page.click('#reloadBoard')
  await page.getByText('Offline · This device').waitFor()
  offline = false
  await page.click('#back')
  await page.click('#daily')
  await page.click('#accountButton')
  await page.waitForSelector('#register')
  await page.getByRole('button', { name: 'Play as guest' }).click()
  await page.waitForSelector('#hud')
  await page.keyboard.press('Space')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.click('#paused')
  await page.keyboard.press('Space')
  await page.waitForSelector('#retry', { timeout: 45000 })
  await page.waitForSelector('#save[href]')
  const size = await page.evaluate(async () => {
    const image = new Image()
    image.src = document.querySelector('#save').href
    await image.decode()
    return [image.width, image.height].join('x')
  })
  if (size !== '1200x630') throw Error(size)
  await page.click('#reward')
  const earned = await page.innerText('#xp')
  if (!parseInt(earned)) throw Error('Missing run XP')
  await page.click('#dismiss')
  await page.click('#retry')
  await page.waitForSelector('#hud')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.reload()
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('#play')
  await page.waitForSelector('#endless[aria-pressed=true]')
  await page.click('#openGoals')
  if ((await page.innerText('#xp')) !== earned) throw Error('XP lost on reload')
  // Run a whole Sprint using controlled 100 ms frames and capture the platform share payload.
  const sprint = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  })
  sprint.on('pageerror', (e) => errors.push(e.message))
  await sprint.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    let simulated = 0
    window.requestAnimationFrame = (callback) => request(() => callback((simulated += 100)))
    Object.defineProperty(navigator, 'share', {
      value: async (data) => {
        window.shared = data.text
      },
    })
  })
  await sprint.goto(server.resolvedUrls.local[0] + '?sprint=500')
  await sprint.waitForSelector('#sprint[aria-pressed=true]')
  await sprint.tap('#play')
  await sprint.waitForSelector('#retry', { timeout: 45000 })
  await sprint.tap('#share')
  const target = await sprint.evaluate(() =>
    new URL(window.shared.split(' ').pop()).searchParams.get('sprint'),
  )
  if (target !== (await sprint.evaluate(() => localStorage.getItem('gft:sprint'))))
    throw Error('Wrong Sprint score in link')
  await sprint.tap('#retry')
  await sprint.getByText('RACE YOUR GHOST').waitFor({ timeout: 3000 })
  await sprint.close()
  if (errors.length) throw Error(errors.join('\n'))
  console.log('Browser OK')
} finally {
  await browser.close()
  server.httpServer.close()
}
