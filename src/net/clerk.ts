import { request, signedIn } from './cloud'
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
interface Clerk {
  load(options: object): Promise<void>
  session?: { getToken(): Promise<string> }
  redirectToSignIn(options: object): Promise<void>
  signOut(): Promise<void>
}
async function load() {
  const host = atob(key.split('_')[2]).replace(/\$$/, '')
  const globals = window as unknown as { Clerk: Clerk; __internal_ClerkUICtor: unknown }
  if (!globals.Clerk) {
    for (const path of ['ui@1/dist/ui', 'clerk-js@6/dist/clerk']) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script')
        s.src = 'https://' + host + '/npm/@clerk/' + path + '.browser.js'
        s.crossOrigin = 'anonymous'
        s.dataset.clerkPublishableKey = key
        s.onload = () => resolve()
        s.onerror = reject
        document.head.append(s)
      })
    }
  }
  await globals.Clerk.load({ ui: { ClerkUI: globals.__internal_ClerkUICtor } })
  return globals.Clerk
}
export async function google() {
  const clerk = await load()
  const page = new URL(location.href)
  if (!clerk.session) {
    if (page.searchParams.has('signin')) {
      page.searchParams.delete('signin')
      history.replaceState(null, '', page)
      throw Error('401')
    }
    page.searchParams.set('signin', '1')
    const url = page.href
    return clerk.redirectToSignIn({
      redirectUrl: url,
      forceRedirectUrl: url,
      signUpForceRedirectUrl: url,
    })
  }
  await request('auth', { kind: 'clerk', jwt: await clerk.session.getToken() })
  localStorage.setItem('gft:clerk', 'yes')
  page.searchParams.delete('signin')
  history.replaceState(null, '', page)
  await signedIn()
}
export async function endClerk() {
  if (localStorage.getItem('gft:clerk')) {
    const clerk = await load()
    await clerk.signOut()
    localStorage.removeItem('gft:clerk')
  }
}
