import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { pilot, read, save, switchPilot } from '../utils/storage'
import { playerLevel, profile } from '../game/progress'
import { today } from '../game/rng'
import { sync, request, signedIn, claim, importGuest, type Account } from '../net/cloud'
import { el, show, nickname } from './menu'
import { google, endClerk } from '../net/clerk'
const dialog = el('account') as HTMLDialogElement
const input = el('pilotInput') as HTMLInputElement
const colors = ['#49faff', '#ff68e0', '#69ffcc', '#ffad53', '#a89aff', '#ff5272']
const status = (text: string) => (el('accountStatus').textContent = text)
let busy = false,
  prompt = false
function identity() {
  const xp = profile(read('progress'), today()).xp
  const name = nickname.value.trim() || 'Pilot'
  el('pilotName').textContent = name
  el('pilotXP').textContent =
    'Level ' + playerLevel(xp) + ' · ' + xp.toLocaleString('en-US') + ' XP'
  const avatar = Number(read('avatar'))
  el('portrait').textContent = Array.from(name)[0].toUpperCase()
  for (const id of ['portrait', 'accountButton'])
    el(id).style.setProperty('--pilot', colors[avatar] || colors[0])
  Array.from(el('avatars').children).forEach((item, i) => (item.ariaPressed = String(i === avatar)))
}
function render(account: Account) {
  identity()
  const reward = el('dailyReward') as HTMLButtonElement
  reward.disabled = account.claimed
  reward.textContent = account.claimed
    ? '20 XP claimed · Resets at 00:00 UTC'
    : 'Claim daily reward · +20 XP'
  const list = el('rivals')
  list.replaceChildren()
  if (!account.rivals.length)
    list.textContent = 'Add a friend to compare runs and race their Sprint score.'
  for (const rival of account.rivals) {
    const row = document.createElement('article')
    const info = document.createElement('div')
    const title = document.createElement('strong')
    title.textContent = (rival.name || 'Pilot') + ' · Lv ' + playerLevel(rival.xp || 0)
    title.style.color = colors[rival.avatar] || colors[0]
    info.append(
      title,
      document.createElement('br'),
      'Endless ' + (rival.best ?? '—') + ' · Sprint ' + (rival.sprint ?? '—'),
    )
    row.append(info)
    if (rival.sprint > 0) {
      const race = document.createElement('a')
      race.textContent = 'Race'
      race.href = '/?sprint=' + rival.sprint
      row.append(race)
    }
    const remove = document.createElement('button')
    remove.textContent = '×'
    remove.ariaLabel = 'Remove ' + (rival.name || 'Pilot')
    remove.onclick = () => run(async () => render(await request('remove', { rival: rival.code })))
    row.append(remove)
    list.append(row)
  }
}
async function run(work: () => Promise<void>) {
  if (busy) return
  busy = true
  for (const id of ['guestPanel', 'memberPanel']) el(id).inert = true
  status('Connecting…')
  try {
    await work()
    if (el('accountStatus').textContent === 'Connecting…') status(pilot ? 'Saved to cloud' : '')
  } catch (error) {
    const reason = error instanceof Error ? error.message : ''
    status(
      reason === '401'
        ? pilot
          ? 'Session expired. Sign out and sign in again.'
          : 'Could not verify sign-in. Please try again.'
        : reason === '404' || reason === '400'
          ? 'Check the friend code.'
          : reason === '429'
            ? 'Please wait a minute and retry.'
            : reason === '409'
              ? 'Save changed. Sync again.'
              : error instanceof Error && error.name === 'NotAllowedError'
                ? 'Passkey request canceled.'
                : 'Connection failed. Your local progress is still here.',
    )
  } finally {
    busy = false
    for (const id of ['guestPanel', 'memberPanel']) el(id).inert = false
  }
}
async function passkey(kind: 'register' | 'login') {
  if (!window.PublicKeyCredential) {
    status('Passkeys need a supported browser and HTTPS.')
    return
  }
  const options = (await request('begin', { kind })) as unknown as Parameters<
    typeof startRegistration
  >[0]['optionsJSON']
  const response =
    kind === 'register'
      ? await startRegistration({ optionsJSON: options })
      : await startAuthentication({ optionsJSON: options })
  await request('auth', { kind, challenge: options.challenge, response })
  await signedIn()
}
async function refresh() {
  await sync()
  render(await request('details'))
  if (document.activeElement !== input) input.value = nickname.value
}
function open() {
  identity()
  input.value = nickname.value
  dialog.showModal()
  dialog.scrollTop = 0
  if (pilot) void run(refresh)
}
export function promptSave() {
  show('saveXP', prompt)
  if (!prompt) return
  prompt = false
  save('prompted', '1')
}
export function initAccount(play: () => void) {
  const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  show('google', !!key)
  if (key?.startsWith('pk_test_')) el('google').textContent = 'Google or email · Test'
  show('memberPanel', !!pilot)
  show('guestPanel', !pilot)
  el('saveXP').onclick = el('accountButton').onclick = open
  el('exitAccount').onclick = () => dialog.close()
  el('guest').onclick = () => {
    dialog.close()
    play()
  }
  el('register').onclick = () => run(() => passkey('register'))
  el('login').onclick = () => run(() => passkey('login'))
  el('google').onclick = () => run(google)
  if (!pilot) {
    addEventListener('firstunlock', () => {
      prompt = !read('prompted')
    })
    if (
      import.meta.env.VITE_CLERK_PUBLISHABLE_KEY &&
      new URLSearchParams(location.search).has('signin')
    ) {
      open()
      void run(google)
    }
    return
  }
  el('accountTitle').textContent = 'Player account'
  el('accountButton').classList.add('member')
  for (const [i, color] of colors.entries()) {
    const btn = document.createElement('button')
    btn.style.setProperty('--pilot', color)
    btn.ariaLabel = ['Cyan', 'Rose', 'Mint', 'Orange', 'Violet', 'Red'][i]
    btn.onclick = () => {
      save('avatar', String(i))
      identity()
    }
    el('avatars').append(btn)
  }
  input.oninput = () => {
    nickname.value = input.value
    save('name', input.value)
    identity()
  }
  for (const id of ['myPilot', 'friends'])
    el(id).onclick = () => {
      const friends = id === 'friends'
      show('social', friends)
      show('details', !friends)
      el('friends').ariaPressed = String(friends)
      el('myPilot').ariaPressed = String(!friends)
    }
  el('copyCode').textContent = 'Copy code · ' + pilot
  el('copyCode').onclick = async () => {
    try {
      await navigator.clipboard.writeText(pilot)
      status('Friend code copied')
    } catch {
      status('Your code is ' + pilot)
    }
  }
  el('addFriend').onsubmit = (e) => {
    e.preventDefault()
    const field = el('friendCode') as HTMLInputElement
    void run(async () => {
      const rival = field.value.trim().toUpperCase()
      const result = await request('add', { rival })
      render(result)
      if (result.rivals.some((item) => item.code === rival)) field.value = ''
      else status('You can follow up to 30 rivals.')
    })
  }
  el('dailyReward').onclick = () =>
    run(async () => {
      await claim()
      await refresh()
    })
  el('import').onclick = () =>
    run(async () => {
      await importGuest()
      await refresh()
    })
  el('syncNow').onclick = () => run(refresh)
  el('logout').onclick = () =>
    run(async () => {
      try {
        await sync()
      } catch (error) {
        if ((error as Error).message !== '401') throw error
      }
      await request('logout')
      await endClerk()
      switchPilot('')
    })
  let timer = 0
  const autosave = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      void sync()
        .then(() => {
          identity()
          if (!busy) status('Saved to cloud')
        })
        .catch(() => status('Saved locally · Reconnect to sync'))
    }, 500)
  }
  addEventListener('progresschange', autosave)
  addEventListener('online', autosave)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) autosave()
  })
  identity()
  autosave()
}
