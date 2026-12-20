import { customize } from './customize'
import { badges, career, record } from '../game/career'
import { levelUp } from '../audio/synth'
import { bonus, finish, missions, profile, skins, playerLevel, threshold } from '../game/progress'
import { today } from '../game/rng'
import type { Run } from '../game/run'
import { read, save } from '../utils/storage'
import { el, show, nickname } from './menu'
import { setOrb } from '../render/scene'

let stats = career(read('career'))
function profilePanel() {
  const panel = el('career')
  const title = document.createElement('h3')
  title.textContent = (nickname.value.trim() || 'Pilot') + ' · This device'
  const grid = document.createElement('div')
  for (const [label, value] of Object.entries(stats)) {
    const cell = document.createElement('span')
    const amount = document.createElement('b')
    amount.textContent = value.toLocaleString('en-US') + (label === 'longest' ? 's' : '')
    cell.append(amount, label)
    grid.append(cell)
  }
  const awards = document.createElement('div')
  awards.className = 'awards'
  for (const [name, goal, earned] of badges(stats)) {
    const cell = document.createElement('span')
    cell.classList.toggle('earned', earned)
    const badge = document.createElement('b')
    badge.textContent = (earned ? '✓ ' : '') + name
    cell.append(badge, goal)
    awards.append(cell)
  }
  const caption = document.createElement('h3')
  caption.textContent =
    'Badges · ' + badges(stats).filter((b) => b[2]).length + ' / ' + badges(stats).length
  panel.replaceChildren(title, grid, caption, awards)
}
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
  customize(level)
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
  const before = badges(stats)
  record(stats, run)
  save('career', JSON.stringify(stats))
  const earned = badges(stats).find((b, i) => b[2] && !before[i][2])
  const { gained, unlocked, completed, promoted } = finish(player, run)
  persist()
  update()
  el('gain').textContent = '+' + gained + ' XP'
  const level = playerLevel(player.xp)
  const ratio = (player.xp - threshold(level)) / (threshold(level + 1) - threshold(level))
  el('reward').style.setProperty('--earned', ratio * 100 + '%')
  if (promoted || unlocked.length) dispatchEvent(new Event('firstunlock'))
  if (promoted) levelUp()
  const message = unlocked.length
    ? unlocked.length === 1
      ? unlocked[0].name + ' unlocked'
      : unlocked.length + ' new balls'
    : completed
      ? completed + ' mission' + (completed === 1 ? '' : 's') + ' complete'
      : earned
        ? earned[0] + ' badge'
        : nextReward()
  el('rewardText').textContent = (promoted ? 'Level ' + level + ' · ' : '') + message
  el('reward').classList.toggle('promoted', promoted)
}
const panels = { showGoals: 'missionList', showBalls: 'collection', showProfile: 'career' }
function tab(selected: string) {
  if (selected === 'showProfile') profilePanel()
  for (const [id, panel] of Object.entries(panels)) {
    show(panel, selected === id)
    el(id).ariaPressed = String(selected === id)
  }
  dialog.scrollTop = 0
}
export function initMissions() {
  addEventListener('cloudloaded', () => {
    stats = career(read('career'))
    player = profile(read('progress'), today())
    if (document.activeElement !== nickname) nickname.value = read('name')
    update()
    if (el('showProfile').ariaPressed === 'true') profilePanel()
  })
  update()
  el('missionInfo').textContent =
    'All modes count. Each goal earns ' + bonus + ' XP. Resets at midnight UTC.'
  for (const id of Object.keys(panels)) el(id).onclick = () => tab(id)
  for (const id of ['openGoals', 'reward'])
    el(id).onclick = () => {
      refreshDay()
      tab(id === 'reward' ? 'showBalls' : 'showGoals')
      dialog.showModal()
    }
  el('dismiss').onclick = () => dialog.close()
  setInterval(refreshDay, 10000)
}
