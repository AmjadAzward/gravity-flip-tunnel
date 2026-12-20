import { boosts, feverDuration, powerAt } from '../game/boosts'
import { sprintTicks } from '../game/sprint'
import { Run, fullCharge } from '../game/run'
import { tone } from '../audio/synth'
import { el, reduced, show, challenge } from './menu'

const digits = new Intl.NumberFormat('en-US')
let expires = 0,
  celebrated = false
function announce(run: Run, message: string, color: string) {
  const label = el('moment')
  label.dataset.side = run.y > 0 ? 'bottom' : 'top'
  label.textContent = message
  label.style.color = color
  expires = run.ticks + 43
  if (!reduced())
    label.animate(
      [{ transform: 'scale(.85)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }],
      210,
    )
}
export function feedback(run: Run, record: number) {
  if (run.ticks === 1) {
    celebrated = false
    expires = 0
    el('moment').textContent = ''
    show('clockBar', !!run.sprint)
    if (run.sprint) announce(run, run.sprint.ghost ? 'RACE YOUR GHOST' : '30s SPRINT', '#fdb0ff')
  }
  if (run.ticks === expires) el('moment').textContent = ''
  if (run.event || run.ticks === 1) {
    el('charge').style.width = (run.charge / fullCharge) * 100 + '%'
    el('shield').textContent = run.shield
      ? 'SHIELD READY'
      : 'SHIELD  ' + run.charge + ' / ' + fullCharge
  }
  if (run.sprint && run.ticks % 60 === 0 && run.ticks >= sprintTicks - 180 && !run.finished)
    tone(770, 770, 0.12)
  if (run.event || run.ticks % 6 === 1) {
    const status = el('boost')
    const fever = run.fever
      ? 'FEVER ' + Math.ceil(run.fever / 60) + 's'
      : 'Fever ' + (run.streak % 10) + ' / 10'
    status.textContent =
      fever +
      (run.power ? ' · ' + boosts[run.power] + ' ' + Math.ceil(run.remaining / 60) + 's' : '')
    status.classList.toggle('hot', run.fever > 0)
  }
  if (run.fever === feverDuration) {
    announce(run, 'FEVER +25 XP', '#ffaeff')
    tone(360, 1450, 0.45)
  } else if (run.event === 1 && powerAt(run.pickup, !!run.sprint)) {
    announce(run, boosts[run.power].toUpperCase(), '#7dffdf')
    tone(390, 1120, 0.35)
  } else if (run.event === 5) {
    announce(run, 'PHASE THROUGH', '#66ffac')
  } else if (run.event === 4 && run.sprint) {
    announce(run, 'HIT −' + run.sprint.lost, '#ff849e')
    tone(170, 55, 0.18)
  } else if (run.event === 3) {
    announce(run, 'SHIELD SAVE', '#6fffc7')
    tone(850, 75, 0.4, 0.14)
  } else if (run.event) {
    if (run.shield && el('meter').dataset.ready !== 'true') {
      announce(run, 'SHIELD UP', '#6fffc7')
      tone(440, 1760, 0.4)
    } else {
      announce(
        run,
        run.event === 2 ? 'CLOSE CALL' : 'ORB +50',
        run.event === 2 ? '#ff9bef' : '#ffe06b',
      )
      tone(240 * run.combo, 330 * run.combo)
    }
  }
  if (run.event || run.ticks === 1) el('meter').dataset.ready = String(run.shield)
  if (!run.sprint && record > 0 && !celebrated && run.score > record && run.ticks >= expires) {
    celebrated = true
    announce(run, 'NEW BEST', '#ffe06b')
    tone(660, 1320, 0.36)
  }
  if (run.ticks % 4 === 1 || run.event) {
    el('points').textContent = digits.format(run.score)
    el('points').classList.toggle('long', run.score >= 1000000)
    el('combo').textContent = '×' + run.combo
    el('combo').classList.toggle('maxed', run.combo === 5)
    if (run.sprint) {
      const left = sprintTicks - run.ticks
      const goal = challenge ?? record
      el('stats').textContent =
        Math.ceil(left / 60) +
        's left · ' +
        (goal
          ? run.score > goal
            ? 'Ahead by ' + digits.format(run.score - goal)
            : digits.format(goal - run.score + 1) + ' to win'
          : 'Gold 4,000')
      el('remaining').style.transform = 'scaleX(' + left / sprintTicks + ')'
      el('clockBar').classList.toggle('urgent', left <= 300)
      return
    }
    el('stats').textContent =
      Math.floor(run.ticks / 60) +
      's  ·  ' +
      (record > 0 && run.score <= record
        ? digits.format(record - run.score + 1) + ' to beat best'
        : 'Best ' + digits.format(run.score))
  }
}
