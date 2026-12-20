import { weekStart } from '../game/week'
import { api } from '../net/api'
import { el, nickname, bestKey, show } from './menu'
import { save, read, pilot } from '../utils/storage'
import type { Run } from '../game/run'
import { today, type RankedMode as Mode } from '../game/rng'
let weekly = false
const weekKey = () => 'week:' + weekStart(today())
type Row = { linked?: boolean; id: string; name: string; score: number; survivalMs: number }
export let boardMode: Mode = 'daily'
let submission = 0,
  request = 0
function localRows(key: string): Row[] {
  try {
    const value = JSON.parse(read('runs:' + key, '[]'))
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}
export async function submit(run: Run) {
  if (run.sprint) return
  const token = ++submission
  const { date, score, mode, best, ticks } = run
  const key = bestKey(mode, date)
  const name = nickname.value.trim() || 'Pilot'
  const survivalMs = Math.ceil((ticks * 1000) / 60)
  const keys = mode === 'endless' ? [key, weekKey()] : [key]
  for (const key of keys) {
    const recent = localRows(key)
    recent.push({ id: String(Date.now()), name, score, survivalMs })
    save('runs:' + key, JSON.stringify(recent.sort((a, b) => b.score - a.score).slice(0, 10)))
    if (key.startsWith('week:')) save(key, String(recent[0].score))
  }
  const rank = el('rank')
  rank.classList.remove('ranked')
  rank.textContent = 'Checking rank…'
  try {
    const result = await api<{ id: string; rank: number }>('submit-score', {
      pilot,
      name,
      score,
      mode,
      dailyDate: mode === 'daily' ? date : null,
      maxCombo: best,
      survivalMs,
    })
    for (const key of keys)
      if (score >= Number(read('posted:' + key))) {
        save('posted:' + key, String(score))
        save('id' + key, result.id)
      }
    if (!el('board').hidden && boardMode === mode) void load(mode, weekly)
    if (token !== submission) return
    rank.classList.add('ranked')
    rank.textContent = 'Global rank #' + result.rank
  } catch (error) {
    if (token !== submission) return
    const code = error instanceof Error ? error.message : ''
    rank.textContent =
      code === '400'
        ? 'Check nickname or Daily date'
        : code === '429'
          ? 'Submission limit · Score kept locally'
          : 'Offline · Score kept locally'
  }
}
function renderRows(rows: Row[], mine: string, local: boolean) {
  const list = el('rows')
  list.replaceChildren()
  show('columns', rows.length > 0)
  show('noScores', !rows.length)
  el('emptyTitle').textContent = local ? 'No runs saved here' : 'Be first on the board'
  el('emptyHint').textContent = local
    ? 'Play a run here or refresh to reconnect.'
    : 'Finish a run to post the first score.'
  let place = 0
  for (const [index, row] of rows.entries()) {
    if (!index || rows[index - 1].score !== row.score) place = index + 1
    const li = document.createElement('li')
    if (place <= 3) li.dataset.place = String(place)
    const own = row.id === mine
    if (own) li.className = 'mine'
    const seconds = Math.floor(row.survivalMs / 1000)
    for (const value of [
      '#' + place,
      row.name + (row.linked ? ' ✓' : '') + (own ? ' · You' : ''),
      Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'),
      row.score.toLocaleString('en-US'),
    ]) {
      const cell = document.createElement('span')
      cell.textContent = value
      li.append(cell)
    }
    list.append(li)
  }
  list.scrollTop = 0
}
export async function load(mode: Mode, week = false) {
  weekly = week
  boardMode = mode
  const token = ++request,
    daily = mode === 'daily',
    key = week ? weekKey() : bestKey(mode, today())
  const best = Number(read(key))
  let posted = read('posted:' + key)
  el('today').ariaPressed = String(daily)
  el('week').ariaPressed = String(week)
  el('all').ariaPressed = String(!daily && !week)
  el('boardPlay').textContent = daily ? 'Play Daily' : 'Play Endless'
  el('boardBest').textContent = best ? best.toLocaleString('en-US') : '—'
  el('boardRank').textContent = '—'
  const status = el('boardStatus')
  status.textContent = 'Loading scores…'
  el('rows').replaceChildren()
  show('columns', false)
  show('noScores', false)
  try {
    if (pilot) {
      const record = await api<{ id?: string; score?: number }>('account', {
        action: 'record',
        mode,
        week,
        code: pilot,
      }).catch(() => null)
      if (token !== request) return
      if (record?.id && record.score !== undefined) {
        save('id' + key, record.id)
        save('posted:' + key, String(record.score))
        posted = String(record.score)
        if (record.score > best) el('boardBest').textContent = record.score.toLocaleString('en-US')
      }
    }
    const { rows, rank } = await api<{ rows: Row[]; rank?: number }>(
      'leaderboard?mode=' +
        mode +
        '&scope=' +
        (week ? 'week' : daily ? 'today' : 'alltime') +
        (posted ? '&score=' + posted : ''),
    )
    if (token !== request) return
    status.textContent = week ? 'Global · Endless since Monday UTC' : 'Global · Top 50 runs'
    if (rank && posted) el('boardRank').textContent = '#' + rank.toLocaleString('en-US')
    renderRows(rows, read('id' + key), false)
  } catch {
    if (token !== request) return
    status.textContent = 'Offline · This device'
    renderRows(localRows(key), '', true)
  }
}
el('today').onclick = () => load('daily')
el('all').onclick = () => load('endless')
el('reloadBoard').onclick = () => load(boardMode, weekly)
el('week').onclick = () => load('endless', true)
