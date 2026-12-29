// Tiny shared flag: is an applicant signed in to the /apply portal? Set by the
// portal (which carries the Supabase library); read by the site Layout, which
// then hides the website footer inside the portal. Kept separate so the main
// bundle does not pull in the portal's code.
import { useSyncExternalStore } from 'react'

let signedIn = false
const listeners = new Set()

export function setPortalSignedIn(value) {
  if (signedIn === value) return
  signedIn = value
  listeners.forEach((fn) => fn())
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const read = () => signedIn
export const usePortalSignedIn = () => useSyncExternalStore(subscribe, read, read)

/** The welcome, log-in and register screens stand alone too: no website navbar or footer. */
export const isPortalAuthPage = (pathname) => /^\/apply\/(welcome|login|register)\/?$/.test(pathname)
