// The SNCInn Supabase connection. SNCInn uses its own Supabase project (see
// sncinn/supabase/migrations), separate from the website's /admin one.
//
// Until both settings are present, /sncinn shows "launching soon" with the
// demo, so the site can ship without SNCInn being live.
//
// `supabase` is a live binding: startDemo() swaps in the in-browser demo
// (lib/demo.js), and every module that imported it sees the swap.
import { createClient } from '@supabase/supabase-js'
import { getDemoClient } from './demo'

const url = import.meta.env.VITE_SNCINN_SUPABASE_URL
const anonKey = import.meta.env.VITE_SNCINN_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && anonKey)

export let isDemo = false
export let supabase = isConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'sncinn-auth' },
    })
  : null

const DEMO_FLAG = 'sncinn-demo'

/**
 * Before launch: sign in with one of the demo accounts (lib/demo.js). Starts the
 * demo as that person. Resolves an error message, or null on success.
 */
export async function demoSignIn(email, password) {
  startDemo()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? 'That email and password do not match a demo account.' : null
}

/** Switch to the demo for the rest of this browser tab. */
export function startDemo() {
  if (isDemo) return
  supabase = getDemoClient()
  isDemo = true
  try { sessionStorage.setItem(DEMO_FLAG, '1') } catch { /* blocked storage: demo just won't survive a reload */ }
}

/**
 * For the public SNCInn website (hotel directory, booking requests): the real
 * backend once it is connected, otherwise the sample hotel from the demo.
 */
export function publicClient() {
  return isConfigured ? supabase : getDemoClient()
}

// A reload during the demo stays in the demo.
try { if (sessionStorage.getItem(DEMO_FLAG)) startDemo() } catch { /* ignore */ }
