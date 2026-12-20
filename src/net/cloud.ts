import { api } from './api'
import { pilot, read, save, switchPilot } from '../utils/storage'
import { clean, merge, type Snapshot } from '../game/cloud'
import { today } from '../game/rng'
import { course } from '../game/sprint'
export type Rival = {
  code: string
  name: string
  avatar: number
  xp: number
  sprint: number
  best: number
}
export type Account = {
  code: string
  revision: number
  claimed: boolean
  data: Snapshot
  rivals: Rival[]
  receipts?: string[]
}
export const request = (action: string, extra: object = {}) =>
  api<Account>('account', { action, code: pilot, ...extra })
function parse(value: string) {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}
function snapshot(guest = false) {
  const get = (key: string) => read(key, '', guest)
  return clean({
    progress: parse(get('progress')),
    career: parse(get('career')),
    name: get('name'),
    avatar: +get('avatar'),
    zones: +get('zones'),
    trails: +get('trails'),
    sprint: +get('sprint'),
    ghost: get(course),
    endless: +get('endless'),
    date: today(),
    daily: +get(today()),
  })
}
function install(account: Account, data = account.data) {
  const set = (key: string, value: unknown) =>
    localStorage.setItem(
      'gft:' + account.code + ':' + key,
      typeof value === 'object' ? JSON.stringify(value) : String(value),
    )
  for (const key of [
    'name',
    'avatar',
    'progress',
    'career',
    'sprint',
    'endless',
    'zones',
    'trails',
  ] as const)
    set(key, data[key])
  if (/^\d{4}-\d\d-\d\d$/.test(data.date)) set(data.date, data.daily)
  set(course, data.ghost)
  set('baseline', account.data)
  dispatchEvent(new Event('cloudloaded'))
}
export async function signedIn() {
  const account = await request('sync', { code: '' })
  if (!account.revision) {
    const data = snapshot(true)
    const created = await request('save', { revision: 0, data, code: account.code })
    install(created)
  } else if (!localStorage.getItem('gft:' + account.code + ':baseline')) install(account)
  switchPilot(account.code)
}
let current: Promise<Account> | undefined
const equal = (a: Snapshot, b: Snapshot) => JSON.stringify(a) === JSON.stringify(b)
async function flush() {
  let remote = await request('sync')
  for (let i = 0; i < 5; i++) {
    const before = snapshot()
    // A lost HTTP response must not credit the same XP twice.
    const pending = parse(read('pending'))
    const base = remote.receipts?.includes(pending?.id)
      ? clean(pending.before)
      : clean(parse(read('baseline')))
    const data = merge(remote.data, before, base, today())
    if (!equal(data, remote.data)) {
      try {
        const operation = crypto.randomUUID()
        save('pending', JSON.stringify({ id: operation, before }))
        remote = await request('save', { revision: remote.revision, data, operation })
      } catch (error) {
        if ((error as Error).message !== '409') throw error
        remote = await request('sync')
        continue
      }
    }
    const latest = snapshot()
    const next = merge(remote.data, latest, before, today())
    if (pending || !equal(next, latest) || !equal(remote.data, base)) install(remote, next)
    save('pending', '')
    if (equal(next, remote.data)) return remote
  }
  throw Error('409')
}
export function sync() {
  return (current ??= flush().finally(() => {
    current = undefined
  }))
}
export async function claim() {
  const account = await sync()
  if (account.claimed) return
  const before = snapshot()
  const result = await request('claim', { revision: account.revision })
  install(result, merge(result.data, snapshot(), before, today()))
}
export async function importGuest() {
  const account = await sync()
  const guest = snapshot(true)
  const combined = merge(account.data, guest, guest, today())
  combined.progress.xp = Math.max(guest.progress.xp, account.data.progress.xp)
  for (const key in combined.career)
    combined.career[key] = Math.max(guest.career[key], account.data.career[key])
  if (guest.progress.day === today())
    combined.progress.counts = combined.progress.counts.map((n, i) =>
      Math.max(n, guest.progress.counts[i]),
    )
  install(await request('save', { revision: account.revision, data: combined }))
}
