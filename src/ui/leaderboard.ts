import { api } from '../net/api'
import { el, nickname, bestKey } from './menu'
import { save, read } from '../utils/storage'
import type { Run } from '../game/run'
import { today, type Mode } from '../game/rng'
let submission = 0,
  request = 0
export async function submit(run: Run) {
  const token = ++submission
  const { date, score, mode, best, ticks } = run
  el('rank').classList.remove('ranked')
  el('rank').textContent = 'Checking rank…'
  try {
    const result = await api<{ id: string; rank: number }>('submit-score', {
      name: nickname.value.trim() || 'Pilot',
      score,
      mode,
      dailyDate: mode === 'daily' ? date : null,
      maxCombo: best,
      survivalMs: Math.ceil((ticks * 1000) / 60),
    })
    if (token !== submission) return
    save('id' + bestKey(mode, date), result.id)
    el('rank').classList.add('ranked')
    el('rank').textContent = 'Global rank #' + result.rank
  } catch (error) {
    if (token === submission)
      el('rank').textContent =
        error instanceof Error && error.message === '400'
          ? 'Check nickname or Daily date'
          : 'Leaderboard offline'
  }
}
type Row = { id: string; name: string; score: number; survivalMs: number }
export async function load(mode: Mode) {
  const token = ++request,
    daily = mode === 'daily'
  el('today').ariaPressed = String(daily)
  el('all').ariaPressed = String(!daily)
  const list = el('rows')
  list.textContent = 'Loading…'
  try {
    const { rows } = await api<{ rows: Row[] }>(
      'leaderboard?mode=' + mode + '&scope=' + (daily ? 'today' : 'alltime'),
    )
    if (token !== request) return
    list.textContent = rows.length ? '' : 'No runs yet'
    const mine = read('id' + bestKey(mode, today()))
    let place = 0
    for (const [index, row] of rows.entries()) {
      if (index === 0 || rows[index - 1].score !== row.score) place = index + 1
      const li = document.createElement('li')
      for (const value of [
        '#' + place,
        row.name,
        Math.floor(row.survivalMs / 1000) + 's',
        row.score.toLocaleString('en-US'),
      ]) {
        const cell = document.createElement('span')
        cell.textContent = value
        li.append(cell)
      }
      if (row.id === mine) li.className = 'mine'
      list.append(li)
    }
  } catch {
    if (token === request) list.textContent = 'Leaderboard offline'
  }
}
el('today').onclick = () => load('daily')
el('all').onclick = () => load('endless')
