// The guest's own account: everything comes from the tenant_* database
// functions, which return only this guest's stays (a guest is not staff, so
// no staff table ever opens to them).
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './client'
import { useQuery, changed, friendlyError } from './offline'

const HOTEL_KEY = 'sncinn-tenant-hotel'
const SEEN_KEY = 'sncinn-replies-seen'
const REFRESH_MS = 30_000 // the hotel's replies show up without reloading

const today = () => new Date().toISOString().slice(0, 10)

/** This guest's hotels, stays, bills, requests and the services on offer. */
export function useTenant(userId) {
  const q = useQuery(userId ? `tenant:${userId}` : null, () => supabase.rpc('tenant_overview'))
  const [chosen, setChosen] = useState(() => { try { return localStorage.getItem(HOTEL_KEY) } catch { return null } })
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(`${SEEN_KEY}:${userId}`) ?? '' } catch { return '' } })
  const { reload } = q
  useEffect(() => {
    if (!userId) return undefined
    const timer = setInterval(() => { if (document.visibilityState === 'visible') reload() }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [userId, reload])

  const hotels = q.data ?? []
  const current = hotels.find((x) => x.hotel.id === chosen) ?? hotels[0] ?? null
  const stays = current?.stays ?? []
  const all = hotels.flatMap((x) => x.stays.map((s) => ({ ...s, hotel: x.hotel })))
  const requests = current?.requests ?? []
  const markRepliesSeen = useCallback(() => {
    const now = new Date().toISOString()
    setSeen(now)
    try { localStorage.setItem(`${SEEN_KEY}:${userId}`, now) } catch { /* not remembered */ }
  }, [userId])
  return {
    ...q,
    hotels,
    current,
    // The stay that matters now: checked in, else the next one coming, else the last one.
    stay: stays.find((s) => s.status === 'checked_in') ?? [...stays].reverse().find((s) => s.status === 'reserved') ?? stays[0] ?? null,
    upcoming: all.filter((s) => s.status === 'reserved' && s.check_in >= today()).sort((a, b) => a.check_in.localeCompare(b.check_in)),
    all,
    open: requests.filter((r) => r.status !== 'done').length,
    unread: requests.filter((r) => r.responded_at && r.responded_at > seen).length,
    markRepliesSeen,
    choose: (id) => { setChosen(id); try { localStorage.setItem(HOTEL_KEY, id) } catch { /* not remembered */ } },
  }
}

async function call(fn, args) {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw friendlyError(error)
  changed()
  return data
}

export const tenant = {
  link: (reference, phone) => call('tenant_link_stay', { p_reference: reference, p_phone: phone }),
  request: (hotelId, kind, note, urgency) => call('tenant_request', { p_hotel: hotelId, p_kind: kind, p_note: note || null, p_urgency: urgency }),
  order: (hotelId, serviceId, quantity, note) => call('tenant_order_service', { p_hotel: hotelId, p_service: serviceId, p_quantity: quantity, p_note: note || null }),
  updateProfile: (name, phone) => call('tenant_update_profile', { p_full_name: name, p_phone: phone }),
  book: (v) => call('tenant_book', {
    p_slug: v.slug, p_room_type: v.roomType, p_check_in: v.checkIn, p_check_out: v.checkOut,
    p_adults: v.adults, p_note: v.note || null, p_name: v.name || null, p_phone: v.phone || null,
  }),
  cancel: (bookingId) => call('tenant_cancel_booking', { p_booking: bookingId }),
  hotels: async () => {
    const { data, error } = await supabase.rpc('public_hotels')
    if (error) throw friendlyError(error)
    return data ?? []
  },
}
