function active() {
  try {
    return localStorage.getItem('gft:active') || ''
  } catch {
    return ''
  }
}
export const pilot = active()
export function switchPilot(code: string) {
  localStorage.setItem('gft:active', code)
  location.reload()
}
addEventListener('storage', (event) => {
  if (event.key === 'gft:active' && active() !== pilot) location.reload()
})
function prefix(guest = false) {
  return !guest && pilot ? 'gft:' + pilot + ':' : 'gft:'
}
export function read(key: string, fallback = '', guest = false) {
  try {
    return localStorage.getItem(prefix(guest) + key) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem(prefix() + key, value)
    if (
      pilot &&
      (['progress', 'name', 'avatar', 'zones', 'trails', 'career', 'endless', 'sprint'].includes(
        key,
      ) ||
        /^\d{4}-/.test(key))
    )
      dispatchEvent(new Event('progresschange'))
  } catch {
    /* Private browsing may disable storage. */
  }
}
