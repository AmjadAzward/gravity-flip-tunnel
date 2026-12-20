import { bonus, finish, missions, profile, skins } from '../game/progress'
import { today } from '../game/rng'
import type { Run } from '../game/run'
import { read, save } from '../utils/storage'
import { el } from './menu'
import { setOrb } from '../render/scene'

const dialog = el('missions') as HTMLDialogElement
let player = profile(read('progress'), today())
function persist() {
  save('progress', JSON.stringify(player))
}
function nextReward() {
  const next = skins.find((s) => s.xp > player.xp)
  return next ? next.xp - player.xp + ' XP to ' + next.name : 'All colors unlocked'
}
function update() {
  setOrb(skins[player.skin].color)
  const list = el('goals')
  list.replaceChildren()
  let done = 0
  missions(player.day).forEach((m, i) => {
    const value = player.counts[i],
      complete = value >= m.goal
    if (complete) done++
    const row = document.createElement('div')
    const name = document.createElement('span')
    name.textContent = m.title
    const amount = document.createElement('b')
    amount.textContent = complete
      ? 'Done'
      : m.timed
        ? Math.floor(value / 60) + ' / ' + m.goal / 60 + 's'
        : value + ' / ' + m.goal
    const bar = document.createElement('progress')
    bar.max = m.goal
    bar.value = value
    bar.ariaLabel = m.title
    row.classList.toggle('complete', complete)
    row.append(name, amount, bar)
    list.append(row)
  })
  el('goalCount').textContent = done + '/3'
  el('xp').textContent = player.xp.toLocaleString('en-US') + ' XP'
  el('next').textContent = nextReward()
  el('colors').replaceChildren()
  skins.forEach((skin, i) => {
    const button = document.createElement('button')
    button.style.setProperty('--skin', skin.color)
    button.textContent = skin.name
    button.disabled = player.xp < skin.xp
    button.ariaPressed = String(i === player.skin)
    const cost = document.createElement('span')
    cost.textContent = button.disabled ? skin.xp + ' XP' : player.skin === i ? 'Equipped' : 'Equip'
    button.append(cost)
    button.onclick = () => {
      player.skin = i
      persist()
      update()
      el('colors').children[i].scrollIntoView({ block: 'nearest' })
      ;(el('colors').children[i] as HTMLButtonElement).focus()
    }
    el('colors').append(button)
  })
}
function refreshDay() {
  if (player.day !== today()) {
    player = profile(JSON.stringify(player), today())
    update()
  }
}
export function reward(run: Run) {
  refreshDay()
  const { gained, unlocked, completed } = finish(player, run)
  persist()
  update()
  el('gain').textContent = '+' + gained + ' XP'
  el('rewardText').textContent = unlocked.length
    ? unlocked.map((s) => s.name).join(' + ') + ' unlocked'
    : completed
      ? completed + ' mission' + (completed === 1 ? '' : 's') + ' complete'
      : nextReward()
}
export function initMissions() {
  update()
  el('missionInfo').textContent =
    'Both modes count. Each goal earns ' + bonus + ' XP. Resets at midnight UTC.'
  for (const id of ['openGoals', 'reward'])
    el(id).onclick = () => {
      refreshDay()
      dialog.showModal()
    }
  el('dismiss').onclick = () => dialog.close()
  setInterval(refreshDay, 10000)
}
