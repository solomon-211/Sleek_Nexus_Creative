// Tests backend/supabase/004_applications.sql: the website's online applications
// (/apply). Lives here because this package already has the in-memory Postgres.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

const sql = (f) => readFileSync(new URL(`../../backend/supabase/${f}`, import.meta.url), 'utf8')
const STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  alter table storage.objects enable row level security;`

async function setup() {
  const db = await PGlite.create()
  await db.exec(STUB)
  for (const f of ['schema.sql', '002_admin_dashboard.sql', '004_applications.sql', '004_applications.sql']) await db.exec(sql(f))
  await db.exec(`grant usage on schema public, auth, storage to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated; grant execute on function storage.foldername(text) to anon, authenticated;
    grant all on storage.objects to authenticated;`)
  const user = async (confirmed = true) => { const id = randomUUID(); await db.query('insert into auth.users values ($1, $2, $3)', [id, id + '@x.io', confirmed ? new Date() : null]); return id }
  const as = (u, fn) => db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [u ?? ''])
    await tx.exec(u ? 'set local role authenticated' : 'set local role anon')
    return fn({ q: async (s, p) => (await tx.query(s, p)).rows, one: async (s, p) => (await tx.query(s, p)).rows[0] })
  })
  const fails = async (p) => { try { await p } catch (e) { return e } throw new Error('expected failure') }
  return { db, user, as, fails }
}

test('applications: owners, drafts, submit, review, files', async () => {
  const { db, user, as, fails } = await setup()
  const amina = await user(), other = await user(), admin = await user()
  await db.query('insert into public.admins (user_id, email) values ($1, $2)', [admin, 'admin@snc'])

  // Start: owner and dates are set by the database, even if the browser lies.
  // Tries to create it for someone else, already submitted and accepted: the database overrides all three.
  const app = await as(amina, ({ one }) => one(`insert into public.applications (ref, program, user_id, status, stage, data)
    values ('2090869603', 'business', $1, 'submitted', 'accepted', '{"name":"A"}') returning *`, [other]))
  assert.equal(app.user_id, amina); assert.equal(app.status, 'draft'); assert.equal(app.stage, null)

  // An account whose email is not confirmed cannot start an application.
  const unconfirmed = await user(false)
  await fails(as(unconfirmed, ({ q }) => q(`insert into public.applications (ref, program, data) values ('3000000001', 'business', '{}')`)))
  assert.equal((await db.query(`select count(*)::int n from public.applications where ref = '3000000001'`)).rows[0].n, 0)

  // Application IDs are 10 digits that do not start with 0.
  for (const bad of ['SNC-2026-AB2CD', '0123456789', '12345', '20908696031'])
    await fails(as(amina, ({ q }) => q(`insert into public.applications (ref, program, data) values ($1, 'business', '{}')`, [bad])))

  // Others and visitors see nothing.
  assert.equal((await as(other, ({ q }) => q('select * from public.applications'))).length, 0)
  await fails(as(null, ({ q }) => q('select * from public.applications')))
  // Another user cannot edit it.
  await as(other, ({ q }) => q(`update public.applications set data = '{"x":1}'`))
  assert.deepEqual((await db.query('select data from public.applications')).rows[0].data, { name: 'A' })

  // Owner edits the draft, cannot set review fields; admin cannot review a draft.
  await as(amina, ({ q }) => q(`update public.applications set data = '{"name":"Amina"}', stage = 'accepted', team_message = 'hi'`))
  let r = (await db.query('select * from public.applications')).rows[0]
  assert.equal(r.data.name, 'Amina'); assert.equal(r.stage, null); assert.equal(r.team_message, null)
  await as(admin, ({ q }) => q(`update public.applications set stage = 'accepted'`))
  assert.equal((await db.query('select stage from public.applications')).rows[0].stage, null)

  // No ID number: cannot submit.
  await fails(as(amina, ({ q }) => q(`update public.applications set status = 'submitted'`)))
  await fails(as(amina, ({ q }) => q(`update public.applications set status = 'submitted', data = '{"name":"Amina","idNumber":" 12 "}'`)))
  assert.equal((await db.query('select status from public.applications')).rows[0].status, 'draft')

  // Submit: locked, stage received.
  await as(amina, ({ q }) => q(`update public.applications set status = 'submitted', data = '{"name":"Amina","idNumber":"1199080012345678"}'`))
  r = (await db.query('select * from public.applications')).rows[0]
  assert.equal(r.status, 'submitted'); assert.equal(r.stage, 'received'); assert.ok(r.submitted_at)
  await as(amina, ({ q }) => q(`update public.applications set data = '{"name":"Changed"}', status = 'draft'`))
  r = (await db.query('select * from public.applications')).rows[0]
  assert.equal(r.data.name, 'Amina'); assert.equal(r.status, 'submitted')
  assert.equal((await as(amina, ({ q }) => q(`delete from public.applications returning ref`))).length, 0, 'cannot delete once submitted')

  // Admin reads all and reviews; cannot change answers or status.
  assert.equal((await as(admin, ({ q }) => q('select * from public.applications'))).length, 1)
  await as(admin, ({ q }) => q(`update public.applications set stage = 'shortlisted', team_message = 'We will call you', data = '{}', status = 'draft'`))
  r = (await db.query('select * from public.applications')).rows[0]
  assert.equal(r.stage, 'shortlisted'); assert.equal(r.team_message, 'We will call you'); assert.equal(r.data.name, 'Amina'); assert.equal(r.status, 'submitted'); assert.ok(r.stage_updated_at)
  await fails(as(admin, ({ q }) => q(`update public.applications set stage = 'maybe'`)))
  // A non-admin stranger cannot review.
  await as(other, ({ q }) => q(`update public.applications set stage = 'declined'`))
  assert.equal((await db.query('select stage from public.applications')).rows[0].stage, 'shortlisted')

  // The applicant cannot set a review stage of their own choosing...
  await as(amina, ({ q }) => q(`update public.applications set stage = 'accepted', team_message = 'me'`))
  r = (await db.query('select * from public.applications')).rows[0]
  assert.equal(r.stage, 'shortlisted'); assert.equal(r.team_message, 'We will call you')
  // ...but can withdraw before a decision, without touching the answers.
  await as(amina, ({ q }) => q(`update public.applications set stage = 'withdrawn', data = '{"name":"Sneaky"}'`))
  r = (await db.query('select * from public.applications')).rows[0]
  assert.equal(r.stage, 'withdrawn'); assert.equal(r.data.name, 'Amina'); assert.equal(r.status, 'submitted')
  // Others cannot withdraw someone else's application.
  await db.query(`update public.applications set stage = 'received'`)
  await as(other, ({ q }) => q(`update public.applications set stage = 'withdrawn'`))
  assert.equal((await db.query('select stage from public.applications')).rows[0].stage, 'received')
  // Once decided, it can no longer be withdrawn.
  await db.query(`update public.applications set stage = 'accepted'`)
  await as(amina, ({ q }) => q(`update public.applications set stage = 'withdrawn'`))
  assert.equal((await db.query('select stage from public.applications')).rows[0].stage, 'accepted')
  await db.query(`update public.applications set stage = 'shortlisted'`)

  // Files: own folder only; admins read all.
  await as(amina, ({ q }) => q(`insert into storage.objects (bucket_id, name) values ('application-files', $1)`, [`${amina}/2090869603/plan.pdf`]))
  await fails(as(amina, ({ q }) => q(`insert into storage.objects (bucket_id, name) values ('application-files', $1)`, [`${other}/x/plan.pdf`])))
  assert.equal((await as(other, ({ q }) => q(`select * from storage.objects`))).length, 0)
  assert.equal((await as(admin, ({ q }) => q(`select * from storage.objects`))).length, 1)
  assert.equal((await as(other, ({ q }) => q(`delete from storage.objects returning id`))).length, 0)
  const b = (await db.query(`select * from storage.buckets`)).rows[0]
  assert.equal(b.public, false); assert.equal(Number(b.file_size_limit), 10485760)
})
