import { challengeTarget } from '../game/sprint'
import './style.css'
import { read, save } from '../utils/storage'
import { numberOfDay, today, type Mode } from '../game/rng'
import { quality, query } from '../render/quality'
import { mute, muted, volume, musicVolume } from '../audio/synth'
export const el = (id: string) => document.getElementById(id)!
export const show = (id: string, visible: boolean) => (el(id).hidden = !visible)
export const bestKey = (mode: Mode, date: string) => (mode === 'daily' ? date : mode)
export const challenge = challengeTarget(query.get('sprint'))
const savedMode = read('mode')
export let mode: Mode =
  challenge !== null || savedMode === 'sprint'
    ? 'sprint'
    : savedMode === 'daily'
      ? 'daily'
      : 'endless'
export let ghostEnabled = read('ghostEnabled', 'true') === 'true'
el('ghostSwitch').onclick = () => {
  ghostEnabled = !ghostEnabled
  save('ghostEnabled', String(ghostEnabled))
  refresh()
}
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
  const sprint = mode === 'sprint'
  el('sprint').ariaPressed = String(sprint)
  show('leaders', !sprint)
  show('ghostSwitch', sprint)
  el('ghostSwitch').ariaPressed = String(ghostEnabled)
  el('ghostSwitch').textContent = 'Ghost ' + (ghostEnabled ? 'on' : 'off')
  show('reset', mode !== 'endless')
  el('reset').textContent = sprint
    ? challenge === null
      ? '30 seconds · Hits cost up to 100 pts'
      : 'Beat ' + challenge.toLocaleString('en-US') + ' pts in 30 seconds'
    : 'Resets in ' + left
  el('hint').textContent = sprint
    ? 'Tap to flip · Gold at 4,000 pts'
    : 'Tap or press any key to flip gravity'
}
export function selectMode(choice: Mode) {
  mode = choice
  save('mode', mode)
  refresh()
}
for (const choice of ['daily', 'endless', 'sprint'] as const)
  el(choice).onclick = () => selectMode(choice)
setInterval(() => {
  if (!el('menu').hidden) refresh()
}, 1000)
refresh()

const slider = el('musicVolume') as HTMLInputElement
slider.value = String(musicVolume)
function showVolume() {
  el('volumeLabel').textContent = slider.value === '0' ? 'Off' : slider.value + '%'
}
slider.oninput = () => {
  volume(Number(slider.value))
  showVolume()
}
showVolume()
