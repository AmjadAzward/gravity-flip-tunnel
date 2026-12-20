import { numberOfDay } from '../game/rng'
import type { Run } from '../game/run'
import { el } from './menu'
import { artwork } from './artwork'
let url = ''
export function card(run: Run, record: number) {
  const daily = run.mode === 'daily',
    number = numberOfDay(run.date)
  const title = daily ? 'Daily #' + number : 'Endless'
  const score = run.score.toLocaleString('en-US'),
    time = Math.floor(run.ticks / 60) + 's'
  el('result').textContent = score
  el('result').style.fontSize = score.length > 7 ? 'min(30px,8.5vw)' : ''
  const gap = record - run.score + 1
  el('personal').textContent =
    run.score > record
      ? 'New personal best!'
      : gap.toLocaleString('en-US') + (gap === 1 ? ' point' : ' points') + ' to beat your best'
  el('summary').textContent = title + ' · Run complete'
  el('duration').textContent = time
  el('peak').textContent = '×' + run.best
  el('bestScore').textContent = Math.max(record, run.score).toLocaleString('en-US')
  el('bestScore').classList.toggle('long', Math.max(record, run.score) >= 1000000)
  el('orbs').textContent = String(run.orbs)
  el('dodges').textContent = String(run.closeCalls)
  el('saves').textContent = String(run.saves)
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
  el('shareLabel').textContent = 'Share'
  share.onclick = async () => {
    try {
      if (navigator.share) {
        const files = file ? [file] : []
        await navigator.share(
          files.length && navigator.canShare?.({ files }) ? { text, files } : { text },
        )
      } else {
        await navigator.clipboard.writeText(text)
        el('shareLabel').textContent = 'Copied!'
        setTimeout(() => (el('shareLabel').textContent = 'Share'), 1700)
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        prompt('Copy your score', text)
    }
  }
}
