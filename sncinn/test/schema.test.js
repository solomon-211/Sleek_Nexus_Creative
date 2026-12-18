import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers.js'

let t, owner, manager, outsider, hotel, room101, room102, guest

// A hotel with two rooms, its owner and its approved manager, and an outsider
// with a hotel of their own. (Three kinds of account: owner, manager, guest.)
before(async () => {
  t = await setup()
  owner = await t.newUser('owner@example.com')
  manager = await t.newUser('manager@example.com')
  outsider = await t.newUser('other@example.com')

  hotel = await t.as(owner, async ({ one }) => (await one(`select public.create_hotel('Juba Grand', 'Juba', 'Achol Owner') as id`)).id)
  const code = await t.as(owner, async ({ one }) => (await one('select join_code from hotel_secrets where hotel_id = $1', [hotel])).join_code)

  await t.as(manager, ({ q }) => q('select public.join_hotel($1, $2)', [code.toLowerCase(), 'Deng Manager']))
  await t.as(owner, async ({ q }) => {
    await q(`update memberships set role = 'manager' where hotel_id = $1 and user_id = $2`, [hotel, manager])
    const [rt] = await q(`insert into room_types (hotel_id, name, base_rate_usd) values ($1, 'Standard', 60) returning id`, [hotel])
    ;[{ id: room101 }] = await q(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '101') returning id`, [hotel, rt.id])
    ;[{ id: room102 }] = await q(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '102') returning id`, [hotel, rt.id])
  })
  await t.as(outsider, ({ q }) => q(`select public.create_hotel('Malakal Lodge', 'Malakal', 'Other Owner')`))
  guest = await t.as(manager, async ({ one }) =>
    (await one(`insert into guests (hotel_id, full_name, id_type, id_number) values ($1, 'Mary Ayen', 'passport', 'P123') returning id`, [hotel])).id)
})

const book = (who, room, from, to, extra = {}) =>
  t.as(who, async ({ one }) => (await one(
    `insert into bookings (hotel_id, room_id, guest_id, check_in, check_out, rate_usd, status)
     values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [hotel, room, extra.guest ?? guest, from, to, extra.rate ?? 60, extra.status ?? 'reserved'],
  )).id)

test('each hotel only sees its own data', async () => {
  const mine = await t.as(owner, ({ q }) => q('select name from hotels'))
  assert.deepEqual(mine.map((h) => h.name), ['Juba Grand'])
  const theirs = await t.as(outsider, ({ q }) => q('select * from rooms where hotel_id = $1', [hotel]))
  assert.equal(theirs.length, 0)
  const guestsSeen = await t.as(outsider, ({ q }) => q('select * from guests'))
  assert.equal(guestsSeen.length, 0)
})

test('an outsider cannot write into another hotel', async () => {
  const err = await t.fails(t.as(outsider, ({ q }) =>
    q(`insert into guests (hotel_id, full_name) values ($1, 'Intruder')`, [hotel])))
  assert.match(err.message, /row-level security/)
})

test('a pending staff member has no access until approved', async () => {
  const pending = await t.newUser('pending@example.com')
  const code = await t.as(owner, async ({ one }) => (await one('select join_code from hotel_secrets where hotel_id = $1', [hotel])).join_code)
  await t.as(pending, ({ q }) => q('select public.join_hotel($1, $2)', [code, 'Waiting Person']))
  const rooms = await t.as(pending, ({ q }) => q('select * from rooms'))
  assert.equal(rooms.length, 0)
  const own = await t.as(pending, ({ q }) => q('select role from memberships where user_id = $1', [pending]))
  assert.deepEqual(own, [{ role: null }])
})

test('the database refuses double-bookings, but allows back-to-back stays', async () => {
  await book(manager, room101, '2027-01-10', '2027-01-13')
  const err = await t.fails(book(manager, room101, '2027-01-12', '2027-01-14'))
  assert.equal(err.code, '23P01') // exclusion_violation
  // checking out on the 13th and another guest checking in that day is fine
  await book(manager, room101, '2027-01-13', '2027-01-15')
  // a cancelled booking frees the nights
  const cancelled = await book(manager, room101, '2027-02-01', '2027-02-03')
  await t.as(manager, ({ q }) => q(`update bookings set status = 'cancelled' where id = $1`, [cancelled]))
  await book(manager, room101, '2027-02-01', '2027-02-03')
})

test('check-in, check-out, cleaning: rooms and tasks follow the booking', async () => {
  const id = await book(manager, room102, '2027-03-01', '2027-03-04')
  await t.as(manager, ({ q }) => q(`update bookings set status = 'checked_in' where id = $1`, [id]))
  let room = await t.as(owner, ({ one }) => one('select status from rooms where id = $1', [room102]))
  assert.equal(room.status, 'occupied')

  await t.as(manager, ({ q }) => q(`update bookings set status = 'checked_out' where id = $1`, [id]))
  room = await t.as(owner, ({ one }) => one('select status from rooms where id = $1', [room102]))
  assert.equal(room.status, 'dirty')
  const task = await t.as(manager, ({ one }) => one(`select id, kind, status from housekeeping_tasks where booking_id = $1`, [id]))
  assert.equal(task.kind, 'checkout_clean')

  await t.as(manager, ({ q }) => q(`update housekeeping_tasks set status = 'in_progress' where id = $1`, [task.id]))
  room = await t.as(owner, ({ one }) => one('select status from rooms where id = $1', [room102]))
  assert.equal(room.status, 'cleaning')
  await t.as(manager, ({ q }) => q(`update housekeeping_tasks set status = 'done' where id = $1`, [task.id]))
  room = await t.as(owner, ({ one }) => one('select status from rooms where id = $1', [room102]))
  assert.equal(room.status, 'available')

  const b = await t.as(owner, ({ one }) => one('select checked_in_at, checked_out_at, checked_in_by, checked_out_by from bookings where id = $1', [id]))
  assert.ok(b.checked_in_at && b.checked_out_at)
  // The owner sees which manager checked the guest in and out.
  assert.equal(b.checked_in_by, manager)
  assert.equal(b.checked_out_by, manager)
})

test('nobody can write who checked a guest in or out by hand', async () => {
  const id = await book(manager, room102, '2028-01-10', '2028-01-12')
  await t.as(manager, ({ q }) => q(`update bookings set checked_in_by = $2 where id = $1`, [id, owner]))
  let b = await t.as(owner, ({ one }) => one('select checked_in_by from bookings where id = $1', [id]))
  assert.equal(b.checked_in_by, null)
  await t.as(manager, ({ q }) => q(`update bookings set status = 'checked_in', checked_in_by = $2 where id = $1`, [id, owner]))
  b = await t.as(owner, ({ one }) => one('select checked_in_by from bookings where id = $1', [id]))
  assert.equal(b.checked_in_by, manager)
})

test('booking status only moves forward', async () => {
  const id = await book(manager, room102, '2027-04-01', '2027-04-02')
  const early = await t.fails(t.as(manager, ({ q }) => q(`update bookings set status = 'checked_out' where id = $1`, [id])))
  assert.match(early.message, /Only a checked-in booking/)
  await t.as(manager, ({ q }) => q(`update bookings set status = 'checked_in' where id = $1`, [id]))
  const cancel = await t.fails(t.as(manager, ({ q }) => q(`update bookings set status = 'cancelled' where id = $1`, [id])))
  assert.match(cancel.message, /Only a reserved booking can be cancelled/)
})

test('the bill: nights, extras, and payments in USD and SSP', async () => {
  const id = await book(manager, room102, '2027-05-01', '2027-05-04', { rate: 50 }) // 3 nights = 150
  await t.as(manager, async ({ q }) => {
    await q(`insert into charges (hotel_id, booking_id, description, quantity, unit_usd) values ($1, $2, 'Dinner', 2, 12.5)`, [hotel, id]) // 25
    await q(`insert into charges (hotel_id, booking_id, description, unit_usd) values ($1, $2, 'Loyalty discount', -5)`, [hotel, id])   // -5
    await q(`insert into payments (hotel_id, booking_id, amount, currency, exchange_rate, method) values ($1, $2, 100, 'USD', 4500, 'cash')`, [hotel, id])
    await q(`insert into payments (hotel_id, booking_id, amount, currency, exchange_rate, method) values ($1, $2, 225000, 'SSP', 4500, 'mobile_money')`, [hotel, id]) // = 50 USD
  })
  const f = await t.as(owner, ({ one }) => one('select * from booking_folios where booking_id = $1', [id]))
  assert.equal(Number(f.nights), 3)
  assert.equal(Number(f.room_total_usd), 150)
  assert.equal(Number(f.extras_total_usd), 20)
  assert.equal(Number(f.total_usd), 170)
  assert.equal(Number(f.paid_usd), 150)
  assert.equal(Number(f.balance_usd), 20)
})

test('the manager runs everything; an outsider and a waiting account reach nothing', async () => {
  const rt = await t.as(owner, async ({ one }) => (await one('select id from room_types limit 1')).id)
  // the manager adds rooms, sets room status by hand, and corrects a payment
  await t.as(manager, ({ q }) => q(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '999')`, [hotel, rt]))
  await t.as(manager, ({ q }) => q(`delete from rooms where hotel_id = $1 and number = '999'`, [hotel]))
  const st = await t.as(manager, ({ q }) => q(`update rooms set status = 'available' where id = $1 returning id`, [room101]))
  assert.equal(st.length, 1)
  const id = await book(manager, room102, '2027-06-01', '2027-06-02')
  const pay = await t.as(manager, async ({ one }) => (await one(
    `insert into payments (hotel_id, booking_id, amount, currency, exchange_rate, method) values ($1, $2, 60, 'USD', 4500, 'cash') returning id`, [hotel, id])).id)
  const fixed = await t.as(manager, ({ q }) => q(`update payments set amount = 55 where id = $1 returning id`, [pay]))
  assert.equal(fixed.length, 1)
  // the audit trail shows the owner who did it
  const trail = await t.as(owner, ({ q }) => q(`select actor from audit_log where table_name = 'payments' and record_id = $1 and action = 'update'`, [pay]))
  assert.deepEqual(trail.map((r) => r.actor), [manager])
  // an outsider cannot touch this hotel
  const e1 = await t.fails(book(outsider, room101, '2028-01-01', '2028-01-02'))
  assert.match(e1.message, /row-level security|violates/)
})

test('the retired staff roles are refused on every plan', async () => {
  const someone = await t.newUser('old-staff@example.com')
  const code = await t.as(owner, async ({ one }) => (await one('select join_code from hotel_secrets where hotel_id = $1', [hotel])).join_code)
  await t.as(someone, ({ q }) => q('select public.join_hotel($1, $2)', [code, 'Old Staff']))
  for (const plan of ['pilot', 'small', 'medium', 'large']) {
    await t.db.query(`update hotels set plan = $2 where id = $1`, [hotel, plan])
    for (const role of ['receptionist', 'housekeeping', 'maintenance']) {
      const err = await t.fails(t.as(owner, ({ q }) => q(`update memberships set role = $3 where hotel_id = $1 and user_id = $2`, [hotel, someone, role])))
      assert.match(err.message, new RegExp(`does not include the ${role} role`))
    }
  }
  await t.db.query(`update hotels set plan = 'pilot' where id = $1`, [hotel])
  await t.as(owner, ({ q }) => q(`delete from memberships where hotel_id = $1 and user_id = $2`, [hotel, someone]))
})

test('roles cannot be self-promoted, and owners are protected', async () => {
  const e1 = await t.fails(t.as(manager, ({ q }) =>
    q(`update memberships set role = 'owner' where hotel_id = $1 and user_id = $2`, [hotel, manager])))
  assert.match(e1.message, /own role|Only an owner/)
  // a manager cannot remove the owner
  const e3 = await t.fails(t.as(manager, ({ q }) =>
    q(`delete from memberships where hotel_id = $1 and user_id = $2`, [hotel, owner])))
  assert.match(e3.message, /Only an owner/)
  // nobody can move their membership to another hotel
  const otherHotel = await t.as(outsider, async ({ one }) => (await one('select id from hotels')).id)
  const e4 = await t.fails(t.as(manager, ({ q }) =>
    q(`update memberships set hotel_id = $1 where user_id = $2`, [otherHotel, manager])))
  assert.match(e4.message, /cannot be moved|violates/)
  // the last owner cannot leave
  const e5 = await t.fails(t.as(owner, ({ q }) => q(`delete from memberships where hotel_id = $1 and user_id = $2`, [hotel, owner])))
  assert.match(e5.message, /at least one owner/)
})

test('a booking cannot point at another hotel\'s room or guest', async () => {
  const theirs = await t.as(outsider, async ({ one }) => {
    const h = (await one('select id from hotels')).id
    const rt = (await one(`insert into room_types (hotel_id, name, base_rate_usd) values ($1, 'Std', 40) returning id`, [h])).id
    const r = (await one(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '1') returning id`, [h, rt])).id
    return { h, r }
  })
  // our manager tries to book the other hotel's room under our hotel
  const err = await t.fails(book(manager, theirs.r, '2027-07-01', '2027-07-02'))
  assert.equal(err.code, '23503') // foreign_key_violation
})

test('guest QR: anyone with the room code can send a request, nothing more', async () => {
  const token = await t.as(owner, async ({ one }) => (await one('select qr_token from rooms where id = $1', [room101])).qr_token)
  const info = await t.as(null, ({ one }) => one('select * from public.guest_room_info($1)', [token]))
  assert.deepEqual(info, { hotel_name: 'Juba Grand', room_number: '101' })

  await t.as(null, ({ q }) => q(`select public.submit_guest_request($1, 'towels', 'Two more please')`, [token]))
  const inbox = await t.as(manager, ({ q }) => q(`select kind, source, escalated from service_requests_live where room_id = $1`, [room101]))
  assert.deepEqual(inbox, [{ kind: 'towels', source: 'guest_qr', escalated: false }])

  // a visitor cannot read hotel data or use staff functions
  assert.equal((await t.as(null, ({ q }) => q('select * from service_requests'))).length, 0)
  assert.equal((await t.as(null, ({ q }) => q('select * from guests'))).length, 0)
  const e1 = await t.fails(t.as(null, ({ q }) => q(`select public.create_hotel('x', 'y', 'z')`)))
  assert.match(e1.message, /permission denied/)
  const e2 = await t.fails(t.as(null, ({ q }) => q(`select public.submit_guest_request('WRONG', 'towels')`)))
  assert.match(e2.message, /not valid/)

  // flood protection: at most 5 open requests per room per hour
  for (let i = 0; i < 4; i++) await t.as(null, ({ q }) => q(`select public.submit_guest_request($1, 'other')`, [token]))
  const e3 = await t.fails(t.as(null, ({ q }) => q(`select public.submit_guest_request($1, 'other')`, [token])))
  assert.match(e3.message, /Too many requests/)
})

test('guest requests: acknowledge and finish are timestamped; old open ones escalate', async () => {
  const [r] = await t.as(manager, ({ q }) =>
    q(`insert into service_requests (hotel_id, room_id, kind, created_at) values ($1, $2, 'cleaning', now() - interval '20 minutes') returning id`, [hotel, room102]))
  const live = await t.as(owner, ({ one }) => one('select escalated from service_requests_live where id = $1', [r.id]))
  assert.equal(live.escalated, true)
  await t.as(manager, ({ q }) => q(`update service_requests set status = 'done' where id = $1`, [r.id]))
  const done = await t.as(owner, ({ one }) => one('select acknowledged_at, completed_at from service_requests where id = $1', [r.id]))
  assert.ok(done.acknowledged_at && done.completed_at)
})

test('preventive maintenance rolls its due date forward', async () => {
  const s = await t.as(owner, async ({ one }) => (await one(
    `insert into maintenance_schedules (hotel_id, title, every_days, next_due) values ($1, 'Service generator', 30, current_date - 2) returning id`, [hotel])).id)
  await t.as(owner, ({ q }) => q('select public.complete_schedule($1)', [s]))
  const row = await t.as(owner, ({ one }) => one(`select next_due = current_date + 30 as ok, last_done = current_date as done from maintenance_schedules where id = $1`, [s]))
  assert.deepEqual(row, { ok: true, done: true })
  const e = await t.fails(t.as(outsider, ({ q }) => q('select public.complete_schedule($1)', [s])))
  assert.match(e.message, /Not allowed/)
})

test('the audit trail records who changed what', async () => {
  const id = await book(manager, room102, '2027-08-01', '2027-08-03')
  await t.as(manager, ({ q }) => q(`update bookings set rate_usd = 45 where id = $1`, [id]))
  const rows = await t.as(owner, ({ q }) =>
    q(`select action, actor, details from audit_log where table_name = 'bookings' and record_id = $1 order by id`, [id]))
  assert.deepEqual(rows.map((r) => r.action), ['insert', 'update'])
  assert.equal(rows[1].actor, manager)
  assert.deepEqual(rows[1].details, { rate_usd: { from: 60, to: 45 } })
})

test('guest ID photos are readable only by that hotel\'s owner and manager', async () => {
  const path = `${hotel}/${guest}.jpg`
  await t.as(manager, ({ q }) => q(`insert into storage.objects (bucket_id, name) values ('guest-ids', $1)`, [path]))
  assert.equal((await t.as(manager, ({ q }) => q(`select * from storage.objects where name = $1`, [path]))).length, 1)
  assert.equal((await t.as(outsider, ({ q }) => q(`select * from storage.objects where name = $1`, [path]))).length, 0)
})

test('guest portal: the tenant sees their own stay and bill, nothing private', async () => {
  const token = await t.as(owner, async ({ one }) => (await one('select qr_token from rooms where id = $1', [room101])).qr_token)
  // nobody in the room yet
  let v = await t.as(null, async ({ one }) => (await one('select public.guest_stay($1) as v', [token])).v)
  assert.equal(v.stay, null)
  assert.equal(v.room.number, '101')

  const b = await book(manager, room101, '2027-09-01', '2027-09-03', { rate: 70 })
  await t.as(manager, async ({ q }) => {
    await q(`update bookings set status = 'checked_in' where id = $1`, [b])
    await q(`insert into charges (hotel_id, booking_id, description, unit_usd) values ($1, $2, 'Breakfast', 10)`, [hotel, b])
    await q(`insert into payments (hotel_id, booking_id, amount, currency, exchange_rate, method) values ($1, $2, 100, 'USD', 4500, 'cash')`, [hotel, b])
  })
  v = await t.as(null, async ({ one }) => (await one('select public.guest_stay($1) as v', [token])).v)
  assert.equal(v.stay.first_name, 'Mary')
  assert.equal(Number(v.stay.total_usd), 150)
  assert.equal(Number(v.stay.balance_usd), 50)
  assert.deepEqual(v.stay.extras.map((e) => e.description), ['Breakfast'])
  assert.equal(JSON.stringify(v).includes('P123'), false) // no ID number
  await t.as(manager, ({ q }) => q(`update bookings set status = 'checked_out' where id = $1`, [b]))
})

test('plans: the hotel cannot change its own plan, and room limits hold', async () => {
  const e1 = await t.fails(t.as(owner, ({ q }) => q(`update hotels set plan = 'large' where id = $1`, [hotel])))
  assert.match(e1.message, /changed by Sleek Nexus Creative/)

  // SNC moves the outsider's hotel to Small (as the service role / SQL editor)
  const other = await t.as(outsider, async ({ one }) => (await one('select id from hotels')).id)
  await t.db.query(`update hotels set plan = 'small' where id = $1`, [other])
  const rt = await t.as(outsider, async ({ one }) => (await one('select id from room_types where hotel_id = $1', [other])).id)
  await t.as(outsider, async ({ q }) => {
    const have = Number((await q('select count(*) n from rooms where hotel_id = $1', [other]))[0].n)
    for (let i = have; i < 15; i++) await q(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, $3)`, [other, rt, `S${i}`])
  })
  const e2 = await t.fails(t.as(outsider, ({ q }) => q(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, 'S99')`, [other, rt])))
  assert.match(e2.message, /up to 15 rooms/)
})

test('public website: listed hotels only, and online booking requests', async () => {
  // not listed yet: invisible
  let list = await t.as(null, async ({ one }) => (await one('select public.public_hotels() as v')).v)
  assert.equal(list.length, 0)
  await t.as(owner, ({ q }) => q(`update hotels set listed = true, slug = 'juba-grand', description = 'By the Nile' where id = $1`, [hotel]))
  list = await t.as(null, async ({ one }) => (await one('select public.public_hotels() as v')).v)
  assert.deepEqual(list.map((h) => h.slug), ['juba-grand'])
  assert.equal(JSON.stringify(list).includes('Mary Ayen'), false) // no guests
  const type = list[0].room_types[0].id

  const ref = await t.as(null, async ({ one }) => (await one(
    `select public.request_booking('juba-grand', $1, current_date + 100, current_date + 102, 'Online Guest', '+211 900 000 000', null, 1, 'Late arrival') as v`, [type])).v)
  assert.match(ref, /^[0-9A-F]{8}$/)
  const b = await t.as(owner, ({ one }) => one(`select source, status, notes from bookings where upper(substr(id::text, 1, 8)) = $1`, [ref]))
  assert.deepEqual(b, { source: 'online', status: 'reserved', notes: 'Online request. Late arrival' })

  // the second request takes the other room; a third finds none free
  await t.as(null, ({ q }) => q(`select public.request_booking('juba-grand', $1, current_date + 100, current_date + 102, 'Second Guest', '+211 900 000 001')`, [type]))
  const e1 = await t.fails(t.as(null, ({ q }) => q(`select public.request_booking('juba-grand', $1, current_date + 100, current_date + 102, 'Third Guest', '+211 900 000 002')`, [type])))
  assert.match(e1.message, /No Standard rooms are free/)
  const e2 = await t.fails(t.as(null, ({ q }) => q(`select public.request_booking('juba-grand', $1, current_date - 1, current_date + 1, 'Late Guest', '+211 900 000 003')`, [type])))
  assert.match(e2.message, /valid dates/)
  // anonymous visitors still cannot read bookings
  assert.equal((await t.as(null, ({ q }) => q('select * from bookings'))).length, 0)
})

test('urgent requests escalate sooner, and finished requests can be reopened', async () => {
  const token = await t.as(owner, async ({ one }) => (await one('select qr_token from rooms where id = $1', [room102])).qr_token)
  const id = await t.as(null, async ({ one }) => (await one(`select public.submit_guest_request($1, 'maintenance', 'Water leaking', 'urgent') as id`, [token])).id)
  let r = await t.as(owner, ({ one }) => one('select urgency, escalated from service_requests_live where id = $1', [id]))
  assert.deepEqual(r, { urgency: 'urgent', escalated: false })
  await t.db.query(`update service_requests set created_at = now() - interval '6 minutes' where id = $1`, [id])
  r = await t.as(owner, ({ one }) => one('select escalated from service_requests_live where id = $1', [id]))
  assert.equal(r.escalated, true) // urgent: flagged after 5 minutes, not 15

  await t.as(manager, ({ q }) => q(`update service_requests set status = 'done' where id = $1`, [id]))
  await t.as(manager, ({ q }) => q(`update service_requests set status = 'open' where id = $1`, [id]))
  r = await t.as(owner, ({ one }) => one('select status, completed_at, escalated from service_requests_live where id = $1', [id]))
  assert.deepEqual(r, { status: 'open', completed_at: null, escalated: false }) // fresh clock after reopening
})

test('hotel photos: shown on the public listing; only its owner and manager can upload', async () => {
  await t.as(owner, ({ q }) => q(`update hotels set listed = true, slug = 'juba-grand',
    photos = '[{"url":"https://example.org/courtyard.jpg","caption":"Courtyard"}]' where id = $1`, [hotel]))
  await t.as(owner, ({ q }) => q(`update room_types set photo_url = 'https://example.org/std.jpg' where hotel_id = $1`, [hotel]))
  const list = await t.as(null, async ({ one }) => (await one('select public.public_hotels() as v')).v)
  const h = list.find((x) => x.slug === 'juba-grand')
  assert.deepEqual(h.photos, [{ url: 'https://example.org/courtyard.jpg', caption: 'Courtyard' }])
  assert.equal(h.room_types[0].photo_url, 'https://example.org/std.jpg')

  const path = `${hotel}/lobby.jpg`
  const e = await t.fails(t.as(outsider, ({ q }) => q(`insert into storage.objects (bucket_id, name) values ('hotel-photos', $1)`, [path])))
  assert.match(e.message, /row-level security/)
  await t.as(owner, ({ q }) => q(`insert into storage.objects (bucket_id, name) values ('hotel-photos', $1)`, [path]))
  const err = await t.fails(t.as(owner, ({ q }) => q(`update hotels set photos = '{"not":"a list"}' where id = $1`, [hotel])))
  assert.match(err.message, /check constraint/)
})

test('plans: Small has one owner and one manager; bigger plans may add managers', async () => {
  const smallOwner = await t.newUser('small-owner@example.com')
  const m1 = await t.newUser('small-manager@example.com')
  const m2 = await t.newUser('second-manager@example.com')
  const small = await t.as(smallOwner, async ({ one }) => (await one(`select public.create_hotel('Wau Rest', 'Wau', 'Small Owner') as id`)).id)
  await t.db.query(`update hotels set plan = 'small' where id = $1`, [small])
  const code = await t.as(smallOwner, async ({ one }) => (await one('select join_code from hotel_secrets where hotel_id = $1', [small])).join_code)
  await t.as(m1, ({ q }) => q('select public.join_hotel($1, $2)', [code, 'Small Manager']))
  await t.as(smallOwner, ({ q }) => q(`update memberships set role = 'manager' where hotel_id = $1 and user_id = $2`, [small, m1]))
  const err = await t.fails(t.as(m2, ({ q }) => q('select public.join_hotel($1, $2)', [code, 'Second Manager'])))
  assert.match(err.message, /2 accounts \(owner and manager\)/)
  // Medium: a second manager (for example, the night shift)
  await t.db.query(`update hotels set plan = 'medium' where id = $1`, [small])
  await t.as(m2, ({ q }) => q('select public.join_hotel($1, $2)', [code, 'Night Manager']))
  await t.as(smallOwner, ({ q }) => q(`update memberships set role = 'manager' where hotel_id = $1 and user_id = $2`, [small, m2]))
})
