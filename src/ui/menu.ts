import './style.css'
import { read, save } from '../utils/storage'
import { numberOfDay, today, type Mode } from '../game/rng'
import { quality } from '../render/quality'
import { mute, muted } from '../audio/synth'
export const el = (id: string) => document.getElementById(id)!
export const show = (id: string, visible: boolean) => (el(id).hidden = !visible)
export const bestKey = (mode: Mode, date: string) => (mode === 'daily' ? date : mode)
export let mode: Mode = read('mode') === 'daily' ? 'daily' : 'endless'
export const nickname = el('nickname') as HTMLInputElement
nickname.value = read('name')
nickname.oninput = () => save('name', nickname.value)
const low = el('reduce') as HTMLInputElement
low.checked =
  read('reduce', String(matchMedia('(prefers-reduced-motion: reduce)').matches)) === 'true'
low.onchange = () => save('reduce', String(low.checked))
export const reduced = () => low.checked
const select = el('quality') as HTMLSelectElement
select.value = read('quality', 'Auto')
quality(select.value)
select.onchange = () => {
  save('quality', select.value)
  quality(select.value)
}
function sound() {
  el('mute').ariaLabel = muted ? 'Unmute' : 'Mute'
  el('sound').style.display = muted ? 'none' : ''
  el('silent').style.display = muted ? '' : 'none'
}
sound()
el('mute').onclick = () => {
  mute()
  sound()
}
export function refresh() {
  const date = today()
  el('dayLabel').textContent = 'Daily #' + numberOfDay(date)
  el('daily').ariaPressed = String(mode === 'daily')
  el('endless').ariaPressed = String(mode === 'endless')
  const left = new Date(86400000 - (Date.now() % 86400000)).toISOString().slice(11, 19)
  el('bestValue').textContent = Number(read(bestKey(mode, date), '0')).toLocaleString('en-US')
  show('reset', mode === 'daily')
  el('reset').textContent = 'Resets in ' + left
}
export function selectMode(choice: Mode) {
  mode = choice
  save('mode', mode)
  refresh()
}
for (const choice of ['daily', 'endless'] as const) el(choice).onclick = () => selectMode(choice)
setInterval(() => {
  if (!el('menu').hidden) refresh()
}, 1000)
refresh()
