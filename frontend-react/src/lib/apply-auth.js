// Applicant accounts for the /apply portal.
//
// On the live site this is Supabase Auth (email + password), the same project
// the admin dashboard uses; the applicant's name, phone and organisation live
// in their account's metadata. Without the Supabase settings (local
// development) it falls back to a preview account kept in this browser, so the
// portal can still be tried out. No password is checked in that mode.
import { useSyncExternalStore } from 'react'
import { supabase, isConfigured } from './admin-api'

export const LIVE = isConfigured
// The live website without Supabase (disconnected in .env.production): the
// portal is paused rather than falling back to the preview account, so nobody
// thinks they applied when nothing reached the team. Local and test builds
// keep the preview.
export const PORTAL_OPEN = LIVE || import.meta.env.MODE !== 'production'
const LOCAL_KEY = 'snc_apply_preview_user'
// Preview only: an account waiting for its email to be confirmed.
const PENDING_KEY = 'snc_apply_preview_pending'
// Which emails the applicant wants from the team. Kept on the account so the
// team can check before writing.
export const NOTIFY_DEFAULTS = { updates: true, reminders: true, team: true, none: false }

/** "amina.deng92@gmail.com" -> "Amina Deng": a readable name when none was given. */
export function nameFromEmail(email = '') {
  return email.split('@')[0].replace(/\d+/g, ' ').split(/[._\-+\s]+/).filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}

const toUser = (u) => u && ({
  id: u.id,
  email: u.email,
  // Google gives the account's own name (full_name/name); fall back to the email.
  name: u.user_metadata?.name || u.user_metadata?.full_name || nameFromEmail(u.email),
  avatar: u.user_metadata?.avatar_url || u.user_metadata?.picture || '',
  phone: u.user_metadata?.phone ?? '',
  org: u.user_metadata?.org ?? '',
  notify: { ...NOTIFY_DEFAULTS, ...u.user_metadata?.notify },
  pendingEmail: u.new_email ?? '',
  // 'google' for accounts made with Google; they may have no password yet.
  provider: u.app_metadata?.provider ?? 'email',
})

// One shared copy of the signed-in user, so moving between portal pages does
// not flash a signed-out screen.
let current // undefined = not loaded yet, null = signed out
const listeners = new Set()
const set = (u) => { current = u; listeners.forEach((fn) => fn()) }

function readLocal() {
  try {
    const u = JSON.parse(localStorage.getItem(LOCAL_KEY))
    // The old preview stand-in "Google User" is signed out, so the real account can be picked.
    if (u?.email === 'google.user@gmail.com') { localStorage.removeItem(LOCAL_KEY); return null }
    return u
  } catch { return null }
}
function writeLocal(u) { if (u) localStorage.setItem(LOCAL_KEY, JSON.stringify(u)); else localStorage.removeItem(LOCAL_KEY); set(u) }

/* "Remember me" off: the sign-in lasts only until the browser closes. A cookie with no expiry date
   is shared by every tab and dropped when the browser closes, so its absence means a new browser session. */
const SESSION_ONLY_KEY = 'snc_session_only'
const ALIVE_COOKIE = 'snc_alive'
const browserAlive = () => document.cookie.split('; ').includes(`${ALIVE_COOKIE}=1`)
const markAlive = () => { document.cookie = `${ALIVE_COOKIE}=1; path=/; SameSite=Lax` }
function rememberChoice(remember) {
  if (remember) localStorage.removeItem(SESSION_ONLY_KEY)
  else { localStorage.setItem(SESSION_ONLY_KEY, '1'); markAlive() }
}
function endedSession() {
  if (localStorage.getItem(SESSION_ONLY_KEY) !== '1' || browserAlive()) return false
  localStorage.removeItem(SESSION_ONLY_KEY)
  return true
}

let started = false
function start() {
  if (started) return
  started = true
  if (endedSession()) {
    // The browser was closed since a "don't remember me" sign-in: start signed out.
    if (!LIVE) { writeLocal(null); return }
    supabase.auth.signOut().finally(() => set(null))
    supabase.auth.onAuthStateChange((_event, session) => set(toUser(session?.user) ?? null))
    return
  }
  if (!LIVE) { set(readLocal()); return }
  supabase.auth.getSession().then(({ data }) => set(toUser(data.session?.user) ?? null))
  supabase.auth.onAuthStateChange((_event, session) => set(toUser(session?.user) ?? null))
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const snapshot = () => current

/** { user, loading }. user is null when signed out. */
export function useApplicant() {
  start()
  const user = useSyncExternalStore(subscribe, snapshot, snapshot)
  return { user: user ?? null, loading: user === undefined }
}

const friendly = (err) => {
  const m = err?.message ?? String(err)
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox for the link we sent.'
  if (/already registered/i.test(m)) return 'There is already an account with this email. Log in instead.'
  if (/password should be/i.test(m)) return 'Please choose a longer password (at least 8 characters).'
  return m
}
const CONFIRMED_PATH = '/apply/applications'
const readPending = () => { try { return JSON.parse(localStorage.getItem(PENDING_KEY)) } catch { return null } }
const url = (path) => `${window.location.origin}${path}`

/** remember = false: signed out again when the browser closes. */
export async function signIn(email, password, remember = true) {
  if (!LIVE && readPending()?.email === email.toLowerCase()) throw new Error(friendly({ message: 'email not confirmed' }))
  rememberChoice(remember)
  if (!LIVE) { writeLocal({ id: 'preview', email, name: readLocal()?.name ?? email.split('@')[0], phone: readLocal()?.phone ?? '', org: readLocal()?.org ?? '', notify: NOTIFY_DEFAULTS }); return }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(friendly(error))
}

/** Returns { confirm: true } when the account needs its email confirmed first. */
export async function register({ name, email, password }) {
  // Preview: no email can be sent, so the account waits until "confirmed" on the next screen.
  if (!LIVE) { localStorage.setItem(PENDING_KEY, JSON.stringify({ email: email.toLowerCase(), name })); return { confirm: true } }
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { name }, emailRedirectTo: url(CONFIRMED_PATH) },
  })
  if (error) throw new Error(friendly(error))
  // Supabase hides whether an email is taken: a taken one comes back with no identities.
  if (data.user && data.user.identities?.length === 0) throw new Error(friendly({ message: 'already registered' }))
  return { confirm: !data.session }
}

export async function signOut() {
  if (!LIVE) { writeLocal(null); return }
  await supabase.auth.signOut()
}

export async function sendPasswordReset(email) {
  if (!LIVE) return
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: url('/apply/account?reset=1') })
  if (error) throw new Error(friendly(error))
}

/** Any of { name, phone, org, notify }. */
export async function updateProfile(fields) {
  if (!LIVE) { writeLocal({ ...readLocal(), ...fields }); return }
  const { error } = await supabase.auth.updateUser({ data: fields })
  if (error) throw new Error(friendly(error))
}

/** Supabase emails a confirmation link; the change applies once it is clicked. */
export async function changeEmail(email) {
  if (!LIVE) { writeLocal({ ...readLocal(), email }); return { confirm: false } }
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: url('/apply/account') })
  if (error) throw new Error(friendly(error))
  return { confirm: true }
}

export async function changePassword(password) {
  if (!LIVE) return
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(friendly(error))
}

/** Send the confirmation email again (registration). */
export async function resendConfirmation(email) {
  if (!LIVE) return
  const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: url(CONFIRMED_PATH) } })
  if (error) throw new Error(/rate limit|seconds/i.test(error.message) ? 'Please wait a minute before asking for another email.' : friendly(error))
}

/** Preview only: stands in for clicking the link in the confirmation email. */
export function confirmPreviewEmail() {
  const p = readPending()
  if (!p) return
  localStorage.removeItem(PENDING_KEY)
  writeLocal({ id: 'preview', email: p.email, name: p.name, phone: '', org: '', notify: NOTIFY_DEFAULTS })
}

/**
 * Sign in or register with Google. The browser goes to Google and comes back
 * to `next`; Google has already checked the email address.
 */
export async function signInWithGoogle(next = '/apply') {
  if (!LIVE) {
    // No made-up accounts: Google sign-in only works when the portal is
    // connected to Supabase with the Google provider turned on.
    throw new Error('Google sign-in is not connected on this copy of the site. It works on the live site once Google is turned on in Supabase.')
  }
  rememberChoice(true)
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: url(next.startsWith('/apply') ? next : '/apply'), queryParams: { prompt: 'select_account' } },
  })
  if (error) throw new Error(friendly(error))
}

/**
 * Delete the account, its applications and its uploaded files, for good.
 * Done by the backend, because removing an account needs the service key.
 */
export async function deleteAccount() {
  if (!LIVE) {
    localStorage.removeItem('snc_applications')
    writeLocal(null)
    return
  }
  const api = import.meta.env.VITE_API_URL
  if (!api) throw new Error('Account deletion is not available right now. Please email us and we will do it for you.')
  const { data } = await supabase.auth.getSession()
  const res = await fetch(`${api}/account/delete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirm: 'DELETE' }),
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Could not delete the account. Please try again or email us.')
  await supabase.auth.signOut().catch(() => {})
  set(null)
}
