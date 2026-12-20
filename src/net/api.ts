export async function api<T>(path: string, body?: unknown): Promise<T> {
  if (import.meta.env.RANKINGS_OFFLINE) throw Error('Offline')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4500)
  try {
    const response = await fetch('/api/' + path, {
      signal: controller.signal,
      ...(body
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }
        : {}),
    })
    if (response.headers.has('X-Offline')) throw Error('Offline')
    if (!response.ok) throw Error(String(response.status))
    return await response.json()
  } finally {
    clearTimeout(timeout)
  }
}
