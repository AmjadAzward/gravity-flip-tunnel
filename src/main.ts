import { initAccount, promptSave } from './ui/account'
import { course } from './game/sprint'
import { initMissions, reward } from './ui/missions'
import { feedback } from './ui/feedback'
import { load, submit, boardMode } from './ui/leaderboard'
import { card } from './ui/share'
import { Replay, pilot } from './game/replay'
import { query, resetSample, sample } from './render/quality'

import { Run } from './game/run'
import { render, resize } from './render/scene'

import { el, show, mode, reduced, refresh, bestKey, selectMode, ghostEnabled } from './ui/menu'
import { music, tone, unlock, stopMusic } from './audio/synth'
import { read, save } from './utils/storage'
const replay = new Replay(),
  clip = query.get('clip') === '1'
type State = 'leaderboard' | 'replay' | 'menu' | 'playing' | 'paused' | 'gameover'
let record = '0'
let state: State = 'menu',
  run = new Run(),
  last = 0,
  acc = 0
let dirty = true
addEventListener('resize', () => {
  dirty = true
})
const surface = document.querySelector('canvas')!
new ResizeObserver(() => {
  resize()
  dirty = true
}).observe(surface)
const viewport = window.visualViewport
// Pin overlays to the part of the layout actually visible after pinch, pan or keyboard changes.
function fitViewport() {
  const style = document.documentElement.style
  style.setProperty('--visible-width', (viewport?.width ?? innerWidth) + 'px')
  style.setProperty('--visible-height', (viewport?.height ?? innerHeight) + 'px')
  style.setProperty('--visible-left', (viewport?.offsetLeft ?? 0) + 'px')
  style.setProperty('--visible-top', (viewport?.offsetTop ?? 0) + 'px')
}
viewport?.addEventListener('resize', fitViewport)
viewport?.addEventListener('scroll', fitViewport)
addEventListener('resize', fitViewport)
addEventListener('pageshow', fitViewport)
fitViewport()
function enter(next: State) {
  dirty = true
  if (next !== 'playing') stopMusic()
  state = next
  show('accountButton', state === 'menu')
  if (state === 'gameover') promptSave()
  show('board', state === 'leaderboard')
  show('card', state === 'gameover')
  if (state === 'gameover') {
    fitViewport()
    el('card').scrollTop = 0
  }
  show('menu', state === 'menu')
  show('hud', state === 'playing' && !clip)
  show('replay', state === 'replay' && !clip)
  show('settings', state !== 'replay')
  show('pauseGame', state === 'playing')
  show('paused', state === 'paused')
  if (state === 'menu') refresh()
}
function action() {
  if (!el('options').hidden || document.querySelector('dialog[open]')) return
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  unlock()
  if (state === 'replay') {
    replay.cursor = replay.end
    return
  }
  if (state === 'menu' || state === 'gameover') {
    run = new Run(mode, mode === 'sprint' && ghostEnabled ? read(course) : '')
    record = read(bestKey(mode, run.date), '0')
    enter('playing')
  } else if (state === 'paused') enter('playing')
  else if (state === 'playing') {
    run.flip()
    tone(220, 740)
  }
}
function pause() {
  if (state === 'playing') enter('paused')
}
el('pauseGame').onclick = pause
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
  last = performance.now()
})
el('settings').onclick = () => {
  pause()
  show('accountButton', false)
  show('options', true)
  el('options').focus()
  show('settings', false)
}
el('missions').addEventListener('close', () => {
  dirty = true
})
el('close').onclick = () => {
  dirty = true
  show('accountButton', state === 'menu')
  show('options', false)
  show('settings', true)
}
el('leaders').onclick = () => {
  enter('leaderboard')
  void load(mode === 'sprint' ? 'endless' : mode)
}
el('boardPlay').onclick = () => {
  selectMode(boardMode)
  enter('menu')
  action()
}
el('back').onclick = () => enter('menu')
el('retry').onclick = action
el('home').onclick = () => {
  selectMode('endless')
  run = new Run()
  enter('menu')
}
el('play').onclick = el('paused').onclick = action
addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return
  if ((e.target as Element).closest('button,section,nav') || !el('options').hidden) return
  action()
})
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return
  if (e.target === el('nickname') && e.key === 'Enter') {
    e.preventDefault()
    el('nickname').blur()
    return
  }
  if (state === 'leaderboard' && e.key === 'Escape' && el('options').hidden) {
    enter('menu')
    return
  }
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || !el('options').hidden)
    return
  if (
    e.target instanceof HTMLButtonElement &&
    e.target.matches(':focus-visible') &&
    ['Enter', ' '].includes(e.key)
  )
    return
  e.preventDefault()
  action()
})
function tick() {
  if (state === 'menu') {
    if (!reduced()) pilot(run)
    return
  }
  if (state === 'replay') {
    if (replay.advance(run)) {
      card(run, Number(record))
      void submit(run)
      enter('gameover')
    }
    return
  }
  if (state !== 'playing') return
  run.step()
  if (!run.sprint) replay.record(run)
  music(run.ticks, run.combo, run.fever > 0)
  feedback(run, Number(record))
  if (run.finished && run.sprint) {
    if (run.score >= Number(record)) {
      save('sprint', String(run.score))
      save(course, run.sprint.encode())
    }
    reward(run)
    tone(440, 1760, 0.65)
    card(run, Number(record))
    enter('gameover')
  } else if (run.dead) {
    tone(170, 22, 0.5, 0.2)
    const key = bestKey(mode, run.date)
    if (run.score > Number(read(key))) save(key, String(run.score))
    reward(run)
    enter('replay')
    if (!reduced() && !clip) document.querySelector('canvas')!.classList.add('impact')
  }
}
function frame(t: number) {
  requestAnimationFrame(frame)
  const moving =
    state === 'playing' ||
    state === 'replay' ||
    (state === 'menu' &&
      !reduced() &&
      el('options').hidden &&
      !document.querySelector('dialog[open]'))
  const elapsed = Math.min(100, Math.max(0, t - last))
  last = t
  if (!moving) {
    resetSample()
    if (!dirty) return
  } else {
    sample(t)
    acc += elapsed * 0.06
  }
  dirty = false
  while (acc >= 1) {
    tick()
    acc--
  }
  render(
    run,
    state === 'replay'
      ? 1 + replay.cursor - run.ticks
      : state === 'paused' || state === 'gameover'
        ? 1
        : acc,
    reduced(),
    state === 'menu',
    clip,
  )
}
document.querySelector('canvas')!.onanimationend = (e) =>
  (e.target as Element).classList.remove('impact')
initMissions()
initAccount(action)
el('loading').remove()
enter('menu')
requestAnimationFrame(frame)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {})
