// Runs the SNCInn migration in an in-memory Postgres (PGlite) with a small
// stand-in for the parts of Supabase it relies on: the anon/authenticated
// roles, auth.uid(), auth.users, the storage schema and the realtime
// publication. Each test acts as a user by switching role and JWT subject,
// so Row Level Security is exercised exactly as it is in Supabase.
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'

const MIGRATIONS = ['001_sncinn.sql', '002_access_and_sign_in.sql', '003_owner_manager_tenant.sql', '004_three_accounts.sql', '005_guest_portal.sql', '006_checked_in_by.sql']
  .map((f) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8'))

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema extensions;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  -- The token's claims (Supabase: iat = issued at, aal = aal1 after the
  -- password, aal2 after the authenticator code).
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade, factor_type text not null default 'totp',
    status text not null default 'verified');
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  alter table storage.objects enable row level security;
  create publication supabase_realtime;
`

// Supabase's default grants: API roles can reach the tables; RLS decides rows.
const SUPABASE_GRANTS = `
  grant usage on schema public, auth, storage, extensions to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant execute on function auth.jwt() to anon, authenticated;
  grant execute on function storage.foldername(text) to anon, authenticated;
  grant all on all tables in schema public to anon, authenticated;
  grant all on storage.objects to authenticated;
`

export async function setup() {
  const db = await PGlite.create({ extensions: { btree_gist } })
  await db.exec(SUPABASE_STUB)
  for (const m of MIGRATIONS) await db.exec(m)
  await db.exec(SUPABASE_GRANTS)

  async function newUser(email) {
    const id = randomUUID()
    await db.query('insert into auth.users (id, email) values ($1, $2)', [id, email])
    return id
  }

  // Run fn's queries as `user` (or as an anonymous visitor when user is null).
  // claims: the session's token, e.g. { aal: 'aal2' } or { iat: <seconds> };
  // by default a password-only session issued now.
  async function as(user, fn, claims = {}) {
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ''])
      const jwt = user ? { sub: user, aal: 'aal1', iat: Math.floor(Date.now() / 1000), ...claims } : {}
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(jwt)])
      await tx.exec(user ? 'set local role authenticated' : 'set local role anon')
      return fn({
        q: async (sql, params) => (await tx.query(sql, params)).rows,
        one: async (sql, params) => (await tx.query(sql, params)).rows[0],
      })
    })
  }

  // Expect a query to fail; returns the error so tests can check its code/message.
  async function fails(promise) {
    try { await promise } catch (e) { return e }
    throw new Error('Expected the query to fail, but it succeeded')
  }

  // Supabase's own admin (service role): sees and changes everything.
  const admin = (sql, params) => db.query(sql, params).then((r) => r.rows)

  return { db, newUser, as, fails, admin }
}
