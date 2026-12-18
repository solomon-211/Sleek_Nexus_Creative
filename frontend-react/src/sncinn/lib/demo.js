// The SNCInn demo: a stand-in for Supabase that runs entirely in the browser,
// with a sample hotel ("Nile Breeze Hotel", Juba) whose bookings are dated
// around today. It answers the same calls the real app makes (the subset of
// the supabase-js query builder SNCInn uses) and applies the same rules as
// the database in sncinn/supabase/migrations: no double-bookings, check-in /
// check-out moving room status, cleaning tasks, the bill, role permissions,
// and the audit trail. Changes last until the browser tab is closed.
//
// Nothing here is real customer data: every name and number is made up.

import { accessFor } from './plans'
import { WRITE, canRead } from './access'

const SAVE_KEY = 'sncinn-demo-state-v12' // bump when the sample data's shape changes

// Sign-in accounts for the demo hotel, one shared password. Every plan has
// the same three accounts, each with its own door: the owner (tracks the
// hotel), the manager (runs it) and a guest with their own account.
// They only exist in the browser; real accounts live in Supabase.
export const DEMO_PASSWORD = 'SNCInn@2026'
const A = (email, plan, role, name) => ({ email, plan, role, name, door: role === 'tenant' ? 'tenant' : role === 'owner' ? 'owner' : 'manager' })
export const DEMO_ACCOUNTS = ['small', 'medium', 'custom'].flatMap((p) => {
  const plan = p === 'custom' ? 'large' : p
  return [A(`owner@${p}.demo`, plan, 'owner', 'Rebecca Nyandeng'), A(`manager@${p}.demo`, plan, 'manager', 'Achol Deng'), A(`guest@${p}.demo`, plan, 'tenant', 'Sarah Johnson')]
})
export const DEMO_PLAN_NAMES = { small: 'Small', medium: 'Medium', large: 'Custom' }
const DEMO_USER = { id: '00000000-0000-4000-8000-000000000001', email: 'demo@sncinn.app' }
// The guest's own account (Sarah Johnson, staying in suite 301).
const DEMO_TENANT = { id: '00000000-0000-4000-8000-000000000002', email: 'guest@sncinn.app' }

// ─── Dates relative to today ─────────────────────────────────────────────────
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const dayOffset = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
const tsOffset = (days, hour = 10, min = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, min, 0, 0); return d.toISOString() }
const minsAgo = (m) => new Date(Date.now() - m * 60_000).toISOString()
const nights = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
const uuid = () => crypto.randomUUID()
const code = (n) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')

// ─── Sample hotel ────────────────────────────────────────────────────────────
function seed() {
  const hotelId = uuid()
  const staff = [
    { user_id: DEMO_USER.id, role: 'manager', full_name: 'You (demo manager)', phone: '+211 920 000 001' },
    { user_id: uuid(), role: 'owner', full_name: 'Rebecca Nyandeng', phone: '+211 920 000 002' },
    { user_id: uuid(), role: 'manager', full_name: 'Grace Akech (night manager)', phone: '+211 920 000 004' },
  ]
  const [, owner, grace] = staff
  // Earlier sample entries name the managers as who did the work.
  const james = staff[0], mary = staff[0]
  const db = {
    hotels: [{
      id: hotelId, name: 'Nile Breeze Hotel', city: 'Juba', address: 'Ministries Road', phone: '+211 920 000 100', email: 'stay@nilebreeze.example',
      exchange_rate: 4500, checkout_time: '11:00:00', invoice_footer: 'Thank you for staying with us. This is a demo invoice.',
      join_code: code(8), plan: 'medium', created_by: owner.user_id, created_at: tsOffset(-120),
      listed: true, slug: 'nile-breeze-hotel',
      description: 'A calm 16-room hotel a short walk from the Nile, with river-view suites, a garden restaurant and reliable power and Wi-Fi. A sample hotel for the SNCInn demo.',
      amenities: ['Free Wi-Fi', '24-hour power', 'Air conditioning', 'Restaurant', 'Airport pickup', 'Secure parking', 'Laundry', 'Mobile money accepted'],
      photos: [{ url: '/images/sncinn-courtyard.jpg', caption: 'The courtyard and pool by the river at sunset', category: 'grounds' }],
    }],
    // seed_role: the person's role on the Custom plan, restored when switching back
    memberships: staff.map((s, i) => ({ hotel_id: hotelId, ...s, seed_role: s.role, seed_name: s.full_name, active: true, created_at: tsOffset(-120 + i * 3) })),
    // (owner, manager, guest: no other staff accounts)
    parked: [], // people set aside while the hotel is on the one-account Small plan
    room_types: [], rooms: [], guests: [], bookings: [], charges: [], payments: [],
    service_requests: [], housekeeping_tasks: [], maintenance_logs: [], maintenance_schedules: [], audit_log: [], work_orders: [],
    hotel_services: [], tenants: [], who: 'staff', // who: the signed-in account, staff or the guest
  }
  // T: add a room type (name, nightly rate in USD, how many it sleeps).
  const T = (name, rate, capacity, description) => {
    const type = {
      id: uuid(), hotel_id: hotelId, name, base_rate_usd: rate, capacity, description,
      photo_url: null, created_at: tsOffset(-120),
    }
    db.room_types.push(type)
    return type
  }
  const std = T('Standard', 55, 2, 'Double bed, AC, en-suite shower')
  const dlx = T('Deluxe', 85, 2, 'King bed, AC, balcony, work desk')
  const ste = T('Executive Suite', 140, 3, 'Separate lounge, river view, minibar')
  const rooms = {}
  // R: add a room of a type, on a floor. Each room has its own QR code token.
  const R = (number, type, floor) => {
    const room = {
      id: uuid(), hotel_id: hotelId, room_type_id: type.id, number, floor,
      status: 'available', qr_token: code(12), notes: null, created_at: tsOffset(-120),
    }
    db.rooms.push(room)
    rooms[number] = room
    return room
  }
  ;['101', '102', '103', '104', '105', '106', '107', '108'].forEach((n) => R(n, std, '1'))
  ;['201', '202', '203', '204', '205', '206'].forEach((n) => R(n, dlx, '2'))
  ;['301', '302'].forEach((n) => R(n, ste, '3'))

  const people = [
    ['Deng Mabior', '+211 912 345 601', 'South Sudanese', 'national_id'], ['Achol Garang', '+211 912 345 602', 'South Sudanese', 'national_id'],
    ['Samuel Okello', '+256 772 100 203', 'Ugandan', 'passport'], ['Nyakim Gatluak', '+211 912 345 604', 'South Sudanese', 'national_id'],
    ['Abraham Kuol', '+211 912 345 605', 'South Sudanese', 'driving_licence'], ['Fatuma Hassan', '+254 722 300 406', 'Kenyan', 'passport'],
    ['John Lokuji', '+211 912 345 607', 'South Sudanese', 'national_id'], ['Elizabeth Ayen', '+211 912 345 608', 'South Sudanese', 'national_id'],
    ['Michael Tesfaye', '+251 911 500 609', 'Ethiopian', 'passport'], ['Sarah Johnson', '+44 7700 900 610', 'British', 'passport'],
    ['Peter Majok', '+211 912 345 611', 'South Sudanese', 'national_id'], ['Agnes Poni', '+211 912 345 612', 'South Sudanese', 'national_id'],
    ['Joseph Wol', '+211 912 345 613', 'South Sudanese', 'national_id'], ['Amira Osman', '+249 912 700 614', 'Sudanese', 'passport'],
    ['David Mayen', '+211 912 345 615', 'South Sudanese', 'national_id'], ['Christine Juan', '+211 912 345 616', 'South Sudanese', 'national_id'],
    ['Kevin Mwangi', '+254 733 800 617', 'Kenyan', 'passport'], ['Martha Akuol', '+211 912 345 618', 'South Sudanese', 'national_id'],
    ['Thomas Bol', '+211 912 345 619', 'South Sudanese', 'national_id'], ['Anna Lemi', '+211 912 345 620', 'South Sudanese', 'national_id'],
  ]
  const guests = people.map(([full_name, phone, nationality, id_type], i) => {
    const g = { id: uuid(), hotel_id: hotelId, full_name, phone, email: null, nationality, id_type, id_number: `${id_type === 'passport' ? 'P' : 'SS'}${100200 + i * 37}`, id_photo_path: null, notes: i === 9 ? 'Prefers a quiet room, high floor' : null, created_at: tsOffset(-60 + i) }
    db.guests.push(g)
    return g
  })
  const rateOf = (room) => db.room_types.find((t) => t.id === room.room_type_id).base_rate_usd
  // Two managers share the desk; each past check-in/out names the one who did
  // it. Stored as 'day' / 'night' and turned into the right person when read,
  // because the demo's seats change with the account and plan you pick.
  let shift = 0
  const B = (guest, room, inOff, outOff, status, extra = {}) => {
    const by = shift++ % 3 === 2 ? 'night' : 'day'
    const outBy = shift % 2 ? 'night' : 'day'
    const b = {
      id: uuid(), hotel_id: hotelId, room_id: room.id, guest_id: guest.id, check_in: dayOffset(inOff), check_out: dayOffset(outOff),
      adults: extra.adults ?? 1, children: 0, source: extra.source ?? 'walk_in', status, rate_usd: extra.rate ?? rateOf(room),
      company: extra.company ?? null, notes: null, checked_in_at: ['checked_in', 'checked_out'].includes(status) ? tsOffset(inOff, 14, 20) : null,
      checked_out_at: status === 'checked_out' ? tsOffset(outOff, 10, 45) : null, created_by: james.user_id, created_at: tsOffset(inOff - 3, 9),
      checked_in_by: ['checked_in', 'checked_out'].includes(status) ? by : null, checked_out_by: status === 'checked_out' ? outBy : null,
    }
    db.bookings.push(b)
    return b
  }
  const P = (b, amount, currency, method, daysAgo, by = james) => db.payments.push({
    id: uuid(), hotel_id: hotelId, booking_id: b.id, amount, currency, exchange_rate: 4500, method, reference: method === 'mobile_money' ? `MM${code(8)}` : null,
    amount_usd: currency === 'USD' ? amount : Math.round((amount / 4500) * 100) / 100, received_by: by.user_id, created_at: tsOffset(-daysAgo, 11, 15),
  })
  // C: put an extra on a booking's bill (description, how many, price each in USD).
  const C = (b, description, quantity, unit, daysAgo) => db.charges.push({
    id: uuid(), hotel_id: hotelId, booking_id: b.id, description, quantity, unit_usd: unit,
    amount_usd: Math.round(quantity * unit * 100) / 100,
    created_by: grace.user_id, created_at: tsOffset(-daysAgo, 20),
  })

  // Past stays over the last month, paid in a mix of USD and SSP.
  const past = [['101', -28, -25], ['202', -27, -24], ['301', -26, -22], ['103', -24, -21], ['204', -22, -20], ['105', -21, -18], ['203', -20, -16], ['102', -18, -15],
    ['302', -17, -14], ['206', -15, -12], ['104', -14, -11], ['201', -12, -9], ['106', -11, -8], ['205', -9, -6], ['107', -8, -5], ['202', -6, -3], ['108', -5, -2], ['301', -4, -1]]
  past.forEach(([n, a, b], i) => {
    const bk = B(guests[i % guests.length], rooms[n], a, b, 'checked_out', { source: ['walk_in', 'phone', 'online', 'corporate'][i % 4], company: i % 4 === 3 ? 'UN Mission (demo)' : null })
    const total = nights(bk.check_in, bk.check_out) * bk.rate_usd
    if (i % 3 === 0) C(bk, 'Dinner', 2, 12, -b)
    const extra = i % 3 === 0 ? 24 : 0
    if (i % 2) P(bk, total + extra, 'USD', i % 4 === 1 ? 'cash' : 'bank_transfer', -b)
    else P(bk, Math.round((total + extra) * 4500), 'SSP', 'mobile_money', -b)
  })
  // In house now.
  const inHouse = [
    [guests[0], '102', -2, 2], [guests[2], '104', -1, 3], [guests[5], '201', -3, 1], [guests[8], '203', -1, 4, { company: 'WFP Logistics (demo)', source: 'corporate' }],
    [guests[9], '301', -2, 3, { source: 'online', adults: 2 }], [guests[11], '106', -4, 0], [guests[13], '205', -2, 0], [guests[15], '108', -1, 2], [guests[16], '206', 0, 2],
  ]
  inHouse.forEach(([g, n, a, b, extra]) => {
    const bk = B(g, rooms[n], a, b, 'checked_in', extra)
    rooms[n].status = 'occupied'
    // Deposit for the nights already slept: odd stays paid in USD cash, even ones in SSP by mobile money.
    if (a < 0) {
      const owed = -a * bk.rate_usd
      if (a % 2) P(bk, owed, 'USD', 'cash', 0)
      else P(bk, owed * 4500, 'SSP', 'mobile_money', 0)
    }
    if (n === '301') { C(bk, 'Room service', 3, 18, 1); C(bk, 'Laundry', 1, 15, 0) }
    if (n === '201') C(bk, 'Airport transfer', 1, 30, 2)
  })
  // Arriving today and soon.
  B(guests[3], rooms['103'], 0, 2, 'reserved', { source: 'phone' })
  B(guests[6], rooms['202'], 0, 3, 'reserved', { source: 'online', adults: 2 })
  B(guests[17], rooms['302'], 1, 5, 'reserved', { source: 'corporate', company: 'UNICEF (demo)' })
  B(guests[18], rooms['105'], 2, 4, 'reserved')
  B(guests[19], rooms['204'], 3, 7, 'reserved', { source: 'online' })
  B(guests[4], rooms['101'], 5, 8, 'reserved', { source: 'phone' })

  // Housekeeping, requests, maintenance.
  rooms['107'].status = 'dirty'
  rooms['202'].status = 'cleaning'
  rooms['105'].status = 'available'
  rooms['204'].status = 'out_of_service'
  // task: a room on today's cleaning list (pending, in progress or done).
  const task = (n, kind, status, extra = {}) => db.housekeeping_tasks.push({
    id: uuid(), hotel_id: hotelId, room_id: rooms[n].id, booking_id: null, kind, status,
    assigned_to: extra.to ?? null, due_date: dayOffset(0), notes: extra.notes ?? null,
    created_at: minsAgo(extra.ago ?? 90),
    completed_at: status === 'done' ? minsAgo(30) : null,
  })
  task('107', 'checkout_clean', 'pending', { ago: 120 })
  task('202', 'checkout_clean', 'in_progress', { ago: 200 })
  task('301', 'stayover_clean', 'pending', { notes: 'Guest asked for service after 2pm' })
  task('108', 'checkout_clean', 'done', { ago: 400 })
  // req: a guest request from room n, made `ago` minutes ago. `extra` adds
  // the rest when it is an order or has a reply (service_id, booking_id, response...).
  const req = (n, kind, status, ago, note, source = 'guest_qr', urgency = 'normal', extra = {}) => db.service_requests.push({
    id: uuid(), hotel_id: hotelId, room_id: rooms[n].id, kind, note, status, source, urgency,
    assigned_to: null, service_id: null, quantity: 1, booking_id: null, charged_at: null,
    ...extra,
    created_at: minsAgo(ago),
    acknowledged_at: status !== 'open' ? minsAgo(ago - 5) : null,
    completed_at: status === 'done' ? minsAgo(ago - 20) : null,
  })
  req('301', 'towels', 'open', 4, 'Two extra towels please')
  req('104', 'maintenance', 'open', 26, 'The AC is making a loud noise', 'guest_qr', 'urgent')
  req('203', 'room_service', 'acknowledged', 12, 'Tea and sandwiches for two')
  req('201', 'cleaning', 'done', 180, null)
  db.maintenance_logs.push(
    { id: uuid(), hotel_id: hotelId, room_id: rooms['204'].id, title: 'Bathroom leak under the sink', description: 'Pipe joint loose; water on floor', priority: 'high', status: 'in_progress', assigned_to: null, cost_usd: null, reported_by: mary.user_id, created_at: tsOffset(-1, 8), resolved_at: null },
    { id: uuid(), hotel_id: hotelId, room_id: rooms['104'].id, title: 'AC noisy', description: 'Reported by guest via QR', priority: 'normal', status: 'open', assigned_to: null, cost_usd: null, reported_by: grace.user_id, created_at: minsAgo(20), resolved_at: null },
    { id: uuid(), hotel_id: hotelId, room_id: null, title: 'Generator fuel filter replaced', description: 'Routine', priority: 'normal', status: 'resolved', assigned_to: null, cost_usd: 35, reported_by: owner.user_id, created_at: tsOffset(-6, 9), resolved_at: tsOffset(-6, 15) },
  )
  db.maintenance_schedules.push(
    { id: uuid(), hotel_id: hotelId, title: 'Service the generator', room_id: null, every_days: 30, next_due: dayOffset(-1), last_done: dayOffset(-31), created_at: tsOffset(-90) },
    { id: uuid(), hotel_id: hotelId, title: 'Clean AC filters (all rooms)', room_id: null, every_days: 60, next_due: dayOffset(5), last_done: dayOffset(-55), created_at: tsOffset(-90) },
    { id: uuid(), hotel_id: hotelId, title: 'Water tank inspection', room_id: null, every_days: 90, next_due: dayOffset(40), last_done: dayOffset(-50), created_at: tsOffset(-90) },
  )
  // What the hotel offers beyond the room: on the website and in the guest's account.
  // S: a service the hotel offers (name, category, price in USD and per what).
  const S = (name, category, price, unit, description, sort) => {
    const service = {
      id: uuid(), hotel_id: hotelId, name, category, price_usd: price, unit, description,
      available: true, sort, created_at: tsOffset(-100),
    }
    db.hotel_services.push(service)
    return service
  }
  const breakfast = S('Breakfast in your room', 'food', 8, 'per person', 'Eggs, bread, fruit and tea or coffee, 6:30 to 10:00.', 1)
  S('Dinner from the garden restaurant', 'food', 12, 'per plate', 'Grilled fish or chicken with rice or kisra, salad.', 2)
  S('Laundry and ironing', 'laundry', 3, 'per kg', 'Back the same evening if handed in by 10:00.', 3)
  S('Airport pickup or drop-off', 'transport', 25, 'per trip', 'Juba International Airport, any time. Book 2 hours ahead.', 4)
  S('Driver for the day', 'transport', 60, 'per day', 'Car and driver around Juba, 8 hours.', 5)
  S('Massage', 'wellness', 30, 'per hour', 'In your room or by the pool, by appointment.', 6)
  S('Meeting room', 'business', 40, 'per half day', 'Seats 12, projector, Wi-Fi and tea break.', 7)
  S('Nile boat trip', 'tours', 35, 'per person', 'Two hours on the river at sunset, with a guide.', 8)
  // The guest with her own account: Sarah Johnson, in suite 301, with an
  // order the hotel has already answered.
  const sarah = guests[9]
  const sarahStay = db.bookings.find((b) => b.guest_id === sarah.id && b.status === 'checked_in')
  db.tenants.push({ user_id: DEMO_TENANT.id, hotel_id: hotelId, guest_id: sarah.id, full_name: sarah.full_name, phone: sarah.phone, created_at: tsOffset(-2, 15) })
  // Her history: a stay last month (paid) and one booked for later this month.
  const before = B(sarah, rooms['205'], -40, -37, 'checked_out', { source: 'online' })
  P(before, 3 * before.rate_usd, 'USD', 'card', 37)
  B(sarah, rooms['302'], 18, 21, 'reserved', { source: 'online', adults: 2 })

  // A loyal regular with every kind of history, to show what a guest's page
  // holds: Daniel Akech, UN logistics officer, staying with the hotel since
  // the summer. Six past stays (one paid by his employer), a cancellation, a
  // no-show, a stay now, and one booked ahead; extras, service orders that
  // went on his bill, payments in USD, SSP, mobile money and bank transfer,
  // and requests the hotel answered.
  const daniel = { id: uuid(), hotel_id: hotelId, full_name: 'Daniel Akech Malual', phone: '+211 915 222 333', email: 'daniel.akech@example.org',
    nationality: 'South Sudanese', id_type: 'national_id', id_number: 'SS204187', id_photo_path: null,
    notes: 'Regular. Likes room 101, early breakfast at 6:30, no pork.', created_at: tsOffset(-150, 9) }
  db.guests.push(daniel)
  const svcNamed = (n) => db.hotel_services.find((x) => x.name.startsWith(n))
  const D = 24 * 60 // minutes in a day
  // A delivered order: the request, and the charge it put on his bill.
  const order = (n, b, service, qty, ago, note, reply) => (C(b, service.name, qty, service.price_usd, Math.round(ago / D)), req(n, service.category === 'food' ? 'room_service' : 'other', 'done', ago, note, 'tenant_app', 'normal',
    { service_id: service.id, quantity: qty, booking_id: b.id, charged_at: minsAgo(ago - 20), response: reply, responded_at: reply ? minsAgo(ago - 4) : null }))
  const ask = (n, b, kind, ago, note, reply, status = 'done', urgency = 'normal') => req(n, kind, status, ago, note, 'tenant_app', urgency,
    { booking_id: b.id, response: reply, responded_at: reply ? minsAgo(ago - 3) : null })
  // Pays the whole bill (room + extras), in USD or in pounds.
  const settle = (b, currency, method, daysAgo, share = 1) => {
    const total = nights(b.check_in, b.check_out) * b.rate_usd + db.charges.filter((c) => c.booking_id === b.id).reduce((t, c) => t + c.amount_usd, 0)
    P(b, currency === 'USD' ? Math.round(total * share * 100) / 100 : Math.round(total * share * 4500), currency, method, daysAgo)
  }
  // 1. First stay, mid-July: 4 nights, paid in cash USD.
  const d1 = B(daniel, rooms['301'], -140, -136, 'checked_out', { source: 'phone' })
  C(d1, 'Breakfast in your room', 4, 8, 139); C(d1, 'Airport pickup or drop-off', 1, 25, 140)
  settle(d1, 'USD', 'cash', 136)
  // 2. August, work trip paid by his employer by bank transfer.
  const d2 = B(daniel, rooms['202'], -110, -105, 'checked_out', { source: 'corporate', company: 'UNMISS Logistics (demo)' })
  order('202', d2, svcNamed('Laundry'), 4, 108 * D, 'Work shirts, please', 'Collected. Back this evening by 7.')
  order('202', d2, svcNamed('Meeting room'), 1, 107 * D, 'Thursday morning, 8 people', 'Booked for Thursday 8:00. Tea at 10:00.')
  settle(d2, 'USD', 'bank_transfer', 104)
  // 3. Early September: weekend, paid by mobile money in pounds.
  const d3 = B(daniel, rooms['101'], -95, -93, 'checked_out', { source: 'online' })
  ask('101', d3, 'maintenance', 94 * D, 'The shower is only cold', 'Sorry! Our technician is coming now.', 'done', 'urgent')
  order('101', d3, svcNamed('Dinner'), 2, 94 * D - 300, 'For two, at 8 pm', 'On its way at 8.')
  settle(d3, 'SSP', 'mobile_money', 93)
  // 4. A booking he cancelled.
  B(daniel, rooms['204'], -80, -77, 'cancelled', { source: 'online' })
  // 5. Late September: 6 nights, with a boat trip and laundry.
  const d5 = B(daniel, rooms['101'], -70, -64, 'checked_out', { source: 'phone', adults: 2 })
  order('101', d5, svcNamed('Nile boat trip'), 2, 66 * D, 'Sunset trip for two', 'Booked for Saturday 17:30. Meet at reception.')
  order('101', d5, svcNamed('Laundry'), 3, 68 * D, null, null)
  ask('101', d5, 'towels', 69 * D, 'Two more towels please', 'Brought up.')
  settle(d5, 'USD', 'cash', 64, 0.6); settle(d5, 'SSP', 'mobile_money', 64, 0.4)
  // 6. A night he booked but never arrived for.
  B(daniel, rooms['103'], -50, -49, 'no_show', { source: 'phone' })
  // 7. Mid-October: 3 nights, driver for a day.
  const d7 = B(daniel, rooms['203'], -45, -42, 'checked_out', { source: 'online' })
  order('203', d7, svcNamed('Driver'), 1, 44 * D, 'To the ministries and back', 'Driver Lado waits for you at 8:00.')
  settle(d7, 'USD', 'card', 42)
  // 8. Staying now, in his favourite room 101: 5 nights, part paid.
  const d8 = B(daniel, rooms['101'], -2, 3, 'checked_in', { source: 'phone' })
  rooms['101'].status = 'occupied'
  order('101', d8, svcNamed('Breakfast'), 2, 22 * 60, '6:30 please, no pork', 'Ready at 6:30 tomorrow.')
  P(d8, 2 * d8.rate_usd, 'USD', 'cash', 2) // the first two nights; the rest at check-out
  ask('101', d8, 'cleaning', 50, 'Please clean the room while I am out', 'We will clean it at 10:00.', 'acknowledged')
  req('101', 'room_service', 'open', 8, 'Two bottles of water please', 'tenant_app', 'normal', { service_id: null, booking_id: d8.id })
  // 9. Booked ahead for next month.
  B(daniel, rooms['206'], 30, 34, 'reserved', { source: 'phone', adults: 1 })
  req('301', 'room_service', 'acknowledged', 35, 'No sugar in the tea, please', 'tenant_app', 'normal',
    { service_id: breakfast.id, quantity: 2, booking_id: sarahStay.id, response: 'Noted, no sugar. Breakfast reaches your room at 7:30.', responded_at: minsAgo(30) })

  // ── Three more hotels on the SNCInn website ────────────────────────────────
  // Listed in the hotel directory, each with its own rooms, rates and
  // services, so visitors (and guests booking from their account) can choose
  // between towns. Run by other hotels' teams, not part of this demo account.
  const OTHER_HOTELS = [
    {
      name: 'Bahr el Ghazal Lodge', city: 'Wau', address: 'Jebel Kheir Road', slug: 'bahr-el-ghazal-lodge', phone: '+211 920 300 410', email: 'stay@bahrelghazal.example',
      description: 'A friendly 12-room lodge in the heart of Wau, with a shaded garden restaurant, solar power through the night and quick airport transfers. A sample hotel for the SNCInn demo.',
      amenities: ['Free Wi-Fi', 'Solar power', 'Garden restaurant', 'Laundry', 'Airport pickup', 'Mobile money accepted'],
      types: [['Standard', 40, 2, 'Double bed, fan and AC, en-suite shower', 8], ['Deluxe', 65, 2, 'King bed, AC, garden view, work desk', 4]],
      services: [['Breakfast in your room', 'food', 6, 'per person', 'Tea, bread, eggs and fruit, 6:30 to 9:30.'], ['Laundry', 'laundry', 2, 'per kg', 'Back the same day if handed in by 9:00.'],
        ['Airport pickup or drop-off', 'transport', 15, 'per trip', 'Wau Airport, any time. Book an hour ahead.'], ['Dinner', 'food', 10, 'per plate', 'Grilled tilapia or goat with rice or kisra.']],
    },
    {
      name: 'Torit Green Gardens', city: 'Torit', address: 'Hospital Road', slug: 'torit-green-gardens', phone: '+211 920 400 520', email: 'hello@toritgardens.example',
      description: 'Ten quiet rooms set in green gardens, five minutes from the town centre. Family rooms, secure parking and 24-hour power. A sample hotel for the SNCInn demo.',
      amenities: ['24-hour power', 'Free Wi-Fi', 'Secure parking', 'Family rooms', 'Restaurant', 'Mobile money accepted'],
      types: [['Standard', 35, 2, 'Double bed, AC, en-suite shower', 6], ['Family room', 60, 4, 'Two double beds, AC, sitting area', 4]],
      services: [['Breakfast', 'food', 5, 'per person', 'Served in the garden, 7:00 to 10:00.'], ['Car with driver', 'transport', 50, 'per day', 'Around Torit and to the hills, 8 hours.'],
        ['Laundry and ironing', 'laundry', 2, 'per kg', 'Ready the next morning.']],
    },
    {
      name: 'Nimule Riverside Inn', city: 'Nimule', address: 'Border Road, by the Nile', slug: 'nimule-riverside-inn', phone: '+211 920 500 630', email: 'book@nimuleriverside.example',
      description: 'Fourteen rooms on the banks of the Nile near the Uganda border, with river-view suites, a conference hall and a terrace bar. Generator backup all night. A sample hotel for the SNCInn demo.',
      amenities: ['River view', 'Conference hall', 'Restaurant & bar', 'Free Wi-Fi', 'Generator backup', 'Secure parking'],
      types: [['Standard', 45, 2, 'Double bed, AC, en-suite shower', 10], ['River-view Suite', 90, 3, 'King bed, lounge, balcony over the Nile', 4]],
      services: [['Nile boat trip', 'tours', 25, 'per person', 'Two hours on the river at sunset.'], ['Meeting room', 'business', 30, 'per half day', 'Seats 30, projector and tea break.'],
        ['Dinner on the terrace', 'food', 12, 'per plate', 'Fresh Nile perch, chips or rice.']],
    },
  ]
  for (const h of OTHER_HOTELS) {
    const id = uuid()
    db.hotels.push({
      id, name: h.name, city: h.city, address: h.address, phone: h.phone, email: h.email,
      exchange_rate: 4500, checkout_time: '11:00:00', invoice_footer: null, join_code: code(8), plan: 'medium',
      created_by: null, created_at: tsOffset(-200), listed: true, slug: h.slug, description: h.description, amenities: h.amenities, photos: [],
    })
    // Room types, then that many rooms of each type (101, 102... then 201, 202...).
    h.types.forEach(([name, rate, capacity, description, count], floor) => {
      const type = { id: uuid(), hotel_id: id, name, base_rate_usd: rate, capacity, description, photo_url: null, created_at: tsOffset(-200) }
      db.room_types.push(type)
      for (let i = 1; i <= count; i++) {
        db.rooms.push({
          id: uuid(), hotel_id: id, room_type_id: type.id, number: `${floor + 1}${String(i).padStart(2, '0')}`, floor: String(floor + 1),
          status: 'available', qr_token: code(12), notes: null, created_at: tsOffset(-200),
        })
      }
    })
    h.services.forEach(([name, category, price, unit, description], i) => {
      db.hotel_services.push({ id: uuid(), hotel_id: id, name, category, price_usd: price, unit, description, available: true, sort: i + 1, created_at: tsOffset(-200) })
    })
  }

  // A few audit entries so the trail is not empty.
  db.audit_log.push(
    { id: 3, hotel_id: hotelId, actor: owner.user_id, action: 'update', table_name: 'hotels', record_id: hotelId, details: { exchange_rate: { from: 4200, to: 4500 } }, created_at: tsOffset(-7, 9) },
    { id: 2, hotel_id: hotelId, actor: owner.user_id, action: 'update', table_name: 'memberships', record_id: grace.user_id, details: { role: { from: null, to: 'receptionist' } }, created_at: tsOffset(-30, 9) },
    { id: 1, hotel_id: hotelId, actor: owner.user_id, action: 'insert', table_name: 'room_types', record_id: dlx.id, details: { name: 'Deluxe', base_rate_usd: 85 }, created_at: tsOffset(-120, 9) },
  )
  return db
}

// ─── Rules (mirroring the database) ──────────────────────────────────────────
// Who may write: the same declaration the database follows (lib/access.js).
const WRITE_ROLES = WRITE
const AUDITED = new Set(['hotels', 'memberships', 'rooms', 'room_types', 'bookings', 'charges', 'payments', 'work_orders', 'hotel_services'])
const denied = () => ({ code: '42501', message: 'new row violates row-level security policy' })
const raise = (message) => ({ code: 'P0001', message })

export function createDemoClient() {
  let db
  try { db = JSON.parse(sessionStorage.getItem(SAVE_KEY)) } catch { db = null }
  if (!db) db = seed()
  const save = () => { try { sessionStorage.setItem(SAVE_KEY, JSON.stringify(db)) } catch { /* storage full or blocked */ } }
  save()
  const listeners = []
  let auditId = Math.max(0, ...db.audit_log.map((a) => a.id)) + 1

  const me = () => db.memberships.find((m) => m.user_id === DEMO_USER.id)
  // Put the hotel on a plan: Small keeps the owner and one manager (you, or
  // the owner when you are the owner); bigger plans also have the night manager.
  const applyPlan = (plan) => {
    db.hotels[0].plan = plan
    db.parked ??= []
    const access = accessFor(plan)
    if (db.parked.length) { db.memberships.push(...db.parked); db.parked = [] }
    const mine = me()
    if (!access.roles.includes(mine.role)) mine.role = 'manager'
    for (const m of db.memberships) if (m !== mine && m.seed_role) { m.role = m.seed_role; m.full_name = m.seed_name }
    // Signed in as the owner: the sample owner is you, so that seat is the day manager.
    if (mine.role === 'owner') {
      const seat = db.memberships.find((m) => m !== mine && m.seed_role === 'owner')
      if (seat) { seat.role = 'manager'; seat.full_name = 'Achol Deng' }
    }
    if (access.accounts === 2) {
      const owner = db.memberships.find((m) => m !== mine && m.seed_role === 'owner')
      db.parked.push(...db.memberships.filter((m) => m !== mine && m !== owner))
      db.memberships = [mine, owner]
      // You are the manager: the other account is the owner. You are the owner: it is the manager.
      if (mine.role === 'owner') { owner.role = 'manager'; owner.full_name = 'Achol Deng' }
    }
  }
  // 'day' = the day manager (you, or Achol Deng when you are the owner);
  // 'night' = Grace, the night manager, where the plan has a second manager.
  const whoDid = (v) => {
    if (v !== 'day' && v !== 'night') return v ?? null
    const managers = db.memberships.filter((m) => m.role === 'manager')
    const day = managers.find((m) => m.user_id === DEMO_USER.id) ?? managers[0]
    const night = managers.find((m) => m.seed_name?.startsWith('Grace')) ?? day
    return (v === 'night' ? night : day)?.user_id ?? null
  }
  // The guest's account is not staff: it has no role, so no staff table opens.
  const myRole = () => (db.who === 'tenant' ? null : me()?.role)
  const roomStatus = (id, status, only) => {
    const r = db.rooms.find((x) => x.id === id)
    if (r && (!only || only.includes(r.status))) r.status = status
  }
  const audit = (table, action, row, details) => {
    if (!AUDITED.has(table)) return
    db.audit_log.unshift({ id: auditId++, hotel_id: table === 'hotels' ? row.id : row.hotel_id, actor: DEMO_USER.id, action, table_name: table, record_id: row.id ?? row.user_id, details, created_at: new Date().toISOString() })
  }

  // ── computed columns and views
  const derive = (table, row) => {
    if (table === 'charges') row.amount_usd = Math.round(Number(row.quantity ?? 1) * Number(row.unit_usd) * 100) / 100
    if (table === 'payments') row.amount_usd = row.currency === 'USD' ? Number(row.amount) : Math.round((Number(row.amount) / Number(row.exchange_rate)) * 100) / 100
    return row
  }
  const view = (name) => {
    if (name === 'booking_folios') {
      return db.bookings.map((b) => {
        const n = nights(b.check_in, b.check_out)
        const room = Math.round(n * Number(b.rate_usd) * 100) / 100
        const extras = db.charges.filter((c) => c.booking_id === b.id).reduce((s, c) => s + Number(c.amount_usd), 0)
        const paid = db.payments.filter((p) => p.booking_id === b.id).reduce((s, p) => s + Number(p.amount_usd), 0)
        return { booking_id: b.id, hotel_id: b.hotel_id, nights: n, room_total_usd: room, extras_total_usd: extras, total_usd: room + extras, paid_usd: paid, balance_usd: Math.round((room + extras - paid) * 100) / 100 }
      })
    }
    if (name === 'service_requests_live') {
      return db.service_requests.map((r) => ({
        ...r,
        escalated: (r.status === 'open' && Date.parse(r.created_at) < Date.now() - (r.urgency === 'urgent' ? 5 : 15) * 60_000)
          || (r.status === 'acknowledged' && Date.parse(r.acknowledged_at) < Date.now() - 60 * 60_000),
      }))
    }
    if (name === 'hotel_secrets') return db.hotels.map((h) => ({ hotel_id: h.id, join_code: h.join_code }))
    return db[name]
  }
  // What the signed-in role may read: the same rules as the database
  // (lib/access.js READ). Your own membership row is always readable.
  const visible = (name) => {
    const role = myRole()
    if (name === 'tenants' && db.who === 'tenant') return db.tenants.filter((t) => t.user_id === DEMO_TENANT.id)
    if (name === 'memberships' && db.who === 'tenant') return []
    return view(name).filter((row) => (name === 'memberships' && row.user_id === DEMO_USER.id) || canRead(name, role, row, DEMO_USER.id))
  }

  // ── inserts / updates / deletes with the database's rules
  const DEFAULTS = {
    rooms: () => ({ status: 'available', qr_token: code(12), notes: null, floor: null }),
    bookings: () => ({ status: 'reserved', adults: 1, children: 0, source: 'walk_in', created_by: DEMO_USER.id, checked_in_at: null, checked_out_at: null, checked_in_by: null, checked_out_by: null }),
    charges: () => ({ quantity: 1, created_by: DEMO_USER.id }),
    payments: () => ({ received_by: DEMO_USER.id }),
    service_requests: () => ({ status: 'open', source: 'staff', urgency: 'normal', assigned_to: null, acknowledged_at: null, completed_at: null }),
    housekeeping_tasks: () => ({ status: 'pending', kind: 'checkout_clean', due_date: dayOffset(0), completed_at: null }),
    maintenance_logs: () => ({ status: 'open', priority: 'normal', reported_by: DEMO_USER.id, resolved_at: null }),
    work_orders: () => ({ status: 'open', priority: 'normal', assigned_by: DEMO_USER.id, staff_note: null, started_at: null, completed_at: null, details: null, location: null, room_id: null, due_at: null }),
  }

  const overlaps = (b, ignoreId) => db.bookings.some((x) => x.id !== ignoreId && x.room_id === b.room_id
    && ['reserved', 'checked_in'].includes(x.status) && x.check_in < b.check_out && b.check_in < x.check_out)

  function doInsert(table, values) {
    if (WRITE_ROLES[table] && !WRITE_ROLES[table].includes(myRole())) return { error: denied() }
    const rows = (Array.isArray(values) ? values : [values]).map((v) => derive(table, {
      id: uuid(), created_at: new Date().toISOString(), ...(DEFAULTS[table]?.() ?? {}), ...v,
    }))
    for (const row of rows) {
      if (db[table].some((x) => x.id === row.id)) return { error: { code: '23505', message: 'duplicate key value' } }
      if (table === 'rooms' && db.rooms.some((x) => x.hotel_id === row.hotel_id && x.number === row.number)) return { error: { code: '23505', message: 'duplicate room number' } }
      if (table === 'rooms') {
        const lim = { small: 15, medium: 50 }[db.hotels.find((h) => h.id === row.hotel_id)?.plan]
        if (lim && db.rooms.filter((x) => x.hotel_id === row.hotel_id).length >= lim) return { error: raise(`Your plan includes up to ${lim} rooms. Upgrade to add more.`) }
      }
      if (table === 'room_types' && db.room_types.some((x) => x.hotel_id === row.hotel_id && x.name === row.name)) return { error: { code: '23505', message: 'duplicate room type' } }
      if (table === 'bookings') {
        if (row.check_out <= row.check_in) return { error: { code: '23514', message: 'Check-out must be after check-in' } }
        if (['reserved', 'checked_in'].includes(row.status) && overlaps(row)) return { error: { code: '23P01', message: 'conflicting key value violates exclusion constraint' } }
      }
    }
    if (rows.some((row) => !canRead(table, myRole(), row, DEMO_USER.id))) return { error: denied() }
    rows.forEach((row) => { db[table].push(row); audit(table, 'insert', row, row) })
    return { data: rows }
  }

  function bookingFlow(old, next) {
    // Only check-in / check-out write who did it (as the database does).
    next.checked_in_by = old.checked_in_by ?? null
    next.checked_out_by = old.checked_out_by ?? null
    if (next.status === old.status) return null
    if (next.status === 'checked_in') {
      if (old.status !== 'reserved') return raise(`Only a reserved booking can be checked in (this one is ${old.status})`)
      next.checked_in_at = new Date().toISOString(); next.checked_in_by = DEMO_USER.id; roomStatus(next.room_id, 'occupied')
    } else if (next.status === 'checked_out') {
      if (old.status !== 'checked_in') return raise(`Only a checked-in booking can be checked out (this one is ${old.status})`)
      next.checked_out_at = new Date().toISOString(); next.checked_out_by = DEMO_USER.id; roomStatus(next.room_id, 'dirty')
      db.housekeeping_tasks.push({ id: uuid(), hotel_id: next.hotel_id, room_id: next.room_id, booking_id: next.id, kind: 'checkout_clean', status: 'pending', assigned_to: null, due_date: dayOffset(0), notes: null, created_at: new Date().toISOString(), completed_at: null })
    } else if (['checked_out', 'cancelled', 'no_show'].includes(old.status)) {
      return raise(`A ${old.status} booking cannot be changed back`)
    } else if (['cancelled', 'no_show'].includes(next.status) && old.status !== 'reserved') {
      return raise('Only a reserved booking can be cancelled or marked no-show')
    }
    return null
  }

  const targets0 = (table, match) => db[table].filter(match)
  function doUpdate(table, values, match) {
    const role = myRole()
    let allowed = WRITE_ROLES[table]?.includes(role)
    if (table === 'work_orders') allowed = Boolean(role) // assignees update their own (checked below)
    if (table === 'memberships' && targets0(table, match).every((m) => m.user_id === DEMO_USER.id)) allowed = true // your own name and phone
    if (table === 'payments') allowed = role === 'owner'
    // like RLS: rows you may not see or change are invisible to the update
    const targets = db[table].filter(match).filter((r) => table === 'memberships' || canRead(table, role, r, DEMO_USER.id))
    if (!allowed) return { data: [] }
    for (const old of targets) {
      const next = derive(table, { ...old, ...values })
      if (table === 'bookings') {
        if (next.check_out <= next.check_in) return { error: { code: '23514', message: 'Check-out must be after check-in' } }
        if (['reserved', 'checked_in'].includes(next.status) && overlaps(next, old.id)) return { error: { code: '23P01', message: 'exclusion' } }
        const err = bookingFlow(old, next); if (err) return { error: err }
      }
      if (table === 'housekeeping_tasks') {
        if (next.status === 'in_progress' && old.status === 'pending') roomStatus(next.room_id, 'cleaning', ['dirty'])
        if (next.status === 'done' && old.status !== 'done') {
          next.completed_at = new Date().toISOString()
          if (['checkout_clean', 'deep_clean', 'inspection'].includes(next.kind)) roomStatus(next.room_id, 'available', ['dirty', 'cleaning'])
        }
      }
      if (table === 'service_requests') {
        // The hotel's reply: stamped, and answering a new request means "on it".
        if ('response' in values && values.response !== old.response) {
          next.responded_at = next.response ? new Date().toISOString() : null
          if (next.response && next.status === 'open') { next.status = 'acknowledged'; next.acknowledged_at = new Date().toISOString() }
        }
        if (next.status === 'open' && old.status === 'done') { next.completed_at = null; next.acknowledged_at = null; next.created_at = new Date().toISOString() }
        if (next.status === 'acknowledged' && old.status === 'open') next.acknowledged_at = new Date().toISOString()
        if (next.status === 'done' && old.status !== 'done') {
          next.completed_at = new Date().toISOString(); next.acknowledged_at ??= next.completed_at
          // A delivered service order goes on the guest's bill, once.
          const svc = next.service_id && db.hotel_services.find((x) => x.id === next.service_id)
          if (svc && next.booking_id && !next.charged_at && svc.price_usd > 0) {
            db.charges.push(derive('charges', { id: uuid(), hotel_id: next.hotel_id, booking_id: next.booking_id, description: svc.name, quantity: next.quantity ?? 1, unit_usd: svc.price_usd, created_by: DEMO_USER.id, created_at: next.completed_at }))
            next.charged_at = next.completed_at
          }
        }
      }
      if (table === 'work_orders') {
        const manager = ['owner', 'manager'].includes(role)
        if (!manager) {
          if (old.assigned_to !== DEMO_USER.id) return { data: [] }
          const fixed = ['title', 'details', 'room_id', 'location', 'priority', 'due_at', 'assigned_to']
          if (fixed.some((k) => k in values && values[k] !== old[k])) return { error: raise('Only a manager can change what the task is, where, or who does it') }
        }
        if (next.status === 'in_progress' && old.status === 'open') next.started_at = new Date().toISOString()
        if (next.status === 'done' && old.status !== 'done') { next.completed_at = new Date().toISOString(); next.started_at ??= next.completed_at }
        if (next.status !== 'done') next.completed_at = null
      }
      if (table === 'maintenance_logs' && next.status === 'resolved' && old.status !== 'resolved') next.resolved_at = new Date().toISOString()
      if (table === 'hotels' && next.plan !== old.plan) return { error: raise('Plans are changed by Sleek Nexus Creative. Contact us to upgrade.') }
      if (!['memberships', 'hotels'].includes(table) && !canRead(table, role, next, DEMO_USER.id)) return { error: denied() } // WITH CHECK
      if (table === 'memberships') {
        if (next.hotel_id !== old.hotel_id || next.user_id !== old.user_id) return { error: raise('A membership cannot be moved to another hotel or person') }
        if (next.active !== undefined && (next.active !== false) !== (old.active !== false)) {
          if (next.user_id === DEMO_USER.id) return { error: raise('You cannot switch off your own access') }
          if (old.role === 'owner' && role !== 'owner') return { error: raise("Only an owner can switch an owner's access on or off") }
          next.disabled_at = next.active === false ? new Date().toISOString() : null
        }
        if (next.user_id === DEMO_USER.id && next.role !== old.role) return { error: raise('You cannot change your own role') }
        if ((next.role === 'owner' || old.role === 'owner') && next.role !== old.role && role !== 'owner') return { error: raise('Only an owner can grant or remove the owner role') }
      }
      const changed = Object.fromEntries(Object.keys(values).filter((k) => old[k] !== next[k]).map((k) => [k, { from: old[k], to: next[k] }]))
      Object.assign(old, next)
      if (Object.keys(changed).length) audit(table, 'update', old, changed)
    }
    return { data: targets }
  }

  function doDelete(table, match) {
    const role = myRole()
    const allowed = table === 'payments' ? role === 'owner' : ['owner', 'manager'].includes(role)
    if (!allowed) return { data: [] }
    const targets = db[table].filter(match)
    if (table === 'memberships' && targets.some((m) => m.role === 'owner') && role !== 'owner') return { error: raise('Only an owner can remove an owner') }
    db[table] = db[table].filter((r) => !targets.includes(r))
    targets.forEach((r) => audit(table, 'delete', r, r))
    return { data: targets }
  }

  // ── a small query builder, shaped like supabase-js
  function from(table) {
    const q = { table, filters: [], orders: [], limit: null, single: null, embeds: [], op: 'select', values: null }
    const api = {
      select(cols = '*') { q.embeds = parseEmbeds(cols); return api },
      insert(values) { q.op = 'insert'; q.values = values; return api },
      update(values) { q.op = 'update'; q.values = values; return api },
      delete() { q.op = 'delete'; return api },
      eq(c, v) { q.filters.push((r) => get(r, c) === v || String(get(r, c)) === String(v)); return api },
      neq(c, v) { q.filters.push((r) => get(r, c) !== v); return api },
      in(c, vs) { q.filters.push((r) => vs.includes(get(r, c))); return api },
      lt(c, v) { q.filters.push((r) => get(r, c) < v); return api },
      lte(c, v) { q.filters.push((r) => get(r, c) <= v); return api },
      gt(c, v) { q.filters.push((r) => get(r, c) > v); return api },
      gte(c, v) { q.filters.push((r) => get(r, c) >= v); return api },
      ilike(c, pattern) { const re = likeRe(pattern); q.filters.push((r) => re.test(String(get(r, c) ?? ''))); return api },
      or(expr) { const parts = parseOr(expr); q.filters.push((r) => parts.some((p) => p(r))); return api },
      match(obj) { Object.entries(obj).forEach(([c, v]) => api.eq(c, v)); return api },
      order(c, { ascending = true } = {}) { q.orders.push([c, ascending]); return api },
      limit(n) { q.limit = n; return api },
      single() { q.single = 'one'; return api },
      maybeSingle() { q.single = 'maybe'; return api },
      then(resolve, reject) { return Promise.resolve().then(() => run(q)).then(resolve, reject) },
    }
    return api
  }

  function run(q) {
    const match = (r) => q.filters.every((f) => f(r))
    let res
    if (q.op === 'insert') res = doInsert(q.table, q.values)
    else if (q.op === 'update') res = doUpdate(q.table, q.values, match)
    else if (q.op === 'delete') res = doDelete(q.table, match)
    if (res) {
      save()
      return res.error ? { data: null, error: res.error } : { data: null, error: null }
    }
    // select: embed related rows first (filters may look into them), then filter.
    let rows = visible(q.table).map((r) => embed(r, q.embeds))
    rows = rows.filter((r) => q.embeds.every((e) => !e.inner || r[e.name])).filter(match)
    for (const [c, asc] of [...q.orders].reverse()) {
      rows.sort((a, b) => { const x = get(a, c); const y = get(b, c); return (x === y ? 0 : x == null ? 1 : y == null ? -1 : x < y ? -1 : 1) * (asc ? 1 : -1) })
    }
    if (q.limit) rows = rows.slice(0, q.limit)
    rows = JSON.parse(JSON.stringify(rows)) // callers get copies, like a real response
    if (q.table === 'bookings') for (const b of rows) { b.checked_in_by = whoDid(b.checked_in_by); b.checked_out_by = whoDid(b.checked_out_by) }
    if (q.single) {
      if (rows.length === 1) return { data: rows[0], error: null }
      if (q.single === 'maybe' && rows.length === 0) return { data: null, error: null }
      return { data: null, error: { code: 'PGRST116', message: 'Not found' } }
    }
    return { data: rows, error: null }
  }

  // related row for an embed like "rooms(number)" on bookings -> bookings.room_id
  function embed(row, embeds) {
    if (!embeds.length) return row
    const out = { ...row }
    for (const e of embeds) {
      const fk = `${e.name.replace(/s$/, '')}_id`
      const target = db[e.name]?.find((x) => x.id === row[fk])
      out[e.name] = target ? embed(target, e.children) : null
    }
    return out
  }

  // ── functions (rpc)
  const rpc = async (fn, args = {}) => {
    const out = (() => {
      if (fn === 'guest_room_info') {
        const r = db.rooms.find((x) => x.qr_token === args.p_token)
        return { data: r ? [{ hotel_name: db.hotels.find((h) => h.id === r.hotel_id).name, room_number: r.number }] : [] }
      }
      if (fn === 'guest_stay') {
        const r = db.rooms.find((x) => x.qr_token === args.p_token)
        if (!r) return { data: null }
        const h = db.hotels.find((x) => x.id === r.hotel_id)
        const b = db.bookings.filter((x) => x.room_id === r.id && x.status === 'checked_in').sort((x, y) => (y.checked_in_at ?? '').localeCompare(x.checked_in_at ?? ''))[0]
        const f = b && view('booking_folios').find((x) => x.booking_id === b.id)
        const since = b?.checked_in_at ?? new Date(Date.now() - 3 * 86_400_000).toISOString()
        return {
          data: {
            hotel: { name: h.name, phone: h.phone, checkout_time: h.checkout_time, exchange_rate: h.exchange_rate },
            room: { number: r.number, type: db.room_types.find((t) => t.id === r.room_type_id)?.name },
            stay: b ? {
              first_name: db.guests.find((g) => g.id === b.guest_id)?.full_name.split(' ')[0],
              check_in: b.check_in, check_out: b.check_out, nights: f.nights,
              total_usd: f.total_usd, paid_usd: f.paid_usd, balance_usd: f.balance_usd,
              extras: db.charges.filter((c) => c.booking_id === b.id).map((c) => ({ description: c.description, amount_usd: c.amount_usd })),
            } : null,
            requests: db.service_requests.filter((q) => q.room_id === r.id && q.created_at >= since)
              .sort((x, y) => y.created_at.localeCompare(x.created_at))
              .map((q) => ({ kind: q.kind, note: q.note, urgency: q.urgency, status: q.status, created_at: q.created_at })),
          },
        }
      }
      if (fn === 'public_hotels') {
        return {
          data: db.hotels.filter((h) => h.listed && h.slug).map((h) => {
            const types = db.room_types.filter((t) => t.hotel_id === h.id).sort((a, b) => a.base_rate_usd - b.base_rate_usd)
            return {
              demo: true, slug: h.slug, name: h.name, city: h.city, address: h.address, phone: h.phone, email: h.email,
              description: h.description, amenities: h.amenities ?? [], photos: h.photos ?? [], checkout_time: h.checkout_time, exchange_rate: h.exchange_rate,
              rooms: db.rooms.filter((r) => r.hotel_id === h.id).length, from_usd: types[0]?.base_rate_usd ?? null,
              room_types: types.map((t) => ({ id: t.id, name: t.name, rate_usd: t.base_rate_usd, capacity: t.capacity, description: t.description, photo_url: t.photo_url ?? null })),
              services: (db.hotel_services ?? []).filter((x) => x.hotel_id === h.id && x.available).sort((a, b) => a.sort - b.sort).map(({ name, description, category, price_usd, unit }) => ({ name, description, category, price_usd, unit })),
            }
          }),
        }
      }
      if (fn === 'request_booking') {
        const h = db.hotels.find((x) => x.slug === args.p_slug && x.listed)
        if (!h) return { error: raise('This hotel is not taking online bookings') }
        const t = db.room_types.find((x) => x.id === args.p_room_type && x.hotel_id === h.id)
        if (!t) return { error: raise('Choose a room type') }
        const today = dayOffset(0)
        if (!args.p_check_in || args.p_check_in < today || args.p_check_out <= args.p_check_in || nights(args.p_check_in, args.p_check_out) > 30) {
          return { error: raise('Choose valid dates (up to 30 nights, starting today or later)') }
        }
        if ((args.p_name ?? '').trim().length < 2 || (args.p_phone ?? '').trim().length < 6) return { error: raise('Enter your name and a phone number the hotel can call') }
        if ((args.p_adults ?? 1) > t.capacity) return { error: raise(`This room sleeps up to ${t.capacity}`) }
        const want = { check_in: args.p_check_in, check_out: args.p_check_out }
        const room = db.rooms.filter((r) => r.hotel_id === h.id && r.room_type_id === t.id && r.status !== 'out_of_service')
          .sort((a, b) => a.number.localeCompare(b.number))
          .find((r) => !overlaps({ ...want, room_id: r.id }))
        if (!room) return { error: raise(`No ${t.name} rooms are free for those dates. Try other dates or another room type.`) }
        const g = { id: uuid(), hotel_id: h.id, full_name: args.p_name.trim(), phone: args.p_phone.trim(), email: args.p_email || null, nationality: null, id_type: null, id_number: null, id_photo_path: null, notes: null, created_at: new Date().toISOString() }
        db.guests.push(g)
        const b = { id: uuid(), hotel_id: h.id, room_id: room.id, guest_id: g.id, ...want, adults: args.p_adults ?? 1, children: 0, source: 'online', status: 'reserved', rate_usd: t.base_rate_usd, company: null, notes: args.p_note ? `Online request. ${args.p_note}` : null, checked_in_at: null, checked_out_at: null, created_by: null, created_at: new Date().toISOString() }
        db.bookings.push(b)
        audit('bookings', 'insert', b, { source: 'online', check_in: b.check_in, check_out: b.check_out })
        return { data: b.id.slice(0, 8).toUpperCase() }
      }
      if (fn === 'submit_guest_request') {
        const r = db.rooms.find((x) => x.qr_token === args.p_token)
        if (!r) return { error: raise('This QR code is not valid') }
        const row = { id: uuid(), hotel_id: r.hotel_id, room_id: r.id, kind: args.p_kind, note: args.p_note, urgency: ['low', 'normal', 'urgent'].includes(args.p_urgency) ? args.p_urgency : 'normal', status: 'open', source: 'guest_qr', assigned_to: null, created_at: new Date().toISOString(), acknowledged_at: null, completed_at: null }
        db.service_requests.push(row)
        listeners.forEach((l) => l.table === 'service_requests' && l.cb({ eventType: 'INSERT', new: row }))
        return { data: row.id }
      }
      if (fn === 'rotate_join_code') {
        if (!['owner', 'manager'].includes(myRole())) return { error: raise('Only an owner or manager can do that') }
        const h = db.hotels.find((x) => x.id === args.p_hotel); h.join_code = code(8); return { data: h.join_code }
      }
      if (fn === 'note_sign_in') return { data: null }
      if (fn === 'staff_sign_ins') {
        if (!['owner', 'manager'].includes(myRole())) return { data: [] }
        // Sample history: you just now, most of the team recently, one person never.
        return { data: db.memberships.filter((m) => m.hotel_id === args.p_hotel).map((m, i) => ({
          user_id: m.user_id,
          last_login_at: m.user_id === DEMO_USER.id ? new Date().toISOString() : i === 4 ? null : tsOffset(-(i * 7 + 3), 8),
        })) }
      }
      if (fn === 'revoke_staff_sessions') {
        if (!['owner', 'manager'].includes(myRole())) return { error: raise('Only an owner or manager can do that') }
        const t = db.memberships.find((m) => m.hotel_id === args.p_hotel && m.user_id === args.p_user)
        if (!t) return { error: raise("That person is not on this hotel's team") }
        if (t.role === 'owner' && myRole() !== 'owner') return { error: raise('Only an owner can sign out an owner') }
        return { data: null } // in the live app their open sessions end at once
      }
      if (['revoke_my_sessions', 'mfa_issue_recovery_codes', 'mfa_use_recovery_code', 'mfa_recovery_codes_left'].includes(fn)) {
        return { error: raise('Not available in the demo') }
      }
      if (fn === 'complete_schedule') {
        if (!['owner', 'manager', 'maintenance'].includes(myRole())) return { error: raise('Not allowed') }
        const s = db.maintenance_schedules.find((x) => x.id === args.p_schedule)
        s.last_done = dayOffset(0)
        const d = new Date(); d.setDate(d.getDate() + s.every_days); s.next_due = iso(d)
        return { data: null }
      }
      if (fn === 'create_hotel') {
        const id = uuid()
        db.hotels.push({ id, name: args.p_name, city: args.p_city, address: null, phone: args.p_phone, email: null, exchange_rate: 4500, checkout_time: '11:00:00', invoice_footer: null, join_code: code(8), plan: 'pilot', created_by: DEMO_USER.id, created_at: new Date().toISOString() })
        db.memberships.push({ hotel_id: id, user_id: DEMO_USER.id, role: 'owner', full_name: args.p_full_name, phone: args.p_phone, created_at: new Date().toISOString() })
        return { data: id }
      }
      if (fn === 'join_hotel') return { error: raise('In the demo you are already on the team.') }
      if (fn.startsWith('tenant_')) return tenantRpc(fn, args)
      return { error: raise(`Unknown function ${fn}`) }
    })()
    save()
    return { data: out.data ?? null, error: out.error ?? null }
  }

  // ── the guest's own account (mirrors the tenant_* database functions)
  const digits = (p) => String(p ?? '').replace(/\D/g, '').slice(-7)
  const myLinks = () => (db.who === 'tenant' ? db.tenants.filter((t) => t.user_id === DEMO_TENANT.id) : [])
  const currentStay = (hotelId) => {
    const link = myLinks().find((t) => t.hotel_id === hotelId)
    if (!link) return { error: raise('This account is not linked to that hotel') }
    const b = db.bookings.find((x) => x.guest_id === link.guest_id && x.hotel_id === hotelId && x.status === 'checked_in')
    return b ? { b } : { error: raise('Requests and orders open once you have checked in.') }
  }
  const tooMany = (b) => db.service_requests.filter((q) => q.booking_id === b.id && q.status !== 'done' && Date.parse(q.created_at) > Date.now() - 3_600_000).length >= 5
  const addRequest = (b, row) => {
    const full = { id: uuid(), hotel_id: b.hotel_id, room_id: b.room_id, booking_id: b.id, note: null, urgency: 'normal', status: 'open', source: 'tenant_app', assigned_to: null, service_id: null, quantity: 1, charged_at: null, created_at: new Date().toISOString(), acknowledged_at: null, completed_at: null, ...row }
    db.service_requests.push(full)
    listeners.forEach((l) => l.table === 'service_requests' && l.cb({ eventType: 'INSERT', new: full }))
    return { data: full.id }
  }
  function tenantRpc(fn, args) {
    if (fn === 'tenant_overview') {
      // Everything the guest's account shows, hotel by hotel (mirrors the
      // tenant_overview() database function).
      const folios = view('booking_folios')
      const LIVE = ['reserved', 'checked_in', 'checked_out']

      // One stay, with its bill: room nights, extras, payments, balance.
      const stayView = (b) => {
        const bill = folios.find((x) => x.booking_id === b.id)
        const room = db.rooms.find((x) => x.id === b.room_id)
        const type = db.room_types.find((x) => x.id === room.room_type_id)
        return {
          id: b.id,
          reference: b.id.slice(0, 8).toUpperCase(),
          status: b.status,
          check_in: b.check_in,
          check_out: b.check_out,
          room: room.number,
          room_type: type?.name,
          nights: bill.nights,
          room_total_usd: bill.room_total_usd,
          extras_total_usd: bill.extras_total_usd,
          total_usd: bill.total_usd,
          paid_usd: bill.paid_usd,
          balance_usd: bill.balance_usd,
          charges: db.charges
            .filter((c) => c.booking_id === b.id)
            .map(({ description, quantity, unit_usd, amount_usd, created_at }) => ({ description, quantity, unit_usd, amount_usd, created_at })),
          payments: db.payments
            .filter((p) => p.booking_id === b.id)
            .map(({ amount, currency, amount_usd, method, created_at }) => ({ amount, currency, amount_usd, method, created_at })),
        }
      }

      // One request or order, with the hotel's reply.
      const requestView = (q) => {
        const service = db.hotel_services.find((x) => x.id === q.service_id)
        return {
          id: q.id, kind: q.kind, note: q.note, urgency: q.urgency, status: q.status, created_at: q.created_at,
          quantity: q.quantity,
          service: service?.name ?? null,
          price_usd: service?.price_usd ?? null,
          response: q.response ?? null,
          responded_at: q.responded_at ?? null,
        }
      }

      const hotels = myLinks().map((link) => {
        const h = db.hotels.find((x) => x.id === link.hotel_id)
        const stays = db.bookings
          .filter((b) => b.guest_id === link.guest_id && LIVE.includes(b.status))
          .sort((a, b) => b.check_in.localeCompare(a.check_in))
        const requests = db.service_requests
          .filter((q) => stays.some((b) => b.id === q.booking_id))
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
        const services = db.hotel_services
          .filter((x) => x.hotel_id === h.id && x.available)
          .sort((a, b) => a.sort - b.sort)
          .map(({ id, name, description, category, price_usd, unit }) => ({ id, name, description, category, price_usd, unit }))
        return {
          hotel: {
            id: h.id, name: h.name, city: h.city, address: h.address, phone: h.phone, email: h.email,
            slug: h.listed ? h.slug : null,
            checkout_time: h.checkout_time,
            exchange_rate: h.exchange_rate,
            photo: h.photos?.[0]?.url ?? null,
          },
          guest: { full_name: link.full_name, phone: link.phone },
          stays: stays.map(stayView),
          requests: requests.map(requestView),
          services,
        }
      })
      return { data: hotels }
    }
    if (fn === 'tenant_link_stay') {
      const b = db.bookings.find((x) => x.id.slice(0, 8).toUpperCase() === String(args.p_reference ?? '').trim().toUpperCase() && x.status !== 'cancelled')
      const g = b && db.guests.find((x) => x.id === b.guest_id)
      if (!g || digits(args.p_phone).length < 6 || digits(g.phone) !== digits(args.p_phone)) return { data: null }
      db.tenants = db.tenants.filter((t) => !(t.user_id === DEMO_TENANT.id && t.hotel_id === b.hotel_id))
      db.tenants.push({ user_id: DEMO_TENANT.id, hotel_id: b.hotel_id, guest_id: g.id, full_name: g.full_name, phone: g.phone, created_at: new Date().toISOString() })
      return { data: { hotel_id: b.hotel_id, hotel_name: db.hotels.find((h) => h.id === b.hotel_id).name } }
    }
    if (fn === 'tenant_request') {
      const { b, error } = currentStay(args.p_hotel); if (error) return { error }
      if (tooMany(b)) return { error: raise('Too many open requests. Please call reception.') }
      return addRequest(b, { kind: args.p_kind, note: args.p_note || null, urgency: ['low', 'normal', 'urgent'].includes(args.p_urgency) ? args.p_urgency : 'normal' })
    }
    if (fn === 'tenant_order_service') {
      const { b, error } = currentStay(args.p_hotel); if (error) return { error }
      const sv = db.hotel_services.find((x) => x.id === args.p_service && x.hotel_id === args.p_hotel && x.available)
      if (!sv) return { error: raise('That service is not available') }
      const qty = Number(args.p_quantity ?? 1)
      if (!(qty >= 1 && qty <= 50)) return { error: raise('Choose a quantity from 1 to 50') }
      if (tooMany(b)) return { error: raise('Too many open requests. Please call reception.') }
      return addRequest(b, { kind: sv.category === 'food' ? 'room_service' : 'other', note: args.p_note || null, service_id: sv.id, quantity: qty })
    }
    if (fn === 'tenant_book') {
      const h = db.hotels.find((x) => x.slug === args.p_slug && x.listed)
      if (!h) return { error: raise('This hotel is not taking online bookings') }
      const t = db.room_types.find((x) => x.id === args.p_room_type && x.hotel_id === h.id)
      if (!t) return { error: raise('Choose a room type') }
      const today = dayOffset(0)
      if (!args.p_check_in || args.p_check_in < today || args.p_check_out <= args.p_check_in || nights(args.p_check_in, args.p_check_out) > 30) {
        return { error: raise('Choose valid dates (up to 30 nights, starting today or later)') }
      }
      if ((args.p_adults ?? 1) > t.capacity) return { error: raise(`This room sleeps up to ${t.capacity}`) }
      let link = myLinks().find((x) => x.hotel_id === h.id)
      if (!link) {
        const first = myLinks()[0]
        const name = (args.p_name || first?.full_name || '').trim(); const phone = (args.p_phone || first?.phone || '').trim()
        if (name.length < 2 || phone.length < 6) return { error: raise('Enter your name and a phone number the hotel can call') }
        const g = { id: uuid(), hotel_id: h.id, full_name: name, phone, email: DEMO_TENANT.email, nationality: null, id_type: null, id_number: null, id_photo_path: null, notes: null, created_at: new Date().toISOString() }
        db.guests.push(g)
        link = { user_id: DEMO_TENANT.id, hotel_id: h.id, guest_id: g.id, full_name: name, phone, created_at: new Date().toISOString() }
        db.tenants.push(link)
      }
      const want = { check_in: args.p_check_in, check_out: args.p_check_out }
      const room = db.rooms.filter((r) => r.hotel_id === h.id && r.room_type_id === t.id && r.status !== 'out_of_service')
        .sort((a, b) => a.number.localeCompare(b.number)).find((r) => !overlaps({ ...want, room_id: r.id }))
      if (!room) return { error: raise(`No ${t.name} rooms are free for those dates. Try other dates or another room type.`) }
      const b = { id: uuid(), hotel_id: h.id, room_id: room.id, guest_id: link.guest_id, ...want, adults: args.p_adults ?? 1, children: 0, source: 'online', status: 'reserved', rate_usd: t.base_rate_usd, company: null, notes: args.p_note ? `Booked from the guest account. ${args.p_note}` : null, checked_in_at: null, checked_out_at: null, created_by: null, created_at: new Date().toISOString() }
      db.bookings.push(b)
      audit('bookings', 'insert', b, { source: 'online', check_in: b.check_in, check_out: b.check_out })
      const n = nights(b.check_in, b.check_out)
      return { data: { reference: b.id.slice(0, 8).toUpperCase(), hotel_id: h.id, hotel_name: h.name, nights: n, total_usd: n * t.base_rate_usd } }
    }
    if (fn === 'tenant_cancel_booking') {
      const b = db.bookings.find((x) => x.id === args.p_booking && myLinks().some((t) => t.guest_id === x.guest_id && t.hotel_id === x.hotel_id))
      if (!b) return { error: raise('That booking is not on your account') }
      if (b.status !== 'reserved' || b.check_in < dayOffset(0)) return { error: raise('Only an upcoming booking can be cancelled here. Please call the hotel.') }
      b.status = 'cancelled'
      return { data: null }
    }
    if (fn === 'tenant_update_profile') {
      if ((args.p_full_name ?? '').trim().length < 2) return { error: raise('Enter your name') }
      myLinks().forEach((t) => { t.full_name = args.p_full_name.trim(); t.phone = args.p_phone || null })
      return { data: null }
    }
    return { error: raise(`Unknown function ${fn}`) }
  }

  // ── ID photos stay in memory as data URLs
  const photos = new Map()
  const storage = {
    from: () => ({
      upload: (path, file) => new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => { photos.set(path, reader.result); resolve({ data: { path }, error: null }) }
        reader.onerror = () => resolve({ data: null, error: { message: 'Could not read the photo' } })
        reader.readAsDataURL(file)
      }),
      createSignedUrl: async (path) => ({ data: { signedUrl: photos.get(path) ?? null }, error: null }),
      // Demo hotel photos are kept in the tab as data URLs (already resized).
      getPublicUrl: (path) => ({ data: { publicUrl: photos.get(path) ?? '' } }),
    }),
  }

  // ── realtime: the Shell listens; the demo plays one guest request after a while
  const channel = () => {
    const ch = {
      on: (_type, opts, cb) => { listeners.push({ table: opts.table, cb }); return ch },
      subscribe: () => ch,
    }
    return ch
  }
  let played = false
  const playGuestRequest = () => {
    if (played) return
    played = true
    setTimeout(() => {
      const room = db.rooms.find((r) => r.status === 'occupied')
      if (room) rpc('submit_guest_request', { p_token: room.qr_token, p_kind: 'room_service', p_note: 'Could we have two bottles of water, please?' })
    }, 25_000)
  }

  const session = { user: db.who === 'tenant' ? DEMO_TENANT : DEMO_USER }
  return {
    isDemo: true,
    from,
    rpc,
    storage,
    channel: (...a) => { playGuestRequest(); return channel(...a) },
    removeChannel: () => {},
    auth: {
      getSession: async () => ({ data: { session } }),
      signInWithPassword: async ({ email, password }) => {
        const acct = DEMO_ACCOUNTS.find((a) => a.email === String(email).trim().toLowerCase())
        if (!acct || password !== DEMO_PASSWORD) return { data: null, error: { message: 'Invalid login credentials' } }
        if (acct.role === 'tenant') {
          db.who = 'tenant'
          applyPlan(acct.plan)
          session.user = { ...DEMO_TENANT, email: acct.email }
        } else {
          db.who = 'staff'
          me().role = acct.role
          me().full_name = acct.name
          applyPlan(acct.plan)
          session.user = { ...DEMO_USER, email: acct.email }
        }
        save()
        return { data: { session }, error: null }
      },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => { exitDemo(); return { error: null } },
    },
    // Demo-only: see the app as another role.

    demoSetPlan(plan) { applyPlan(plan); save() },
    demoRole: myRole,
  }
}

// One sample hotel per browser tab, shared by the demo dashboard and the
// public SNCInn website (so a booking made on the website shows up in the demo).
let shared
export function getDemoClient() {
  shared ??= createDemoClient()
  return shared
}

export function exitDemo() {
  try { sessionStorage.removeItem(SAVE_KEY); sessionStorage.removeItem('sncinn-demo') } catch { /* ignore */ }
  window.location.assign('/sncinn/login') // logged out: back to the sign-in doors
}

export function resetDemo() {
  try { sessionStorage.removeItem(SAVE_KEY) } catch { /* ignore */ }
  window.location.assign('/sncinn/demo')
}

// ─── helpers ─────────────────────────────────────────────────────────────────
function get(row, path) {
  return path.split('.').reduce((v, k) => (v == null ? v : v[k]), row)
}

function likeRe(pattern) {
  const body = String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')
  return new RegExp(`^${body}$`, 'i')
}

// "status.neq.done,completed_at.gte.2026-01-01T00:00:00.000Z"
function parseOr(expr) {
  return expr.split(',').map((part) => {
    const [col, op, ...rest] = part.split('.')
    const val = rest.join('.')
    if (op === 'eq') return (r) => String(get(r, col)) === val
    if (op === 'neq') return (r) => String(get(r, col)) !== val
    if (op === 'gte') return (r) => get(r, col) != null && get(r, col) >= val
    if (op === 'lte') return (r) => get(r, col) != null && get(r, col) <= val
    if (op === 'ilike') { const re = likeRe(val); return (r) => re.test(String(get(r, col) ?? '')) }
    return () => false
  })
}

// "*, guests!inner(full_name), rooms(number, room_types(name))" -> embed tree
function parseEmbeds(cols) {
  const out = []
  let depth = 0; let start = 0
  const parts = []
  for (let i = 0; i < cols.length; i++) {
    if (cols[i] === '(') depth++
    else if (cols[i] === ')') depth--
    else if (cols[i] === ',' && depth === 0) { parts.push(cols.slice(start, i)); start = i + 1 }
  }
  parts.push(cols.slice(start))
  for (const raw of parts.map((p) => p.trim())) {
    const m = raw.match(/^([a-z_]+)(!inner)?\((.*)\)$/s)
    if (m) out.push({ name: m[1], inner: Boolean(m[2]), children: parseEmbeds(m[3]) })
  }
  return out
}
