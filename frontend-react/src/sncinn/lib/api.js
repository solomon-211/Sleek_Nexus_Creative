// Everything SNCInn reads from or writes to Supabase. Screens call these and
// never build queries themselves, so the shape of the data lives in one place.
//
// Writes go through mutate() (see offline.js): front-desk work — guests,
// bookings, check-in/out, charges, payments, requests, cleaning — keeps
// working offline and syncs later. New rows get their id here, on the device.
import { useCallback, useState } from 'react'
import { supabase } from './client'
import { mutate, changed, friendlyError } from './offline'

const newId = () => crypto.randomUUID()

// Shrink a photo on the device before uploading (max 1600px, JPEG), so it
// sends quickly on a slow connection and the public page loads fast.
async function resizeImage(file, max = 1600) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) })
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
}

// ─── Reads (each returns a Supabase query: { data, error }) ──────────────────
export const read = {
  roomTypes: (hotelId) =>
    supabase.from('room_types').select('*').eq('hotel_id', hotelId).order('base_rate_usd'),

  rooms: (hotelId) =>
    supabase.from('rooms').select('*, room_types(name, base_rate_usd, capacity)').eq('hotel_id', hotelId).order('number'),

  // Live bookings touching [from, to): for the calendar and availability.
  bookingsBetween: (hotelId, from, to) =>
    supabase.from('bookings')
      .select('id, room_id, check_in, check_out, status, guests(full_name)')
      .eq('hotel_id', hotelId)
      .in('status', ['reserved', 'checked_in', 'checked_out'])
      .lt('check_in', to)
      .gt('check_out', from),

  bookings: (hotelId, { status, from, to, search } = {}) => {
    let q = supabase.from('bookings')
      .select('*, guests!inner(full_name, phone), rooms(number)')
      .eq('hotel_id', hotelId)
      .order('check_in', { ascending: false })
      .limit(200)
    if (status) q = q.eq('status', status)
    if (from) q = q.gte('check_out', from)
    if (to) q = q.lte('check_in', to)
    if (search) q = q.ilike('guests.full_name', `%${search}%`)
    return q
  },

  booking: (id) =>
    supabase.from('bookings').select('*, guests(*), rooms(number, room_types(name))').eq('id', id).single(),

  folio: async (bookingId) => {
    const [f, c, p] = await Promise.all([
      supabase.from('booking_folios').select('*').eq('booking_id', bookingId).maybeSingle(),
      supabase.from('charges').select('*').eq('booking_id', bookingId).order('created_at'),
      supabase.from('payments').select('*').eq('booking_id', bookingId).order('created_at'),
    ])
    const error = f.error || c.error || p.error
    return { data: error ? null : { totals: f.data, charges: c.data, payments: p.data }, error }
  },

  folios: (ids) => supabase.from('booking_folios').select('*').in('booking_id', ids),

  guests: (hotelId, search) => {
    let q = supabase.from('guests').select('*').eq('hotel_id', hotelId).order('created_at', { ascending: false }).limit(100)
    if (search) q = q.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%,id_number.ilike.%${search}%`)
    return q
  },

  guest: (id) => supabase.from('guests').select('*').eq('id', id).single(),

  // Every booking of one guest, newest first, with the room and its type.
  guestStays: (guestId) =>
    supabase.from('bookings')
      .select('id, check_in, check_out, status, source, company, adults, children, rate_usd, notes, created_at, checked_in_at, checked_out_at, rooms(number, room_types(name))')
      .eq('guest_id', guestId).order('check_in', { ascending: false }),

  // Requests and service orders made during these bookings.
  requestsFor: (bookingIds) =>
    supabase.from('service_requests_live').select('*').in('booking_id', bookingIds).order('created_at', { ascending: false }),

  requests: (hotelId) =>
    supabase.from('service_requests_live')
      .select('*')
      .eq('hotel_id', hotelId)
      .or(`status.neq.done,completed_at.gte.${new Date(Date.now() - 86_400_000).toISOString()}`)
      .order('created_at', { ascending: false }),

  tasks: (hotelId) =>
    supabase.from('housekeeping_tasks')
      .select('*, rooms(number)')
      .eq('hotel_id', hotelId)
      .or(`status.neq.done,completed_at.gte.${new Date(Date.now() - 86_400_000).toISOString()}`)
      .order('due_date'),

  maintenance: (hotelId) =>
    supabase.from('maintenance_logs').select('*, rooms(number)').eq('hotel_id', hotelId).order('created_at', { ascending: false }).limit(200),

  schedules: (hotelId) =>
    supabase.from('maintenance_schedules').select('*, rooms(number)').eq('hotel_id', hotelId).order('next_due'),


  members: (hotelId) =>
    supabase.from('memberships').select('*').eq('hotel_id', hotelId).order('created_at'),

  // What the hotel offers: meals, laundry, transport... (everyone on the team reads it)
  services: (hotelId) =>
    supabase.from('hotel_services').select('*').eq('hotel_id', hotelId).order('sort').order('name'),

  // The staff join code (owners and managers only; nobody else can read it).
  joinCode: (hotelId) =>
    supabase.from('hotel_secrets').select('join_code').eq('hotel_id', hotelId).maybeSingle(),

  // When each team member last signed in (owners and managers only).
  signIns: (hotelId) => supabase.rpc('staff_sign_ins', { p_hotel: hotelId }),

  audit: (hotelId, { table, limit = 200 } = {}) => {
    let q = supabase.from('audit_log').select('*').eq('hotel_id', hotelId).order('created_at', { ascending: false }).limit(limit)
    if (table) q = q.eq('table_name', table)
    return q
  },

  payments: (hotelId, from, to) =>
    supabase.from('payments')
      .select('*, bookings(id, guests(full_name), rooms(number))')
      .eq('hotel_id', hotelId)
      .gte('created_at', `${from}T00:00:00`)
      .lt('created_at', `${to}T00:00:00`)
      .order('created_at'),

  // Signed link to a guest's ID photo, valid for 10 minutes.
  idPhotoUrl: (path) => supabase.storage.from('guest-ids').createSignedUrl(path, 600),
}

// ─── Writes ──────────────────────────────────────────────────────────────────
const insert = (table, values, label) => mutate({ kind: 'insert', table, values, idempotent: true, label })
const update = (table, id, values, label) => mutate({ kind: 'update', table, match: { id }, values, label })

export const write = {
  // Hotel set-up (needs a connection)
  createHotel: async ({ name, city, fullName, phone }) => {
    const { data, error } = await supabase.rpc('create_hotel', { p_name: name, p_city: city, p_full_name: fullName, p_phone: phone || null })
    if (error) throw friendlyError(error)
    return data
  },
  joinHotel: async ({ code, fullName, phone }) => {
    const { data, error } = await supabase.rpc('join_hotel', { p_code: code, p_full_name: fullName, p_phone: phone || null })
    if (error) throw friendlyError(error)
    return data
  },
  rotateJoinCode: async (hotelId) => {
    const { data, error } = await supabase.rpc('rotate_join_code', { p_hotel: hotelId })
    if (error) throw friendlyError(error)
    return data
  },
  updateHotel: (id, values) => update('hotels', id, values, 'Hotel settings'),
  // Upload a hotel or room photo; resolves its public URL (needs a connection).
  uploadHotelPhoto: async (hotelId, file) => {
    const blob = await resizeImage(file)
    const path = `${hotelId}/${newId()}.jpg`
    const { error } = await supabase.storage.from('hotel-photos').upload(path, new File([blob], 'photo.jpg', { type: 'image/jpeg' }), { contentType: 'image/jpeg' })
    if (error) throw friendlyError(error)
    return supabase.storage.from('hotel-photos').getPublicUrl(path).data.publicUrl
  },

  // Rooms
  addRoomType: (hotelId, v) => insert('room_types', { id: newId(), hotel_id: hotelId, ...v }, `Room type ${v.name}`),
  updateRoomType: (id, v) => update('room_types', id, v, 'Room type'),
  addRoom: (hotelId, v) => insert('rooms', { id: newId(), hotel_id: hotelId, ...v }, `Room ${v.number}`),
  updateRoom: (id, v) => update('rooms', id, v, 'Room'),
  setRoomStatus: (id, status) => update('rooms', id, { status }, 'Room status'),

  // Guests and bookings
  addGuest: async (hotelId, v) => {
    const id = newId()
    await insert('guests', { id, hotel_id: hotelId, ...v }, `Guest ${v.full_name}`)
    return id
  },
  updateGuest: (id, v) => update('guests', id, v, 'Guest details'),
  uploadIdPhoto: async (hotelId, guestId, file) => {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
    const path = `${hotelId}/${guestId}.${ext}`
    const { error } = await supabase.storage.from('guest-ids').upload(path, file, { upsert: true, contentType: file.type })
    if (error) throw friendlyError(error)
    await update('guests', guestId, { id_photo_path: path }, 'ID photo')
    return path
  },
  addBooking: async (hotelId, v) => {
    const id = newId()
    const res = await insert('bookings', { id, hotel_id: hotelId, ...v }, `Booking for ${v.check_in}`)
    return { id, ...res }
  },
  updateBooking: (id, v) => update('bookings', id, v, 'Booking'),
  checkIn: (id) => update('bookings', id, { status: 'checked_in' }, 'Check-in'),
  checkOut: (id) => update('bookings', id, { status: 'checked_out' }, 'Check-out'),
  cancelBooking: (id, status = 'cancelled') => update('bookings', id, { status }, 'Cancellation'),

  // Bill
  addCharge: (hotelId, bookingId, v) => insert('charges', { id: newId(), hotel_id: hotelId, booking_id: bookingId, ...v }, `Charge: ${v.description}`),
  deleteCharge: (id) => mutate({ kind: 'delete', table: 'charges', match: { id }, label: 'Remove charge' }),
  addPayment: (hotelId, bookingId, v) => insert('payments', { id: newId(), hotel_id: hotelId, booking_id: bookingId, ...v }, `Payment ${v.amount} ${v.currency}`),

  // Guest requests, housekeeping, maintenance
  addRequest: (hotelId, v) => insert('service_requests', { id: newId(), hotel_id: hotelId, ...v }, 'Guest request'),
  setRequestStatus: (id, status) => update('service_requests', id, { status }, status === 'open' ? 'Reopen request' : 'Request status'),
  assignRequest: (id, userId) => update('service_requests', id, { assigned_to: userId || null }, 'Assign request'),
  // The hotel's reply, shown in the guest's account.
  replyRequest: (id, response) => update('service_requests', id, { response: response.trim() || null }, 'Reply to guest'),
  addTask: (hotelId, v) => insert('housekeeping_tasks', { id: newId(), hotel_id: hotelId, ...v }, 'Cleaning task'),
  updateTask: (id, v) => update('housekeeping_tasks', id, v, 'Cleaning task'),
  addMaintenance: (hotelId, v) => insert('maintenance_logs', { id: newId(), hotel_id: hotelId, ...v }, `Maintenance: ${v.title}`),
  updateMaintenance: (id, v) => update('maintenance_logs', id, v, 'Maintenance'),
  addSchedule: (hotelId, v) => insert('maintenance_schedules', { id: newId(), hotel_id: hotelId, ...v }, `Schedule: ${v.title}`),
  completeSchedule: async (id) => {
    const { error } = await supabase.rpc('complete_schedule', { p_schedule: id })
    if (error) throw friendlyError(error)
  },
  deleteSchedule: (id) => mutate({ kind: 'delete', table: 'maintenance_schedules', match: { id }, label: 'Remove schedule' }),

  // The hotel's services (owners and managers)
  addService: (hotelId, v) => insert('hotel_services', { id: newId(), hotel_id: hotelId, ...v }, `Service ${v.name}`),
  updateService: (id, v) => update('hotel_services', id, v, 'Service'),
  deleteService: (id) => mutate({ kind: 'delete', table: 'hotel_services', match: { id }, label: 'Remove service' }),

  // Work orders
  addWorkOrder: (hotelId, v) => insert('work_orders', { id: newId(), hotel_id: hotelId, ...v }, `Work: ${v.title}`),
  updateWorkOrder: (id, v) => update('work_orders', id, v, 'Work order'),
  deleteWorkOrder: (id) => mutate({ kind: 'delete', table: 'work_orders', match: { id }, label: 'Remove work order' }),

  // Staff
  setMemberRole: (hotelId, userId, role) =>
    mutate({ kind: 'update', table: 'memberships', match: { hotel_id: hotelId, user_id: userId }, values: { role }, label: 'Staff role' }),
  removeMember: (hotelId, userId) =>
    mutate({ kind: 'delete', table: 'memberships', match: { hotel_id: hotelId, user_id: userId }, label: 'Remove staff' }),

  // Access changes take effect at once, so they need a connection (never queued).
  setMemberActive: async (hotelId, userId, active) => {
    const { data, error } = await supabase.from('memberships').update({ active })
      .match({ hotel_id: hotelId, user_id: userId }).select('user_id')
    if (error) throw friendlyError(error)
    if (Array.isArray(data) && !data.length) throw new Error("You cannot change that person's access.")
  },
  signOutStaff: async (hotelId, userId) => {
    const { error } = await supabase.rpc('revoke_staff_sessions', { p_hotel: hotelId, p_user: userId })
    if (error) throw friendlyError(error)
  },
}

/**
 * Wrap a write for a button or form: { run, busy, error, setError }.
 * run() resolves { ok, value }; after success every open screen refreshes.
 */
export function useAction(fn) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const run = useCallback(async (...args) => {
    setBusy(true)
    setError(null)
    try {
      const value = await fn(...args)
      changed()
      return { ok: true, value }
    } catch (e) {
      setError(friendlyError(e).message)
      return { ok: false }
    } finally {
      setBusy(false)
    }
  }, [fn])
  return { run, busy, error, setError }
}
