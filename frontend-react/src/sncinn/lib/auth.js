// Signing in and out, outside React: whether the second step is still owed,
// and a sign-out that leaves nothing usable on the device.
import { supabase, isDemo } from './client'
import { kv } from './store'
import { doorOf } from './access'

export const HOTEL_KEY = 'sncinn-hotel'
export const LAST_ACTIVE_KEY = 'sncinn-last-active'
const SIGNED_OUT_KEY = 'sncinn-signed-out'

// Has this person finished signing in? With two-step sign-in, the password
// alone gives a half-finished session: it can reach nothing until the code.
export async function assurance() {
  if (isDemo || !supabase.auth.mfa) return { pending: false }
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (error || !data) return { pending: false }
  return { pending: data.nextLevel === 'aal2' && data.currentLevel !== 'aal2' }
}

/** Why the last session ended, shown once on the sign-in page. */
export function takeSignOutReason() {
  try { const r = sessionStorage.getItem(SIGNED_OUT_KEY); sessionStorage.removeItem(SIGNED_OUT_KEY); return r } catch { return null }
}

/**
 * Sign out on this device, and leave nothing usable behind even if the
 * network call fails: the stored session, saved screens and memberships, and
 * unsent changes are all cleared. The history entry is replaced, not pushed,
 * so Back cannot bring the last page back, and no return address is kept:
 * the next person at this terminal starts at the sign-in page of the same
 * door (owner, manager or guest) they used.
 */
export async function signOutHere(reason) {
  if (isDemo) { await supabase.auth.signOut(); return } // ends the demo
  try {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  } catch {
    // Offline or refused: still forget the session on this device.
    try { await supabase.auth.signOut({ scope: 'local' }) } catch { /* cleared below */ }
  }
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('sncinn-auth') || k === HOTEL_KEY || k === LAST_ACTIVE_KEY) localStorage.removeItem(k)
  } catch { /* storage blocked */ }
  try { await kv.clear() } catch { /* nothing kept */ }
  try { if (reason) sessionStorage.setItem(SIGNED_OUT_KEY, reason) } catch { /* ignore */ }
  window.location.replace(doorOf(window.location.pathname).login)
}

