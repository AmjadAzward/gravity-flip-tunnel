export function read(key: string, fallback = '') {
  try {
    return localStorage.getItem('gft:' + key) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem('gft:' + key, value)
  } catch {
    /* Private browsing may disable storage. */
  }
}
