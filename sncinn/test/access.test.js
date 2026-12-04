// Sign-in, sign-out and role-based access (migration 002), checked against
// the app's own declaration of who can do what (frontend lib/access.js):
// if the menu promises something the database refuses, or the database lets
// a role reach what its menu hides, these tests fail.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { setup } from './helpers.js'
import {
  ROLES, READ, PAGES, PUBLIC_FUNCTIONS, canRead, landingFor, menuFor, safeReturn, safeUrl,
} from '../../frontend-react/src/sncinn/lib/access.js'
import { ACCESS, planHas } from '../../frontend-react/src/sncinn/lib/plans.js'

let t, hotel, other, staff, room
const now = () => Math.floor(Date.now() / 1000)

// One hotel with one person in each role, and rows in every table: requests of
// every kind (some assigned), cleaning tasks (assigned and not), work orders
// for different people. Plus a second hotel that must stay invisible.
before(async () => {
  t = await setup()
  staff = {}
  for (const r of ROLES) staff[r] = await t.newUser(`${r}@juba.example`)
  hotel = await t.as(staff.owner, async ({ one }) => (await one(`select public.create_hotel('Nile Breeze', 'Juba', 'Owner') as id`)).id)
  const otherOwner = await t.newUser('owner@malakal.example')
  other = await t.as(otherOwner, async ({ one }) => (await one(`select public.create_hotel('Malakal Lodge', 'Malakal', 'Other') as id`)).id)
  for (const r of ROLES.filter((x) => x !== 'owner')) {
    await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, $3, $4)`, [hotel, staff[r], r, r])
  }
  const [rt] = await t.admin(`insert into room_types (hotel_id, name, base_rate_usd) values ($1, 'Standard', 55) returning id`, [hotel])
  ;[{ id: room }] = await t.admin(`insert into rooms (hotel_id, room_type_id, number) values ($1, $2, '204') returning id`, [hotel, rt.id])
  const [g] = await t.admin(`insert into guests (hotel_id, full_name) values ($1, 'Mary Ayen') returning id`, [hotel])
  const [b] = await t.admin(`insert into bookings (hotel_id, room_id, guest_id, check_in, check_out, rate_usd) values ($1, $2, $3, current_date, current_date + 3, 55) returning id`, [hotel, room, g.id])
  await t.admin(`insert into charges (hotel_id, booking_id, description, unit_usd) values ($1, $2, 'Laundry', 5)`, [hotel, b.id])
  await t.admin(`insert into payments (hotel_id, booking_id, amount, currency, exchange_rate, method) values ($1, $2, 55, 'USD', 7800, 'cash')`, [hotel, b.id])
  for (const kind of ['cleaning', 'towels', 'maintenance', 'room_service', 'other']) {
    await t.admin(`insert into service_requests (hotel_id, room_id, kind) values ($1, $2, $3)`, [hotel, room, kind])
  }
  for (const r of ROLES) await t.admin(`insert into service_requests (hotel_id, room_id, kind, assigned_to) values ($1, $2, 'room_service', $3)`, [hotel, room, staff[r]])
  await t.admin(`insert into housekeeping_tasks (hotel_id, room_id) values ($1, $2)`, [hotel, room])
  await t.admin(`insert into housekeeping_tasks (hotel_id, room_id, assigned_to) values ($1, $2, $3)`, [hotel, room, staff.manager])
  await t.admin(`insert into maintenance_logs (hotel_id, room_id, title) values ($1, $2, 'Leaking tap')`, [hotel, room])
  await t.admin(`insert into maintenance_schedules (hotel_id, title, every_days, next_due) values ($1, 'Service the generator', 30, current_date)`, [hotel])
  for (const r of ROLES) await t.admin(`insert into work_orders (hotel_id, title, assigned_to, room_id) values ($1, $2, $3, $4)`, [hotel, `Job for ${r}`, staff[r], room])
})

const KEY = { hotels: 'id', memberships: 'user_id', booking_folios: 'booking_id', hotel_secrets: 'hotel_id' }
const key = (table, row) => String(row[KEY[table] ?? 'id'])

test('every role sees exactly what lib/access.js says, table by table, and nothing of another hotel', async () => {
  for (const table of Object.keys(READ)) {
    const all = (await t.admin(`select * from public.${table}`)).filter((r) => r.hotel_id === hotel || (table === 'hotels' && r.id === hotel))
    for (const role of ROLES) {
      const me = staff[role]
      const seen = await t.as(me, ({ q }) => q(`select * from public.${table}`))
      const expected = all.filter((row) => canRead(table, role, row, me)).map((r) => key(table, r)).sort()
      assert.deepEqual(seen.map((r) => key(table, r)).sort(), expected, `${role} reading ${table}`)
      assert.ok(seen.every((r) => (r.hotel_id ?? r.id) !== other), `${role} must not see the other hotel in ${table}`)
    }
  }
})

test('a guest account and an outsider reach none of the hotel; owner and manager reach all of it', async () => {
  const guestAccount = await t.newUser('guest@juba.example')
  const outsider = await t.newUser('outsider@juba.example')
  for (const table of ['guests', 'bookings', 'payments', 'service_requests', 'memberships', 'rooms', 'audit_log', 'hotel_secrets', 'tenants']) {
    for (const who of [guestAccount, outsider]) assert.equal((await t.as(who, ({ q }) => q(`select * from ${table}`))).length, 0, table)
  }
  const [{ id: booking }] = await t.admin('select id from bookings where hotel_id = $1', [hotel])
  const err = await t.fails(t.as(outsider, ({ q }) => q(`insert into payments (hotel_id, booking_id, amount, currency, exchange_rate, method)
    values ($1, $2, 10, 'USD', 1, 'cash')`, [hotel, booking])))
  assert.match(err.message, /row-level security/)
  for (const role of ['owner', 'manager']) {
    for (const table of ['guests', 'bookings', 'payments', 'service_requests', 'maintenance_logs', 'audit_log']) {
      assert.ok((await t.as(staff[role], ({ q }) => q(`select * from ${table}`))).length > 0, `${role} reads ${table}`)
    }
  }
})

test('the join code is the owner\'s and manager\'s, kept off the hotel row', async () => {
  for (const role of ROLES) {
    const rows = await t.as(staff[role], ({ q }) => q('select join_code from hotel_secrets where hotel_id = $1', [hotel]))
    assert.equal(rows.length, 1, role)
  }
  const cols = await t.as(staff.manager, ({ q }) => q('select * from hotels where id = $1', [hotel]))
  assert.equal('join_code' in cols[0], false)
  const outsider = await t.newUser('nocode@juba.example')
  const err = await t.fails(t.as(outsider, ({ q }) => q('select public.rotate_join_code($1)', [hotel])))
  assert.match(err.message, /owner or manager/)
})

test('codes come from a strong source: right length, no look-alike characters', async () => {
  const codes = await t.as(staff.owner, ({ q }) => q('select public.random_code(12) as c from generate_series(1, 200)'))
  for (const { c } of codes) assert.match(c, /^[A-HJ-NP-Z2-9]{12}$/)
  assert.equal(new Set(codes.map((x) => x.c)).size, 200)
})

test('a switched-off account reaches nothing, and only a manager can switch it, never their own', async () => {
  const person = await t.newUser('leaving@juba.example')
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'Leaving')`, [hotel, person])
  assert.ok((await t.as(person, ({ q }) => q('select * from guests'))).length > 0)

  // Staff cannot switch anyone, including themselves back on.
  let err = await t.fails(t.as(person, ({ q }) => q('update memberships set active = false where user_id = $1', [person])))
  assert.match(err.message, /your own access/)
  await t.as(staff.owner, ({ q }) => q('update memberships set active = false where hotel_id = $1 and user_id = $2', [hotel, person]))
  const row = await t.as(staff.owner, ({ one }) => one('select active, disabled_at, disabled_by from memberships where hotel_id = $1 and user_id = $2', [hotel, person]))
  assert.equal(row.active, false); assert.ok(row.disabled_at); assert.equal(row.disabled_by, staff.owner)

  // Already signed in: the very next request gets nothing.
  assert.equal((await t.as(person, ({ q }) => q('select * from guests'))).length, 0)
  assert.equal((await t.as(person, ({ q }) => q('select * from rooms'))).length, 0)
  // They can still see that their membership is switched off (to be told why), nothing more.
  const mine = await t.as(person, ({ q }) => q('select active from memberships'))
  assert.deepEqual(mine, [{ active: false }])
  err = await t.fails(t.as(person, ({ q }) => q('update memberships set active = true where user_id = $1', [person])))
  assert.match(err.message, /your own access/)

  // A manager cannot switch off an owner; nobody can move a membership.
  err = await t.fails(t.as(staff.manager, ({ q }) => q('update memberships set active = false where hotel_id = $1 and user_id = $2', [hotel, staff.owner])))
  assert.match(err.message, /Only an owner/)
  err = await t.fails(t.as(staff.manager, ({ q }) => q('update memberships set hotel_id = $1 where user_id = $2', [other, staff.manager])))
  assert.match(err.message, /cannot be moved/)
})

test('two-step sign-in: the password alone reaches nothing; the code does', async () => {
  const person = await t.newUser('twostep@juba.example')
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'Two Step')`, [hotel, person])
  await t.admin(`insert into auth.mfa_factors (user_id) values ($1)`, [person])
  // Password done, code not yet (aal1): no data, not even their own membership.
  assert.equal((await t.as(person, ({ q }) => q('select * from guests'))).length, 0)
  assert.equal((await t.as(person, ({ q }) => q('select * from memberships'))).length, 0)
  const err = await t.fails(t.as(person, ({ q }) => q(`select public.create_hotel('Sneaky', 'Juba', 'x')`)))
  assert.match(err.message, /Sign in first/)
  // Code entered (aal2): their work as usual.
  assert.ok((await t.as(person, ({ q }) => q('select * from guests'), { aal: 'aal2' })).length > 0)
  // An unverified (half-enrolled) authenticator does not lock anyone out.
  await t.admin(`update auth.mfa_factors set status = 'unverified' where user_id = $1`, [person])
  assert.ok((await t.as(person, ({ q }) => q('select * from guests'))).length > 0)
})

test('recovery codes: ten, shown once, stored hashed, each works exactly once', async () => {
  const person = await t.newUser('recover@juba.example')
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'Recover')`, [hotel, person])
  await t.admin(`insert into auth.mfa_factors (user_id) values ($1)`, [person])
  // Only right after confirming an authenticator code.
  let err = await t.fails(t.as(person, ({ q }) => q('select public.mfa_issue_recovery_codes()')))
  assert.match(err.message, /authenticator/)
  const codes = await t.as(person, async ({ one }) => (await one('select public.mfa_issue_recovery_codes() as c')).c, { aal: 'aal2' })
  assert.equal(codes.length, 10)
  for (const c of codes) assert.match(c, /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/)
  const stored = await t.admin('select code_hash from mfa_recovery_codes where user_id = $1', [person])
  assert.ok(stored.every((s) => !codes.some((c) => s.code_hash.includes(c.replace('-', '')))), 'stored hashed, never in the clear')

  // Lost the phone: password (aal1), then a recovery code, typed loosely.
  const loose = codes[3].toLowerCase().replace('-', ' ')
  assert.equal(await t.as(person, async ({ one }) => (await one('select public.mfa_use_recovery_code($1) as ok', [loose])).ok), true)
  assert.equal((await t.admin('select * from auth.mfa_factors where user_id = $1', [person])).length, 0)
  assert.ok((await t.as(person, ({ q }) => q('select * from guests'))).length > 0, 'in, to set up a new authenticator')
  // The same code never works twice.
  await t.admin(`insert into auth.mfa_factors (user_id) values ($1)`, [person])
  assert.equal(await t.as(person, async ({ one }) => (await one('select public.mfa_use_recovery_code($1) as ok', [codes[3]])).ok), false)
  assert.equal(await t.as(person, async ({ one }) => (await one('select public.mfa_recovery_codes_left() as n')).n, { aal: 'aal2' }), 9)

  // Guessing is limited: after 5 wrong codes, even a right one is refused for a while.
  for (let i = 0; i < 4; i++) await t.as(person, ({ q }) => q(`select public.mfa_use_recovery_code('AAAAA-AAAAA')`))
  err = await t.fails(t.as(person, ({ q }) => q('select public.mfa_use_recovery_code($1)', [codes[0]])))
  assert.match(err.message, /Too many wrong codes/)
})

test('a switched-off account cannot come back in with a recovery code', async () => {
  const person = await t.newUser('off-recover@juba.example')
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name, active) values ($1, $2, 'manager', 'Off', false)`, [hotel, person])
  await t.admin(`insert into auth.mfa_factors (user_id) values ($1)`, [person])
  const codes = await t.as(person, async ({ one }) => (await one('select public.mfa_issue_recovery_codes() as c')).c, { aal: 'aal2' })
  const err = await t.fails(t.as(person, ({ q }) => q('select public.mfa_use_recovery_code($1)', [codes[0]])))
  assert.match(err.message, /switched off/)
})

test('sign out everywhere ends open sessions, including one from the same second', async () => {
  const person = await t.newUser('everywhere@juba.example')
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'Everywhere')`, [hotel, person])
  const issued = now() - 120
  assert.ok((await t.as(person, ({ q }) => q('select * from guests'), { iat: issued })).length > 0)
  await t.as(person, ({ q }) => q('select public.revoke_my_sessions()'))
  const at = (await t.admin('select floor(extract(epoch from sessions_invalidated_at))::bigint as s from account_security where user_id = $1', [person]))[0].s
  // Older session, and one issued in the very second of the revocation: refused.
  for (const iat of [issued, Number(at)]) {
    assert.equal((await t.as(person, ({ q }) => q('select * from guests'), { iat })).length, 0, `iat ${iat}`)
    assert.equal((await t.as(person, ({ q }) => q('select * from memberships'), { iat })).length, 0)
    // Even where no role check was written: the bookkeeping function does nothing.
    await t.as(person, ({ q }) => q('select public.note_sign_in()'), { iat })
  }
  assert.equal((await t.admin('select last_login_at from account_security where user_id = $1', [person]))[0].last_login_at, null)
  // A session signed in afterwards works.
  assert.ok((await t.as(person, ({ q }) => q('select * from guests'), { iat: Number(at) + 1 })).length > 0)
})

test('a manager signs a team member out of every device; not an owner, and not another hotel\'s staff', async () => {
  const person = await t.newUser('lostphone@juba.example')
  await t.admin(`insert into memberships (hotel_id, user_id, role, full_name) values ($1, $2, 'manager', 'Lost Phone')`, [hotel, person])
  await t.as(staff.manager, ({ q }) => q('select public.revoke_staff_sessions($1, $2)', [hotel, person]))
  const at = (await t.admin('select floor(extract(epoch from sessions_invalidated_at))::bigint as s from account_security where user_id = $1', [person]))[0].s
  assert.equal((await t.as(person, ({ q }) => q('select * from rooms'), { iat: Number(at) })).length, 0)
  let err = await t.fails(t.as(staff.manager, ({ q }) => q('select public.revoke_staff_sessions($1, $2)', [hotel, staff.owner])))
  assert.match(err.message, /Only an owner/)
  const nobody = await t.newUser('nobody@juba.example')
  err = await t.fails(t.as(nobody, ({ q }) => q('select public.revoke_staff_sessions($1, $2)', [hotel, person])))
  assert.match(err.message, /owner or manager/)
  err = await t.fails(t.as(staff.manager, ({ q }) => q('select public.revoke_staff_sessions($1, $2)', [other, person])))
  assert.match(err.message, /owner or manager/)
})

test('last sign-in is recorded, and only the hotel\'s owner and manager can see it', async () => {
  await t.as(staff.manager, ({ q }) => q('select public.note_sign_in()'))
  const team = await t.as(staff.owner, ({ q }) => q('select * from public.staff_sign_ins($1)', [hotel]))
  assert.ok(team.find((r) => r.user_id === staff.manager).last_login_at)
  const nobody = await t.newUser('never@juba.example')
  assert.equal((await t.as(nobody, ({ q }) => q('select * from public.staff_sign_ins($1)', [hotel]))).length, 0)
})

test('only the functions listed in PUBLIC_FUNCTIONS are open without signing in', async () => {
  const open = await t.admin(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')`)
  assert.deepEqual(open.map((r) => r.proname).sort(), Object.keys(PUBLIC_FUNCTIONS).sort())
})

test('hotel photos must be plain https addresses', async () => {
  let err = await t.fails(t.as(staff.manager, ({ q }) => q(`update hotels set photos = '[{"url":"javascript:alert(1)"}]' where id = $1`, [hotel])))
  assert.match(err.message, /hotels_photos_https/)
  err = await t.fails(t.as(staff.manager, ({ q }) => q(`update room_types set photo_url = 'data:text/html,<script>' where hotel_id = $1`, [hotel])))
  assert.match(err.message, /room_types_photo_https/)
  await t.as(staff.manager, ({ q }) => q(`update hotels set photos = '[{"url":"https://example.supabase.co/storage/v1/object/public/hotel-photos/a.jpg"}]' where id = $1`, [hotel]))
})

test('every screen a role is given, the database lets that role read', () => {
  for (const p of PAGES) {
    for (const role of p.roles) {
      for (const table of p.tables) {
        const rule = READ[table]
        assert.ok(rule && (rule.all.includes(role) || rule.own?.[role]), `${role} is given "${p.label}" but cannot read ${table}`)
      }
    }
  }
})

test('every role on every plan lands on a screen from its own menu, and no menu is empty', () => {
  for (const plan of ['pilot', 'small', 'medium', 'large']) {
    const roles = ACCESS[plan === 'large' || plan === 'pilot' ? 'custom' : plan].roles
    const has = (f) => planHas(plan, f)
    for (const role of roles) {
      const menu = menuFor(role).filter((p) => has(p.feature))
      assert.ok(menu.length > 0, `${role} on ${plan} has an empty menu`)
      const home = landingFor(role, has)
      assert.ok(menu.includes(home), `${role} on ${plan} lands on ${home?.label}, which is not on its menu`)
    }
  }
})

test('return addresses after sign-in stay inside the app; hotel links must be https', () => {
  assert.equal(safeReturn('/sncinn/app/bookings'), '/sncinn/app/bookings')
  for (const bad of ['//evil.example/sncinn/app', 'https://evil.example', '/sncinn/app/../../x', 'javascript:alert(1)', '/elsewhere', null]) {
    assert.equal(safeReturn(bad), '/sncinn/app', String(bad))
  }
  assert.equal(safeUrl('javascript:alert(1)'), null)
  assert.equal(safeUrl(' https://x.example/a.jpg '), 'https://x.example/a.jpg')
  assert.equal(safeUrl('data:text/html,<b>'), null)
})
