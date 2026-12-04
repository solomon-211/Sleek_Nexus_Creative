// Owner, manager and guest accounts (migrations 003-004): the hotel's
// services catalogue, the guest's own account, service orders that land on
// the bill, and the hotel's replies. Each side sees only its own; what
// crosses over is what the guest sends and the hotel's answer.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers.js'

let t, owner, manager, tenant, stranger, hotel, other, room, booking, otherGuestBooking, laundry, dinner

before(async () => {
  t = await setup()
  owner = await t.newUser('owner@nile.example')
  manager = await t.newUser('manager@nile.example')
  tenant = await t.newUser('mary@guest.example')
  stranger = await t.newUser('someone@guest.example')
  hotel = await t.as(owner, async ({ one }) => (await one(`select public.create_hotel('Nile Breeze', 'Juba', 'Owner') as id`)).id)
  const otherOwner = await t.newUser('owner@other.example')
  other = await t.as(otherOwner, async ({ one }) => (await one(`select public.create_hotel('Other Inn', 'Wau', 'Other') as id`)).id)
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'Manager')`, [hotel, manager])
  const [rt] = await t.admin(`insert into room_types (hotel_id, name, base_rate_usd) values ($1, 'Standard', 55) returning id`, [hotel])
  ;[{ id: room }] = await t.admin(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '204') returning id`, [hotel, rt.id])
  const [{ id: room2 }] = await t.admin(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '205') returning id`, [hotel, rt.id])
  const [mary] = await t.admin(`insert into guests (hotel_id, full_name, phone) values ($1, 'Mary Ayen', '+211 912 345 678') returning id`, [hotel])
  const [deng] = await t.admin(`insert into guests (hotel_id, full_name, phone) values ($1, 'Deng Mabior', '+211 920 111 222') returning id`, [hotel])
  ;[{ id: booking }] = await t.admin(`insert into bookings (hotel_id, room_id, guest_id, check_in, check_out, rate_usd, status, checked_in_at)
    values ($1, $2, $3, current_date, current_date + 3, 55, 'checked_in', now()) returning id`, [hotel, room, mary.id])
  ;[{ id: otherGuestBooking }] = await t.admin(`insert into bookings (hotel_id, room_id, guest_id, check_in, check_out, rate_usd, status)
    values ($1, $2, $3, current_date, current_date + 2, 55, 'checked_in') returning id`, [hotel, room2, deng.id])
})

const ref = (id) => id.slice(0, 8).toUpperCase()

test('the owner and manager keep the services catalogue; nobody else can', async () => {
  ;[{ id: laundry }] = await t.as(owner, ({ q }) => q(`insert into hotel_services (hotel_id, name, category, price_usd, unit) values ($1, 'Laundry', 'laundry', 3, 'per kg') returning id`, [hotel]))
  ;[{ id: dinner }] = await t.as(manager, ({ q }) => q(`insert into hotel_services (hotel_id, name, category, price_usd) values ($1, 'Dinner', 'food', 12) returning id`, [hotel]))
  await t.as(manager, ({ q }) => q(`insert into hotel_services (hotel_id, name, available) values ($1, 'Airport pickup', false)`, [hotel]))
  const err = await t.fails(t.as(stranger, ({ q }) => q(`insert into hotel_services (hotel_id, name) values ($1, 'Sneaky')`, [hotel])))
  assert.match(err.message, /row-level security/)
  assert.equal((await t.as(manager, ({ q }) => q('select * from hotel_services'))).length, 3)
  assert.equal((await t.as(stranger, ({ q }) => q('select * from hotel_services'))).length, 0)
})

test('the public website lists the hotel\'s available services', async () => {
  await t.as(owner, ({ q }) => q(`update hotels set listed = true, slug = 'nile-breeze' where id = $1`, [hotel]))
  const list = await t.as(null, async ({ one }) => (await one('select public.public_hotels() as h')).h)
  const nile = list.find((h) => h.slug === 'nile-breeze')
  assert.deepEqual(nile.services.map((s) => s.name).sort(), ['Dinner', 'Laundry'])
})

test('a tenant account sees nothing until it links a stay with the booking reference and phone', async () => {
  assert.deepEqual(await t.as(tenant, async ({ one }) => (await one('select public.tenant_overview() as o')).o), [])
  // A tenant is not staff: no staff table opens to them.
  for (const table of ['guests', 'bookings', 'payments', 'service_requests', 'memberships', 'rooms']) {
    assert.equal((await t.as(tenant, ({ q }) => q(`select * from ${table}`))).length, 0, table)
  }
  const miss = await t.as(tenant, async ({ one }) => (await one('select public.tenant_link_stay($1, $2) as r', [ref(booking), '+211 999 999 999'])).r)
  assert.equal(miss, null)
  const linked = await t.as(tenant, async ({ one }) => (await one('select public.tenant_link_stay($1, $2) as r', [ref(booking).toLowerCase(), '0912 345 678'])).r)
  assert.equal(linked.hotel_name, 'Nile Breeze')
})

test('the tenant sees their own stay and bill, and the services; never another guest\'s', async () => {
  const [h] = await t.as(tenant, async ({ one }) => (await one('select public.tenant_overview() as o')).o)
  assert.equal(h.hotel.name, 'Nile Breeze')
  assert.deepEqual(h.stays.map((s) => s.reference), [ref(booking)])
  assert.equal(h.stays[0].total_usd, 165)
  assert.deepEqual(h.services.map((s) => s.name).sort(), ['Dinner', 'Laundry']) // not the unavailable one
  assert.ok(!JSON.stringify(h).includes('Deng'))
  // The services table opens to them now, for their hotel only.
  assert.equal((await t.as(tenant, ({ q }) => q('select * from hotel_services'))).length, 3)
})

test('a tenant orders a service; the desk delivers it; it lands on the bill once', async () => {
  const id = await t.as(tenant, async ({ one }) => (await one('select public.tenant_order_service($1, $2, 2, $3) as id', [hotel, laundry, 'Shirts please'])).id)
  const [req] = await t.as(manager, ({ q }) => q('select kind, source, quantity, booking_id, room_id from service_requests where id = $1', [id]))
  assert.deepEqual(req, { kind: 'other', source: 'tenant_app', quantity: 2, booking_id: booking, room_id: room })
  await t.as(manager, ({ q }) => q(`update service_requests set status = 'done' where id = $1`, [id]))
  await t.as(manager, ({ q }) => q(`update service_requests set status = 'open' where id = $1`, [id]))
  await t.as(manager, ({ q }) => q(`update service_requests set status = 'done' where id = $1`, [id]))
  const charges = await t.as(manager, ({ q }) => q('select description, quantity, unit_usd from charges where booking_id = $1', [booking]))
  assert.deepEqual(charges.map((c) => [c.description, Number(c.quantity), Number(c.unit_usd)]), [['Laundry', 2, 3]])
  const [h] = await t.as(tenant, async ({ one }) => (await one('select public.tenant_overview() as o')).o)
  assert.equal(h.stays[0].total_usd, 171)
  assert.equal(h.requests[0].service, 'Laundry')
  // A food order goes to the desk as room service.
  const d = await t.as(tenant, async ({ one }) => (await one('select public.tenant_order_service($1, $2) as id', [hotel, dinner])).id)
  assert.equal((await t.as(manager, ({ one }) => one('select kind from service_requests where id = $1', [d]))).kind, 'room_service')
})

test('tenant requests need a checked-in stay at that hotel, and are limited', async () => {
  let err = await t.fails(t.as(stranger, ({ q }) => q(`select public.tenant_request($1, 'towels')`, [hotel])))
  assert.match(err.message, /not linked/)
  err = await t.fails(t.as(tenant, ({ q }) => q(`select public.tenant_order_service($1, $2)`, [other, laundry])))
  assert.match(err.message, /not linked/)
  const id = await t.as(tenant, async ({ one }) => (await one(`select public.tenant_request($1, 'towels', 'Two more') as id`, [hotel])).id)
  // The manager and the owner see it, and reply; the guest sees the reply.
  assert.equal((await t.as(owner, ({ q }) => q('select * from service_requests where id = $1', [id]))).length, 1)
  await t.as(owner, ({ q }) => q(`update service_requests set response = '  Two towels on their way. ' where id = $1`, [id]))
  const [h] = await t.as(tenant, async ({ one }) => (await one('select public.tenant_overview() as o')).o)
  const mine = h.requests.find((r) => r.id === id)
  assert.equal(mine.response, 'Two towels on their way.')
  assert.equal(mine.status, 'acknowledged') // answering means "on it"
  const [stamp] = await t.admin('select responded_by, responded_at from service_requests where id = $1', [id])
  assert.equal(stamp.responded_by, owner); assert.ok(stamp.responded_at)
  for (let i = 0; i < 3; i++) await t.as(tenant, ({ q }) => q(`select public.tenant_request($1, 'cleaning')`, [hotel])) // 5 open now
  err = await t.fails(t.as(tenant, ({ q }) => q(`select public.tenant_request($1, 'cleaning')`, [hotel])))
  assert.match(err.message, /Too many open requests/)
  // After check-out, no new requests.
  await t.admin(`update bookings set status = 'checked_out' where id = $1`, [booking])
  err = await t.fails(t.as(tenant, ({ q }) => q(`select public.tenant_request($1, 'towels')`, [hotel])))
  assert.match(err.message, /once you have checked in/)
})

test('guessing booking references is limited', async () => {
  for (let i = 0; i < 5; i++) assert.equal(await t.as(stranger, async ({ one }) => (await one('select public.tenant_link_stay($1, $2) as r', ['AAAAAAAA', '0912000000'])).r), null)
  const err = await t.fails(t.as(stranger, ({ q }) => q('select public.tenant_link_stay($1, $2)', [ref(otherGuestBooking), '0920111222'])))
  assert.match(err.message, /Too many tries/)
})

test('the hotel never sees guest accounts; the guest sees only their own', async () => {
  assert.equal((await t.as(manager, ({ q }) => q('select * from tenants'))).length, 0)
  assert.equal((await t.as(owner, ({ q }) => q('select * from tenants'))).length, 0)
  assert.equal((await t.as(tenant, ({ q }) => q('select * from tenants'))).length, 1)
  await t.as(tenant, ({ q }) => q(`select public.tenant_update_profile('Mary A. Ayen', '+211 912 345 678')`))
  assert.equal((await t.as(tenant, ({ one }) => one('select full_name from tenants'))).full_name, 'Mary A. Ayen')
})

test('Small plan: an owner and a manager', async () => {
  const o = await t.newUser('o@small.example'); const m = await t.newUser('m@small.example')
  const h = await t.as(o, async ({ one }) => (await one(`select public.create_hotel('Small One', 'Yei', 'O') as id`)).id)
  await t.admin(`update hotels set plan = 'small' where id = $1`, [h])
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'M')`, [h, m])
  assert.equal((await t.as(m, ({ q }) => q('select * from hotels where id = $1', [h]))).length, 1)
})

test('a guest books from their own account: linked straight away, one guest record per hotel', async () => {
  // A brand-new guest account (no stays yet) books at a listed hotel.
  const newcomer = await t.newUser('newcomer@guest.example')
  const types = await t.admin('select id from room_types where hotel_id = $1', [hotel])
  let err = await t.fails(t.as(newcomer, ({ q }) => q(`select public.tenant_book('nile-breeze', $1, current_date + 40, current_date + 42)`, [types[0].id])))
  assert.match(err.message, /name and a phone/)
  const r1 = await t.as(newcomer, async ({ one }) => (await one(`select public.tenant_book('nile-breeze', $1, current_date + 40, current_date + 42, 1, 'Late arrival', 'Akol Deng', '+211 955 000 111') as r`, [types[0].id])).r)
  assert.equal(r1.nights, 2)
  assert.match(r1.reference, /^[0-9A-F]{8}$/)
  // The second booking reuses the same guest record, and both show in the account.
  await t.as(newcomer, ({ q }) => q(`select public.tenant_book('nile-breeze', $1, current_date + 50, current_date + 51)`, [types[0].id]))
  const [h] = await t.as(newcomer, async ({ one }) => (await one('select public.tenant_overview() as o')).o)
  assert.equal(h.stays.length, 2)
  assert.equal((await t.admin(`select count(*)::int n from guests where hotel_id = $1 and full_name = 'Akol Deng'`, [hotel]))[0].n, 1)
  // The manager sees it as an online booking.
  const [b] = await t.as(manager, ({ q }) => q(`select source, status from bookings where upper(substr(id::text, 1, 8)) = $1`, [r1.reference]))
  assert.deepEqual(b, { source: 'online', status: 'reserved' })
})

test('a guest cancels their own upcoming booking, and only theirs', async () => {
  const newcomer = await t.newUser('canceller@guest.example')
  const [type] = await t.admin('select id from room_types where hotel_id = $1', [hotel])
  const r = await t.as(newcomer, async ({ one }) => (await one(`select public.tenant_book('nile-breeze', $1, current_date + 60, current_date + 61, 1, null, 'Nyibol Garang', '+211 955 000 222') as r`, [type.id])).r)
  const [{ id }] = await t.admin(`select id from bookings where upper(substr(id::text, 1, 8)) = $1`, [r.reference])
  let err = await t.fails(t.as(stranger, ({ q }) => q('select public.tenant_cancel_booking($1)', [id])))
  assert.match(err.message, /not on your account/)
  await t.as(newcomer, ({ q }) => q('select public.tenant_cancel_booking($1)', [id]))
  assert.equal((await t.admin('select status from bookings where id = $1', [id]))[0].status, 'cancelled')
  err = await t.fails(t.as(newcomer, ({ q }) => q('select public.tenant_cancel_booking($1)', [id])))
  assert.match(err.message, /Only an upcoming booking/)
})
