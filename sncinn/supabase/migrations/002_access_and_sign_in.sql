-- SNCInn 002: sign-in, sign-out and role-based access.
--
-- Run after 001_sncinn.sql (SQL Editor → New query → paste → Run).
--
-- The rule: nothing a role cannot do appears on its menu, and the database
-- refuses it anyway if the address is typed by hand. Each role reaches only
-- its own part of the hotel. The app's declaration of the same rules is
-- frontend-react/src/sncinn/lib/access.js; sncinn/test/access.test.js fails
-- when the two disagree.
--
-- Sessions are Supabase Auth's (passwords hashed and rate-limited by Supabase,
-- bearer tokens rather than cookies, so there is no cross-site request to
-- forge). What this file adds is enforced on every request, because every
-- policy goes through has_role():
--   * a switched-off account (membership.active = false) reaches nothing;
--   * someone with two-step sign-in reaches nothing until the code is entered;
--   * "sign out everywhere" ends sessions that are already open;
--   * each role reads only its own part of the hotel.
-- Supabase settings that complete it (Dashboard → Authentication):
--   Rate limits: sign-in attempts per IP; Sessions: inactivity timeout 1 hour;
--   Multi-factor: TOTP enabled. See sncinn/SECURITY.md.

-- ─── Codes from a strong random source ──────────────────────────────────────
-- Join codes, room QR tokens and recovery codes. random() is predictable; the
-- bytes of gen_random_uuid() are not. Letters and digits without 0/O and 1/I.
create or replace function public.random_code(len int)
returns text language plpgsql volatile as $$
declare
  out text := '';
  b bytea;
begin
  while length(out) < len loop
    b := uuid_send(gen_random_uuid());
    for i in 0..15 loop
      -- bytes 6 and 8 carry the UUID version and variant bits: skip them
      if i not in (6, 8) and length(out) < len then
        out := out || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1);
      end if;
    end loop;
  end loop;
  return out;
end $$;

-- ─── Accounts: switched on or off, per hotel ────────────────────────────────
alter table public.memberships add column if not exists active boolean not null default true;
alter table public.memberships add column if not exists disabled_at timestamptz;
alter table public.memberships add column if not exists disabled_by uuid;

-- Per person (not per hotel): the revocation watermark and sign-in stamps.
create table if not exists public.account_security (
  user_id                 uuid primary key references auth.users(id) on delete cascade,
  -- Every session issued at or before this moment is refused.
  sessions_invalidated_at timestamptz,
  -- Distinguishes an account that works from one created and never used.
  last_login_at           timestamptz,
  mfa_recovered_at        timestamptz
);
alter table public.account_security enable row level security;
create policy account_security_own on public.account_security for select to authenticated
  using (user_id = auth.uid());
-- No write policies: it changes only through the functions below.

-- ─── The floor under every request ──────────────────────────────────────────
-- Is this request's session still good? Checked by has_role(), so by every
-- policy and every staff function, whether or not its author remembered.
create or replace function public.session_revoked()
returns boolean language sql stable security definer set search_path = public as $$
  -- Whole seconds on both sides, and equality counts as revoked: a sign-in and
  -- a revocation in the same second must not leave the session alive.
  select exists (
    select 1 from public.account_security s
    where s.user_id = auth.uid()
      and s.sessions_invalidated_at is not null
      and coalesce((auth.jwt() ->> 'iat')::bigint, 0) <= floor(extract(epoch from s.sessions_invalidated_at))::bigint
  )
$$;

create or replace function public.session_ok()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and not public.session_revoked()
    -- Two-step sign-in: with a verified authenticator, only a session that
    -- has entered its code (aal2) counts.
    and (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
         or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'))
$$;

-- has_role now also requires a good session and a switched-on account.
create or replace function public.has_role(p_hotel uuid, p_roles public.app_role[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select public.session_ok() and exists (
    select 1 from public.memberships m
    where m.hotel_id = p_hotel
      and m.user_id = auth.uid()
      and m.role is not null
      and m.active
      and (p_roles is null or m.role = any (p_roles))
  )
$$;

-- ─── Memberships ────────────────────────────────────────────────────────────
-- Owners and managers see the team; everyone else sees only their own row.
drop policy if exists memberships_read on public.memberships;
drop policy if exists memberships_update on public.memberships;
drop policy if exists memberships_delete on public.memberships;
create policy memberships_read on public.memberships for select to authenticated
  using ((user_id = auth.uid() and public.session_ok())
         or public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));
create policy memberships_update on public.memberships for update to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]) or (user_id = auth.uid() and public.session_ok()))
  with check (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]) or (user_id = auth.uid() and public.session_ok()));
create policy memberships_delete on public.memberships for delete to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]) or (user_id = auth.uid() and public.session_ok()));

-- Switching access on and off: never yourself, an owner only by an owner,
-- and a membership can never be moved to another hotel or person.
create or replace function public.membership_access_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.hotel_id <> old.hotel_id or new.user_id <> old.user_id then
    raise exception 'A membership cannot be moved to another hotel or person';
  end if;
  if new.active is distinct from old.active then
    if new.user_id = auth.uid() then raise exception 'You cannot switch off your own access'; end if;
    if old.role = 'owner' and not public.has_role(old.hotel_id, array['owner']::public.app_role[]) then
      raise exception 'Only an owner can switch an owner''s access on or off';
    end if;
    new.disabled_at := case when new.active then null else now() end;
    new.disabled_by := case when new.active then null else auth.uid() end;
  elsif new.disabled_at is distinct from old.disabled_at or new.disabled_by is distinct from old.disabled_by then
    new.disabled_at := old.disabled_at; new.disabled_by := old.disabled_by;
  end if;
  return new;
end $$;
drop trigger if exists memberships_access_guard on public.memberships;
create trigger memberships_access_guard before update on public.memberships
  for each row execute function public.membership_access_guard();

-- ─── What each role reads ───────────────────────────────────────────────────
-- Guests, bookings, the bill and payments: the front desk only.
drop policy if exists guests_read on public.guests;
drop policy if exists bookings_read on public.bookings;
drop policy if exists charges_read on public.charges;
drop policy if exists payments_read on public.payments;
create policy guests_read   on public.guests   for select to authenticated using (public.has_role(hotel_id, array['owner','manager','receptionist']::public.app_role[]));
create policy bookings_read on public.bookings for select to authenticated using (public.has_role(hotel_id, array['owner','manager','receptionist']::public.app_role[]));
create policy charges_read  on public.charges  for select to authenticated using (public.has_role(hotel_id, array['owner','manager','receptionist']::public.app_role[]));
create policy payments_read on public.payments for select to authenticated using (public.has_role(hotel_id, array['owner','manager','receptionist']::public.app_role[]));

-- Guest requests: the desk sees them all; housekeeping sees cleaning and
-- towels plus what is assigned to them; maintenance sees repairs plus theirs.
create or replace function public.can_see_request(p_hotel uuid, p_kind text, p_assigned uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(p_hotel, array['owner','manager','receptionist']::public.app_role[])
      or (public.has_role(p_hotel, array['housekeeping']::public.app_role[])
          and (p_assigned = auth.uid() or (p_assigned is null and p_kind in ('cleaning', 'towels'))))
      or (public.has_role(p_hotel, array['maintenance']::public.app_role[])
          and (p_assigned = auth.uid() or (p_assigned is null and p_kind = 'maintenance')))
$$;
drop policy if exists service_requests_read on public.service_requests;
drop policy if exists service_requests_insert on public.service_requests;
drop policy if exists service_requests_update on public.service_requests;
create policy service_requests_read on public.service_requests for select to authenticated
  using (public.can_see_request(hotel_id, kind, assigned_to));
create policy service_requests_insert on public.service_requests for insert to authenticated
  with check (public.can_see_request(hotel_id, kind, assigned_to));
create policy service_requests_update on public.service_requests for update to authenticated
  using (public.can_see_request(hotel_id, kind, assigned_to))
  with check (public.can_see_request(hotel_id, kind, assigned_to));

-- Cleaning tasks: the desk sees them all; housekeeping sees theirs and the
-- ones nobody has taken yet.
create or replace function public.can_see_task(p_hotel uuid, p_assigned uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(p_hotel, array['owner','manager','receptionist']::public.app_role[])
      or (public.has_role(p_hotel, array['housekeeping']::public.app_role[])
          and (p_assigned = auth.uid() or p_assigned is null))
$$;
drop policy if exists housekeeping_tasks_read on public.housekeeping_tasks;
drop policy if exists housekeeping_tasks_insert on public.housekeeping_tasks;
drop policy if exists housekeeping_tasks_update on public.housekeeping_tasks;
create policy housekeeping_tasks_read on public.housekeeping_tasks for select to authenticated
  using (public.can_see_task(hotel_id, assigned_to));
create policy housekeeping_tasks_insert on public.housekeeping_tasks for insert to authenticated
  with check (public.can_see_task(hotel_id, assigned_to));
create policy housekeeping_tasks_update on public.housekeeping_tasks for update to authenticated
  using (public.can_see_task(hotel_id, assigned_to))
  with check (public.can_see_task(hotel_id, assigned_to));

-- Maintenance logs and schedules: maintenance staff and managers only.
drop policy if exists maintenance_logs_read on public.maintenance_logs;
drop policy if exists maintenance_logs_insert on public.maintenance_logs;
drop policy if exists maintenance_logs_update on public.maintenance_logs;
drop policy if exists maintenance_logs_update_maint on public.maintenance_logs;
drop policy if exists maintenance_schedules_read on public.maintenance_schedules;
create policy maintenance_logs_read on public.maintenance_logs for select to authenticated
  using (public.has_role(hotel_id, array['owner','manager','maintenance']::public.app_role[]));
create policy maintenance_logs_insert on public.maintenance_logs for insert to authenticated
  with check (public.has_role(hotel_id, array['owner','manager','maintenance']::public.app_role[]));
create policy maintenance_logs_update on public.maintenance_logs for update to authenticated
  using (public.has_role(hotel_id, array['owner','manager','maintenance']::public.app_role[]))
  with check (public.has_role(hotel_id, array['owner','manager','maintenance']::public.app_role[]));
create policy maintenance_schedules_read on public.maintenance_schedules for select to authenticated
  using (public.has_role(hotel_id, array['owner','manager','maintenance']::public.app_role[]));

-- ─── The staff join code: owners and managers only ──────────────────────────
-- It lets anyone ask to join the team, so it is a manager's tool, kept apart
-- from the hotel row every member reads.
create table if not exists public.hotel_secrets (
  hotel_id  uuid primary key references public.hotels(id) on delete cascade,
  join_code text not null unique default public.random_code(8)
);
alter table public.hotel_secrets enable row level security;
create policy hotel_secrets_read on public.hotel_secrets for select to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'hotels' and column_name = 'join_code') then
    insert into public.hotel_secrets (hotel_id, join_code) select id, join_code from public.hotels on conflict do nothing;
    alter table public.hotels drop column join_code;
  end if;
end $$;

create or replace function public.create_hotel(p_name text, p_city text, p_full_name text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if not public.session_ok() then raise exception 'Sign in first'; end if;
  insert into public.hotels (name, city, phone, created_by)
  values (trim(p_name), nullif(trim(p_city), ''), p_phone, auth.uid())
  returning id into h;
  insert into public.hotel_secrets (hotel_id) values (h);
  insert into public.memberships (hotel_id, user_id, role, full_name, phone)
  values (h, auth.uid(), 'owner', coalesce(nullif(trim(p_full_name), ''), 'Owner'), p_phone);
  return h;
end $$;

create or replace function public.join_hotel(p_code text, p_full_name text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if not public.session_ok() then raise exception 'Sign in first'; end if;
  select hotel_id into h from public.hotel_secrets where join_code = upper(trim(p_code));
  if h is null then raise exception 'No hotel has that join code'; end if;
  insert into public.memberships (hotel_id, user_id, role, full_name, phone)
  values (h, auth.uid(), null, trim(p_full_name), p_phone)
  on conflict (hotel_id, user_id) do nothing;
  return h;
end $$;

create or replace function public.rotate_join_code(p_hotel uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.has_role(p_hotel, array['owner', 'manager']::public.app_role[]) then
    raise exception 'Only an owner or manager can do that';
  end if;
  insert into public.hotel_secrets (hotel_id) values (p_hotel) on conflict do nothing;
  update public.hotel_secrets set join_code = public.random_code(8) where hotel_id = p_hotel returning join_code into c;
  return c;
end $$;

-- ─── Signing in, and ending sessions ────────────────────────────────────────
-- Stamped after the session exists. The app calls it without waiting and
-- ignores failures: bookkeeping must never fail a sign-in.
create or replace function public.note_sign_in()
returns void language sql security definer set search_path = public as $$
  insert into public.account_security (user_id, last_login_at)
  select auth.uid(), now() where public.session_ok()
  on conflict (user_id) do update set last_login_at = now()
$$;

-- "Sign out everywhere": ends every session of yours, this one included.
create or replace function public.revoke_my_sessions()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.account_security (user_id, sessions_invalidated_at) values (auth.uid(), now())
  on conflict (user_id) do update set sessions_invalidated_at = now();
end $$;

-- An owner or manager signs a team member out of every device (a lost phone,
-- someone leaving). Only an owner can do it to another owner.
create or replace function public.revoke_staff_sessions(p_hotel uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r public.app_role;
begin
  if not public.has_role(p_hotel, array['owner', 'manager']::public.app_role[]) then
    raise exception 'Only an owner or manager can do that';
  end if;
  select role into r from public.memberships where hotel_id = p_hotel and user_id = p_user;
  if not found then raise exception 'That person is not on this hotel''s team'; end if;
  if r = 'owner' and not public.has_role(p_hotel, array['owner']::public.app_role[]) then
    raise exception 'Only an owner can sign out an owner';
  end if;
  insert into public.account_security (user_id, sessions_invalidated_at) values (p_user, now())
  on conflict (user_id) do update set sessions_invalidated_at = now();
end $$;

-- Owners and managers: when each team member last signed in.
create or replace function public.staff_sign_ins(p_hotel uuid)
returns table (user_id uuid, last_login_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, s.last_login_at
  from public.memberships m
  left join public.account_security s on s.user_id = m.user_id
  where m.hotel_id = p_hotel
    and public.has_role(p_hotel, array['owner', 'manager']::public.app_role[])
$$;

-- ─── Two-step sign-in: recovery codes ───────────────────────────────────────
-- Supabase Auth runs the authenticator codes (TOTP, 30-second steps). These
-- are the paper fallback: ten single-use codes, shown once, stored hashed.
create table if not exists public.mfa_recovery_codes (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  salt       text not null,
  code_hash  text not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mfa_recovery_codes_user_idx on public.mfa_recovery_codes (user_id) where used_at is null;
create table if not exists public.mfa_recovery_failures (
  user_id uuid not null,
  at      timestamptz not null default now()
);
alter table public.mfa_recovery_codes enable row level security;
alter table public.mfa_recovery_failures enable row level security;
-- No policies: only the functions below touch them.

create or replace function public.recovery_hash(p_salt text, p_code text)
returns text language sql immutable as $$
  select encode(sha256(convert_to(p_salt || upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex')
$$;

-- New codes, straight after confirming an authenticator (an aal2 session).
-- Replaces any old ones. Returned once, as XXXXX-XXXXX.
create or replace function public.mfa_issue_recovery_codes()
returns text[] language plpgsql security definer set search_path = public as $$
declare
  codes text[] := '{}';
  c text;
  s text;
begin
  if not public.session_ok() or coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'Confirm a code from your authenticator app first';
  end if;
  delete from public.mfa_recovery_codes where user_id = auth.uid();
  for i in 1..10 loop
    c := public.random_code(10);
    s := public.random_code(16);
    insert into public.mfa_recovery_codes (user_id, salt, code_hash) values (auth.uid(), s, public.recovery_hash(s, c));
    codes := codes || (substr(c, 1, 5) || '-' || substr(c, 6, 5));
  end loop;
  return codes;
end $$;

create or replace function public.mfa_recovery_codes_left()
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.mfa_recovery_codes where user_id = auth.uid() and used_at is null
$$;

-- Lost the phone: after the password, a recovery code removes the old
-- authenticator so the person can sign in and set up a new one. Single use,
-- marked used in the same transaction that accepts it; 5 wrong tries in 15
-- minutes lock it; a switched-off account cannot come back this way.
create or replace function public.mfa_use_recovery_code(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare hit bigint;
begin
  if auth.uid() is null or public.session_revoked() then raise exception 'Sign in first'; end if;
  if (select count(*) from public.mfa_recovery_failures where user_id = auth.uid() and at > now() - interval '15 minutes') >= 5 then
    raise exception 'Too many wrong codes. Wait 15 minutes and try again.';
  end if;
  if exists (select 1 from public.memberships where user_id = auth.uid() and role is not null)
     and not exists (select 1 from public.memberships where user_id = auth.uid() and role is not null and active) then
    raise exception 'This account has been switched off. Ask your hotel''s owner or manager.';
  end if;
  select id into hit from public.mfa_recovery_codes
  where user_id = auth.uid() and used_at is null and code_hash = public.recovery_hash(salt, p_code)
  limit 1 for update;
  if hit is null then
    insert into public.mfa_recovery_failures (user_id) values (auth.uid());
    return false;
  end if;
  update public.mfa_recovery_codes set used_at = now() where id = hit;
  delete from auth.mfa_factors where user_id = auth.uid();
  insert into public.account_security (user_id, mfa_recovered_at) values (auth.uid(), now())
  on conflict (user_id) do update set mfa_recovered_at = now();
  return true;
end $$;

-- ─── Hotel-supplied addresses ───────────────────────────────────────────────
-- Photos appear on the public website and in every staff member's app: plain
-- https only, so a script address can never be stored in an image slot.
create or replace function public.photos_safe(p jsonb)
returns boolean language sql immutable as $$
  select coalesce(bool_and(coalesce(x ->> 'url', '') ~ '^https://[^\s"''<>]+$'), true)
  from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) x
$$;
alter table public.hotels drop constraint if exists hotels_photos_https;
alter table public.hotels add constraint hotels_photos_https check (public.photos_safe(photos));
alter table public.room_types drop constraint if exists room_types_photo_https;
alter table public.room_types add constraint room_types_photo_https check (photo_url is null or photo_url ~ '^https://[^\s"''<>]+$');

-- ─── Function access ────────────────────────────────────────────────────────
-- Only the guest and website functions in lib/access.js PUBLIC_FUNCTIONS are
-- open without signing in; everything here needs a signed-in user.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.guest_room_info(text)                    to anon, authenticated;
grant execute on function public.submit_guest_request(text, text, text, text) to anon, authenticated;
grant execute on function public.guest_stay(text)                         to anon, authenticated;
grant execute on function public.public_hotels()                          to anon, authenticated;
grant execute on function public.request_booking(text, uuid, date, date, text, text, text, int, text) to anon, authenticated;
grant execute on function public.session_ok()                             to authenticated;
grant execute on function public.session_revoked()                        to authenticated;
grant execute on function public.has_role(uuid, public.app_role[])        to authenticated;
grant execute on function public.can_see_request(uuid, text, uuid)        to authenticated;
grant execute on function public.can_see_task(uuid, uuid)                 to authenticated;
grant execute on function public.create_hotel(text, text, text, text)     to authenticated;
grant execute on function public.join_hotel(text, text, text)             to authenticated;
grant execute on function public.rotate_join_code(uuid)                   to authenticated;
grant execute on function public.complete_schedule(uuid)                  to authenticated;
grant execute on function public.random_code(int)                         to authenticated;
grant execute on function public.note_sign_in()                           to authenticated;
grant execute on function public.revoke_my_sessions()                     to authenticated;
grant execute on function public.revoke_staff_sessions(uuid, uuid)        to authenticated;
grant execute on function public.staff_sign_ins(uuid)                     to authenticated;
grant execute on function public.mfa_issue_recovery_codes()               to authenticated;
grant execute on function public.mfa_recovery_codes_left()                to authenticated;
grant execute on function public.mfa_use_recovery_code(text)              to authenticated;
grant execute on function public.photos_safe(jsonb)                       to authenticated;
