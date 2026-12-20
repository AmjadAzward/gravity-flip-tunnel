import { read, save } from '../utils/storage'
import { setStyle } from '../render/scene'
import { el, show, reduced } from './menu'

const zones = ['Neon', 'Magma', 'Abyss', 'Orbit']
const trails = ['Classic', 'Ember', 'Helix', 'Prism']
const levels = [1, 2, 3, 5]
function selection(key: string) {
  const index = Number(read(key))
  return Number.isInteger(index) && index >= 0 && index < 4 ? index : 0
}
let zone = selection('zones'),
  trail = selection('trails')
function tab(style: boolean) {
  show('general', !style)
  show('stylePanel', style)
  el('generalTab').ariaPressed = String(!style)
  el('styleTab').ariaPressed = String(style)
  el('trailHint').textContent =
    reduced() || (el('quality') as HTMLSelectElement).value === 'Low'
      ? 'Trails are hidden with reduced effects or low graphics.'
      : 'Level up to unlock trails. Low graphics hides trails.'
}
el('generalTab').onclick = () => tab(false)
el('styleTab').onclick = () => tab(true)
el('settings').addEventListener('click', () => tab(false))
export function customize(level: number) {
  if (level < levels[trail]) trail = 0
  setStyle(zone, trail)
  for (const id of ['zones', 'trails']) {
    const group = el(id)
    const isTrail = id === 'trails'
    group.replaceChildren()
    const names = isTrail ? trails : zones
    names.forEach((name, i) => {
      const button = document.createElement('button')
      button.textContent = name
      button.ariaPressed = String(i === (isTrail ? trail : zone))
      button.disabled = isTrail && level < levels[i]
      if (button.disabled) {
        const cost = document.createElement('small')
        cost.textContent = 'Lv ' + levels[i]
        button.append(cost)
      }
      button.onclick = () => {
        if (isTrail) trail = i
        else zone = i
        save(id, String(i))
        setStyle(zone, trail)
        for (const item of group.children) item.ariaPressed = String(item === button)
      }
      group.append(button)
    })
  }
}
