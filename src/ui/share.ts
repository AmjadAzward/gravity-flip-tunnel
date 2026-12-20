import { numberOfDay } from '../game/rng'
import type { Run } from '../game/run'
import { el } from './menu'
import { artwork } from './artwork'
let url = ''
export function card(run: Run) {
  const daily = run.mode === 'daily',
    number = numberOfDay(run.date)
  const title = daily ? 'Daily #' + number : 'Endless'
  const score = run.score.toLocaleString('en-US'),
    time = Math.floor(run.ticks / 60) + 's'
  el('result').textContent = score + ' pts'
  el('summary').textContent = title + ' · ' + time + ' · Best combo ×' + run.best
  const text =
    'Gravity Flip Tunnel ' +
    (daily ? '#' + number : title) +
    ' — ' +
    score +
    ' pts, ' +
    time +
    ' ⚡ Beat me: ' +
    (import.meta.env.VITE_SITE_URL || location.origin)
  const link = el('save') as HTMLAnchorElement
  link.removeAttribute('href')
  let file: File | undefined
  artwork(score, title + '   /   ' + time + '   /   ×' + run.best).toBlob((blob) => {
    if (!blob) return
    URL.revokeObjectURL(url)
    link.href = url = URL.createObjectURL(blob)
    file = new File([blob], 'gravity-flip.png', { type: 'image/png' })
  })
  const share = el('share')
  share.textContent = 'Share'
  share.onclick = async () => {
    try {
      if (navigator.share) {
        const files = file ? [file] : []
        await navigator.share(
          files.length && navigator.canShare?.({ files }) ? { text, files } : { text },
        )
      } else {
        await navigator.clipboard.writeText(text)
        share.textContent = 'Copied!'
        setTimeout(() => (share.textContent = 'Share'), 1700)
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        prompt('Copy your score', text)
    }
  }
}
