import { levelUp } from '../audio/synth'
import { bonus, finish, missions, profile, skins, playerLevel, threshold } from '../game/progress'
import { today } from '../game/rng'
import type { Run } from '../game/run'
import { read, save } from '../utils/storage'
import { el, show } from './menu'
import { setOrb } from '../render/scene'

const ordered = [...skins].sort((a, b) => a.xp - b.xp)
const dialog = el('missions') as HTMLDialogElement
let player = profile(read('progress'), today())
function persist() {
  save('progress', JSON.stringify(player))
}
function nextReward() {
  const next = ordered.find((s) => s.xp > player.xp)
  return next ? next.xp - player.xp + ' XP to ' + next.name : 'All balls unlocked'
}
function update() {
  setOrb(skins[player.skin])
  const level = playerLevel(player.xp)
  const base = threshold(level),
    next = threshold(level + 1)
  el('levelBadge').textContent = 'LV ' + level
  el('missionTitle').textContent = 'Level ' + level
  el('owned').textContent = skins.filter((s) => s.xp <= player.xp).length + '/' + skins.length
  const bar = el('levelBar') as HTMLProgressElement
  bar.max = next - base
  bar.value = player.xp - base
  el('toLevel').textContent =
    (next - player.xp).toLocaleString('en-US') + ' XP to level ' + (level + 1)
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
  ordered.forEach((skin, index) => {
    const i = skins.indexOf(skin)
    const button = document.createElement('button')
    button.style.setProperty('--skin', skin.color)
    button.textContent = skin.name
    if (skin.mark) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('viewBox', '0 0 100 100')
      svg.setAttribute('aria-hidden', 'true')
      const polygon = document.createElementNS(svg.namespaceURI!, 'polygon')
      polygon.setAttribute('points', skin.mark)
      svg.append(polygon)
      button.prepend(svg)
    }
    button.disabled = player.xp < skin.xp
    button.ariaPressed = String(i === player.skin)
    const cost = document.createElement('span')
    cost.textContent = button.disabled
      ? skin.mark
        ? 'Level ' + playerLevel(skin.xp)
        : skin.xp + ' XP'
      : player.skin === i
        ? 'Equipped'
        : 'Equip'
    button.append(cost)
    button.onclick = () => {
      player.skin = i
      persist()
      update()
      el('colors').children[index].scrollIntoView({ block: 'nearest' })
      ;(el('colors').children[index] as HTMLButtonElement).focus()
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
  const { gained, unlocked, completed, promoted } = finish(player, run)
  persist()
  update()
  el('gain').textContent = '+' + gained + ' XP'
  const level = playerLevel(player.xp)
  const ratio = (player.xp - threshold(level)) / (threshold(level + 1) - threshold(level))
  el('reward').style.setProperty('--earned', ratio * 100 + '%')
  if (promoted) levelUp()
  const message = unlocked.length
    ? unlocked.length === 1
      ? unlocked[0].name + ' unlocked'
      : unlocked.length + ' new balls'
    : completed
      ? completed + ' mission' + (completed === 1 ? '' : 's') + ' complete'
      : nextReward()
  el('rewardText').textContent = (promoted ? 'Level ' + level + ' · ' : '') + message
  el('reward').classList.toggle('promoted', promoted)
}
function tab(balls: boolean) {
  show('collection', balls)
  show('missionList', !balls)
  el('showBalls').ariaPressed = String(balls)
  el('showGoals').ariaPressed = String(!balls)
  dialog.scrollTop = 0
}
export function initMissions() {
  update()
  el('missionInfo').textContent =
    'All modes count. Each goal earns ' + bonus + ' XP. Resets at midnight UTC.'
  el('showBalls').onclick = () => tab(true)
  el('showGoals').onclick = () => tab(false)
  for (const id of ['openGoals', 'reward'])
    el(id).onclick = () => {
      refreshDay()
      tab(id === 'reward')
      dialog.showModal()
    }
  el('dismiss').onclick = () => dialog.close()
  setInterval(refreshDay, 10000)
}
