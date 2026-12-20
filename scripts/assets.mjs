import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { artwork } from '../src/ui/artwork.ts'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: artwork.toString() })
  for (const size of [0, 192, 512]) {
    const raw = await page.evaluate((size) => {
      const canvas = artwork()
      if (size) {
        canvas.width = canvas.height = size
        const c = canvas.getContext('2d')
        c.scale(size / 512, size / 512)
        c.fillStyle = '#100c31'
        c.fillRect(0, 0, 512, 512)
        c.translate(256, 256)
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = ['#7342ff', '#ff49df', '#54ffff'][i]
          c.lineWidth = 16
          c.beginPath()
          for (let j = 0; j <= 8; j++)
            c.lineTo(
              (222 - i * 40) * Math.cos((j * Math.PI) / 4),
              (222 - i * 40) * Math.sin((j * Math.PI) / 4),
            )
          c.stroke()
        }
        c.shadowColor = 'cyan'
        c.shadowBlur = size / 10
        c.fillStyle = 'white'
        c.beginPath()
        c.arc(0, 0, 72, 0, Math.PI * 2)
        c.fill()
      }
      return canvas.toDataURL().split(',')[1]
    }, size)
    writeFileSync(
      'public/' + (size ? 'icon-' + size : 'og-image') + '.png',
      Buffer.from(raw, 'base64'),
    )
  }
} finally {
  await browser.close()
}
