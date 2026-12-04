// Who is signed in, which hotels they belong to, which hotel they are working
// in now, and their role there. Memberships are saved on the device so staff
// can keep working through an outage without signing in again.
//
// What this decides is only what the screen shows: the role, the menu, the
// landing page. Every decision that matters is made again by the database on
// each request (sncinn/supabase/migrations/002_access_and_sign_in.sql).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './client'
import { kv } from './store'
import { isNetworkError } from './offline'
import { planHas, accessFor, roleLabel } from './plans'
import { landingFor, safeReturn } from './access'
import { assurance, signOutHere, HOTEL_KEY } from './auth'

const SessionContext = createContext(null)

// The user's hotels and roles; the saved copy when offline. Ordered, so that
// "the first hotel" is the same one every time.
async function loadMemberships(userId) {
  const key = `memberships:${userId}`
  const { data, error } = await supabase
    .from('memberships')
    .select('hotel_id, role, active, full_name, phone, created_at, hotels(*)')
    .eq('user_id', userId)
    .order('created_at')
    .order('hotel_id')
  if (error) {
    if (isNetworkError(error)) return (await kv.get(key)) ?? []
    throw error
  }
  kv.set(key, data)
  return data
}

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = still checking
  const [mfaPending, setMfaPending] = useState(false)
  const [memberList, setMemberships] = useState(null)
  const [hotelId, setHotelIdState] = useState(() => {
    try { return localStorage.getItem(HOTEL_KEY) } catch { return null }
  })

  useEffect(() => {
    const apply = async (session) => {
      const u = session?.user ?? null
      setMfaPending(u ? (await assurance()).pending : false)
      setUser(u)
    }
    supabase.auth.getSession().then(({ data }) => apply(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => { apply(session) })
    return () => data.subscription.unsubscribe()
  }, [])

  const refreshMemberships = useCallback(async () => {
    if (user) setMemberships({ uid: user.id, list: await loadMemberships(user.id) })
  }, [user])

  useEffect(() => {
    if (!user || mfaPending) return undefined
    let cancelled = false
    kv.get(`memberships:${user.id}`).then((saved) => {
      if (saved && !cancelled) setMemberships((m) => (m?.uid === user.id ? m : { uid: user.id, list: saved }))
    })
    loadMemberships(user.id).then((list) => { if (!cancelled) setMemberships({ uid: user.id, list }) })
    return () => { cancelled = true }
  }, [user, mfaPending])

  const setHotelId = useCallback((id) => {
    setHotelIdState(id)
    try { localStorage.setItem(HOTEL_KEY, id) } catch { /* private mode: just not remembered */ }
  }, [])

  const value = useMemo(() => {
    // Only this user's list; null while it loads.
    const memberships = user && memberList?.uid === user.id ? memberList.list : null
    const withRole = (memberships ?? []).filter((m) => m.role)
    const active = withRole.filter((m) => m.active !== false)
    const current = active.find((m) => m.hotel_id === hotelId) ?? active[0] ?? null
    const plan = current?.hotels?.plan
    const has = (feature) => planHas(plan, feature)
    return {
      user,
      // Password entered, code not yet: not signed in for any purpose.
      mfaPending,
      memberships,
      active,
      // Every hotel this person worked at has switched their access off.
      switchedOff: withRole.length > 0 && active.length === 0 ? withRole : null,
      pending: (memberships ?? []).filter((m) => !m.role),
      membership: current,
      hotel: current?.hotels ?? null,
      role: current?.role ?? null,
      can: (...roles) => Boolean(current && roles.includes(current.role)),
      // Is this feature in the hotel's plan? (see lib/plans.js)
      has,
      // Where this person starts, always a screen on their own menu.
      home: current ? landingFor(current.role, has).path : '/sncinn/app',
      // Who can sign in on this plan, and what each role is called here.
      access: accessFor(plan),
      roleName: (r) => roleLabel(r, plan),
      setHotelId,
      refreshMemberships,
      signOut: (reason) => signOutHere(reason),
      safeReturn,
    }
  }, [user, mfaPending, memberList, hotelId, setHotelId, refreshMemberships])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export function useSession() {
  return useContext(SessionContext)
}
