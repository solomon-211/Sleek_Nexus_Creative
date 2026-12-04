-- SNCInn: multi-tenant hotel management.
--
-- Run once in a NEW Supabase project (SQL Editor → New query → paste → Run).
-- Keep it separate from the marketing site's project: hotel data is customer
-- data and should not share keys or backups with the website's lead forms.
--
-- Every row belongs to a hotel (hotel_id). Row Level Security lets a signed-in
-- user see only the hotels they are a member of, and what they may change is
-- decided by their role in that hotel:
--   owner        everything, including money corrections and staff
--   manager      everything except removing owners
--   receptionist guests, bookings, check-in/out, charges, payments
--   housekeeping cleaning tasks, room status, guest requests
--   maintenance  maintenance logs and schedules, guest requests
-- A membership with role NULL is a pending join request (no access yet).

create extension if not exists btree_gist with schema extensions;

-- ─── Types ───────────────────────────────────────────────────────────────────
do $$ begin
  create type public.app_role as enum ('owner', 'manager', 'receptionist', 'housekeeping', 'maintenance');
exception when duplicate_object then null; end $$;

-- Short random code (letters and digits, no look-alikes), used for join codes
-- and the room QR tokens.
create or replace function public.random_code(len int)
returns text language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, len)
$$;

-- ─── Hotels and staff ────────────────────────────────────────────────────────
create table public.hotels (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (length(trim(name)) > 0),
  city           text,
  address        text,
  phone          text,
  email          text,
  -- SSP per 1 USD. Managers update it; every payment records the rate it used.
  exchange_rate  numeric(14,4) not null default 4500 check (exchange_rate > 0),
  checkout_time  time not null default '11:00',
  invoice_footer text,
  join_code      text not null unique default public.random_code(8),
  plan           text not null default 'pilot' check (plan in ('pilot', 'small', 'medium', 'large')),
  -- Public listing on the SNCInn website (/sncinn/hotels): off until the hotel opts in.
  listed         boolean not null default false,
  slug           text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description    text,
  amenities      text[] not null default '{}',
  -- Gallery for the public page: [{ "url": "...", "caption": "..." }], first is the cover.
  photos         jsonb not null default '[]' check (jsonb_typeof(photos) = 'array'),
  created_by     uuid default auth.uid(),
  created_at     timestamptz not null default now()
);

create table public.memberships (
  hotel_id   uuid not null references public.hotels(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       public.app_role,           -- null = waiting for approval
  full_name  text not null default '',
  phone      text,
  created_at timestamptz not null default now(),
  primary key (hotel_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

-- ─── Role helpers (used by every policy) ─────────────────────────────────────
-- security definer so policies on memberships can call it without recursion.
create or replace function public.has_role(p_hotel uuid, p_roles public.app_role[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.hotel_id = p_hotel
      and m.user_id = auth.uid()
      and m.role is not null
      and (p_roles is null or m.role = any (p_roles))
  )
$$;

-- ─── Rooms ───────────────────────────────────────────────────────────────────
create table public.room_types (
  id            uuid primary key default gen_random_uuid(),
  hotel_id      uuid not null references public.hotels(id) on delete cascade,
  name          text not null,
  base_rate_usd numeric(12,2) not null check (base_rate_usd >= 0),
  capacity      int not null default 2 check (capacity > 0),
  description   text,
  photo_url     text,
  created_at    timestamptz not null default now(),
  unique (id, hotel_id),
  unique (hotel_id, name)
);

create table public.rooms (
  id           uuid primary key default gen_random_uuid(),
  hotel_id     uuid not null references public.hotels(id) on delete cascade,
  room_type_id uuid not null,
  number       text not null,
  floor        text,
  status       text not null default 'available'
               check (status in ('available', 'occupied', 'dirty', 'cleaning', 'out_of_service')),
  -- Printed on the in-room QR code; lets a guest send a request without an account.
  qr_token     text not null unique default public.random_code(12),
  notes        text,
  created_at   timestamptz not null default now(),
  unique (id, hotel_id),
  unique (hotel_id, number),
  foreign key (room_type_id, hotel_id) references public.room_types (id, hotel_id)
);

-- ─── Guests and bookings ─────────────────────────────────────────────────────
create table public.guests (
  id            uuid primary key default gen_random_uuid(),
  hotel_id      uuid not null references public.hotels(id) on delete cascade,
  full_name     text not null check (length(trim(full_name)) > 0),
  phone         text,
  email         text,
  nationality   text,
  id_type       text check (id_type in ('national_id', 'passport', 'driving_licence', 'other')),
  id_number     text,
  id_photo_path text,             -- object path in the private "guest-ids" bucket
  notes         text,
  created_at    timestamptz not null default now(),
  unique (id, hotel_id)
);
create index guests_hotel_name_idx on public.guests (hotel_id, full_name);

create table public.bookings (
  id             uuid primary key default gen_random_uuid(),
  hotel_id       uuid not null references public.hotels(id) on delete cascade,
  room_id        uuid not null,
  guest_id       uuid not null,
  check_in       date not null,
  check_out      date not null,
  adults         int not null default 1 check (adults > 0),
  children       int not null default 0 check (children >= 0),
  source         text not null default 'walk_in' check (source in ('walk_in', 'phone', 'online', 'corporate')),
  status         text not null default 'reserved'
                 check (status in ('reserved', 'checked_in', 'checked_out', 'cancelled', 'no_show')),
  rate_usd       numeric(12,2) not null check (rate_usd >= 0),   -- per night
  company        text,          -- corporate / NGO billing name
  notes          text,
  checked_in_at  timestamptz,
  checked_out_at timestamptz,
  created_by     uuid default auth.uid(),
  created_at     timestamptz not null default now(),
  unique (id, hotel_id),
  check (check_out > check_in),
  foreign key (room_id, hotel_id)  references public.rooms  (id, hotel_id),
  foreign key (guest_id, hotel_id) references public.guests (id, hotel_id),
  -- The database itself refuses two live bookings for one room on overlapping
  -- nights, even if two receptionists save at the same moment.
  constraint bookings_no_double_booking exclude using gist (
    room_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status in ('reserved', 'checked_in'))
);
create index bookings_hotel_dates_idx on public.bookings (hotel_id, check_in, check_out);

-- Extras on a guest's bill (food, laundry, transport, discounts as negatives).
create table public.charges (
  id          uuid primary key default gen_random_uuid(),
  hotel_id    uuid not null references public.hotels(id) on delete cascade,
  booking_id  uuid not null,
  description text not null,
  quantity    numeric(10,2) not null default 1 check (quantity > 0),
  unit_usd    numeric(12,2) not null,
  amount_usd  numeric(12,2) generated always as (round(quantity * unit_usd, 2)) stored,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  foreign key (booking_id, hotel_id) references public.bookings (id, hotel_id) on delete cascade
);

create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  hotel_id      uuid not null references public.hotels(id) on delete cascade,
  booking_id    uuid not null,
  amount        numeric(14,2) not null check (amount > 0),
  currency      text not null check (currency in ('USD', 'SSP')),
  exchange_rate numeric(14,4) not null check (exchange_rate > 0),   -- SSP per USD when paid
  amount_usd    numeric(14,2) generated always as (
                  case when currency = 'USD' then amount else round(amount / exchange_rate, 2) end
                ) stored,
  method        text not null check (method in ('cash', 'mobile_money', 'bank_transfer', 'card')),
  reference     text,
  received_by   uuid default auth.uid(),
  created_at    timestamptz not null default now(),
  foreign key (booking_id, hotel_id) references public.bookings (id, hotel_id) on delete cascade
);
create index payments_hotel_created_idx on public.payments (hotel_id, created_at);

-- ─── Guest requests, housekeeping, maintenance ───────────────────────────────
create table public.service_requests (
  id              uuid primary key default gen_random_uuid(),
  hotel_id        uuid not null references public.hotels(id) on delete cascade,
  room_id         uuid not null,
  kind            text not null check (kind in ('cleaning', 'towels', 'maintenance', 'room_service', 'other')),
  note            text check (length(note) <= 500),
  urgency         text not null default 'normal' check (urgency in ('low', 'normal', 'urgent')),
  status          text not null default 'open' check (status in ('open', 'acknowledged', 'done')),
  source          text not null default 'staff' check (source in ('guest_qr', 'staff')),
  assigned_to     uuid,
  created_at      timestamptz not null default now(),
  acknowledged_at timestamptz,
  completed_at    timestamptz,
  foreign key (room_id, hotel_id) references public.rooms (id, hotel_id) on delete cascade
);
create index service_requests_hotel_status_idx on public.service_requests (hotel_id, status, created_at);

create table public.housekeeping_tasks (
  id           uuid primary key default gen_random_uuid(),
  hotel_id     uuid not null references public.hotels(id) on delete cascade,
  room_id      uuid not null,
  booking_id   uuid,
  kind         text not null default 'checkout_clean'
               check (kind in ('checkout_clean', 'stayover_clean', 'inspection', 'deep_clean')),
  status       text not null default 'pending' check (status in ('pending', 'in_progress', 'done')),
  assigned_to  uuid,
  due_date     date not null default current_date,
  notes        text,
  created_at   timestamptz not null default now(),
  completed_at timestamptz,
  foreign key (room_id, hotel_id) references public.rooms (id, hotel_id) on delete cascade
);
create index housekeeping_hotel_status_idx on public.housekeeping_tasks (hotel_id, status, due_date);

create table public.maintenance_logs (
  id          uuid primary key default gen_random_uuid(),
  hotel_id    uuid not null references public.hotels(id) on delete cascade,
  room_id     uuid,
  title       text not null,
  description text,
  priority    text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status      text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  assigned_to uuid,
  cost_usd    numeric(12,2) check (cost_usd >= 0),
  reported_by uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  foreign key (room_id, hotel_id) references public.rooms (id, hotel_id) on delete cascade
);

-- Preventive maintenance: "service the generator every 30 days".
create table public.maintenance_schedules (
  id         uuid primary key default gen_random_uuid(),
  hotel_id   uuid not null references public.hotels(id) on delete cascade,
  title      text not null,
  room_id    uuid,
  every_days int not null check (every_days > 0),
  next_due   date not null,
  last_done  date,
  created_at timestamptz not null default now(),
  foreign key (room_id, hotel_id) references public.rooms (id, hotel_id) on delete cascade
);

-- Work orders: a manager (or owner) tells a staff member what to do and where,
-- in a room or anywhere else ("Lobby", "Generator"). Staff see their list and
-- mark progress; only managers and owners create, reassign or delete work.
create table public.work_orders (
  id           uuid primary key default gen_random_uuid(),
  hotel_id     uuid not null references public.hotels(id) on delete cascade,
  assigned_to  uuid not null,
  assigned_by  uuid default auth.uid(),
  room_id      uuid,
  location     text,               -- when it is not a room
  title        text not null check (length(trim(title)) > 0),
  details      text,
  priority     text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  due_at       timestamptz,
  status       text not null default 'open' check (status in ('open', 'in_progress', 'done')),
  staff_note   text,               -- the assignee's reply ("fixed, needs a new part")
  created_at   timestamptz not null default now(),
  started_at   timestamptz,
  completed_at timestamptz,
  foreign key (room_id, hotel_id) references public.rooms (id, hotel_id) on delete cascade,
  foreign key (hotel_id, assigned_to) references public.memberships (hotel_id, user_id) on delete cascade,
  check (room_id is not null or location is not null)
);
create index work_orders_hotel_status_idx on public.work_orders (hotel_id, status, due_at);
create index work_orders_assignee_idx on public.work_orders (assigned_to, status);

-- ─── Audit trail ─────────────────────────────────────────────────────────────
create table public.audit_log (
  id         bigint generated always as identity primary key,
  hotel_id   uuid not null,          -- no FK: the trail must survive deletions
  actor      uuid,
  action     text not null,        -- insert / update / delete
  table_name text not null,
  record_id  text,
  details    jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_hotel_created_idx on public.audit_log (hotel_id, created_at desc);

create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r jsonb := to_jsonb(coalesce(new, old));
  d jsonb;
begin
  if tg_op = 'UPDATE' then
    -- only the columns that changed
    select jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value))
      into d
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value;
    if d is null then return new; end if;
  else
    d := r;
  end if;
  insert into public.audit_log (hotel_id, actor, action, table_name, record_id, details)
  values (
    case when tg_table_name = 'hotels' then (r->>'id')::uuid else (r->>'hotel_id')::uuid end,
    auth.uid(), lower(tg_op), tg_table_name,
    coalesce(r->>'id', r->>'user_id'), d
  );
  return coalesce(new, old);
end $$;

create trigger audit_hotels      after update                     on public.hotels      for each row execute function public.audit_row();
create trigger audit_memberships after insert or update or delete on public.memberships for each row execute function public.audit_row();
create trigger audit_rooms       after insert or update or delete on public.rooms       for each row execute function public.audit_row();
create trigger audit_room_types  after insert or update or delete on public.room_types  for each row execute function public.audit_row();
create trigger audit_bookings    after insert or update or delete on public.bookings    for each row execute function public.audit_row();
create trigger audit_charges     after insert or update or delete on public.charges     for each row execute function public.audit_row();
create trigger audit_payments    after insert or update or delete on public.payments    for each row execute function public.audit_row();
create trigger audit_work_orders after insert or update or delete on public.work_orders for each row execute function public.audit_row();

-- ─── Workflow triggers ───────────────────────────────────────────────────────
-- Check-in / check-out stamp the time and move the room's status; check-out
-- also puts a cleaning task on the housekeeping list.
create or replace function public.booking_status_flow()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'checked_in' then
      if old.status <> 'reserved' then
        raise exception 'Only a reserved booking can be checked in (this one is %)', old.status;
      end if;
      new.checked_in_at := now();
      update public.rooms set status = 'occupied' where id = new.room_id;
    elsif new.status = 'checked_out' then
      if old.status <> 'checked_in' then
        raise exception 'Only a checked-in booking can be checked out (this one is %)', old.status;
      end if;
      new.checked_out_at := now();
      update public.rooms set status = 'dirty' where id = new.room_id;
      insert into public.housekeeping_tasks (hotel_id, room_id, booking_id, kind)
      values (new.hotel_id, new.room_id, new.id, 'checkout_clean');
    elsif old.status in ('checked_out', 'cancelled', 'no_show') then
      raise exception 'A % booking cannot be changed back', old.status;
    elsif new.status in ('cancelled', 'no_show') and old.status <> 'reserved' then
      raise exception 'Only a reserved booking can be cancelled or marked no-show';
    end if;
  end if;
  return new;
end $$;
create trigger bookings_status_flow before update on public.bookings
  for each row execute function public.booking_status_flow();

-- Finishing a clean makes the room available again (unless a guest is in it).
create or replace function public.housekeeping_done_flow()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'in_progress' and old.status = 'pending' then
    update public.rooms set status = 'cleaning' where id = new.room_id and status = 'dirty';
  elsif new.status = 'done' and old.status <> 'done' then
    new.completed_at := now();
    if new.kind in ('checkout_clean', 'deep_clean', 'inspection') then
      update public.rooms set status = 'available'
       where id = new.room_id and status in ('dirty', 'cleaning');
    end if;
  end if;
  return new;
end $$;
create trigger housekeeping_done before update on public.housekeeping_tasks
  for each row execute function public.housekeeping_done_flow();

create or replace function public.request_status_flow()
returns trigger language plpgsql as $$
begin
  -- Reopened (the problem came back): it starts its clock again.
  if new.status = 'open' and old.status = 'done' then
    new.completed_at := null;
    new.acknowledged_at := null;
    new.created_at := now();
  end if;
  if new.status = 'acknowledged' and old.status = 'open' then new.acknowledged_at := now(); end if;
  if new.status = 'done' and old.status <> 'done' then
    new.completed_at := now();
    new.acknowledged_at := coalesce(new.acknowledged_at, now());
  end if;
  return new;
end $$;
create trigger service_requests_status before update on public.service_requests
  for each row execute function public.request_status_flow();

create or replace function public.maintenance_status_flow()
returns trigger language plpgsql as $$
begin
  if new.status = 'resolved' and old.status <> 'resolved' then new.resolved_at := now(); end if;
  return new;
end $$;
create trigger maintenance_logs_status before update on public.maintenance_logs
  for each row execute function public.maintenance_status_flow();

-- Work orders: the assignee may only move the status and add a note; the
-- task itself (what, where, who, when) is the manager's to change.
create or replace function public.work_order_flow()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.has_role(new.hotel_id, array['owner', 'manager']::public.app_role[]) then
    if new.assigned_to <> auth.uid() then raise exception 'This task is not assigned to you'; end if;
    if (new.title, new.details, new.room_id, new.location, new.priority, new.due_at, new.assigned_to, new.hotel_id)
       is distinct from (old.title, old.details, old.room_id, old.location, old.priority, old.due_at, old.assigned_to, old.hotel_id) then
      raise exception 'Only a manager can change what the task is, where, or who does it';
    end if;
  end if;
  if new.status = 'in_progress' and old.status = 'open' then new.started_at := now(); end if;
  if new.status = 'done' and old.status <> 'done' then
    new.completed_at := now();
    new.started_at := coalesce(new.started_at, now());
  end if;
  if new.status <> 'done' then new.completed_at := null; end if;
  return new;
end $$;
create trigger work_orders_flow before update on public.work_orders
  for each row execute function public.work_order_flow();

-- Plans (see the pricing on the SNCInn page): Small up to 15 rooms, Medium up
-- to 50, Large and the free pilot unlimited. The plan is set by Sleek Nexus
-- Creative (SQL editor / service role), never by the hotel itself.
create or replace function public.plan_room_limit(p_plan text)
returns int language sql immutable as $$
  select case p_plan when 'small' then 15 when 'medium' then 50 else null end
$$;

create or replace function public.hotel_plan_guard()
returns trigger language plpgsql as $$
begin
  if new.plan is distinct from old.plan and auth.uid() is not null then
    raise exception 'Plans are changed by Sleek Nexus Creative. Contact us to upgrade.';
  end if;
  return new;
end $$;
create trigger hotels_plan_guard before update on public.hotels
  for each row execute function public.hotel_plan_guard();

create or replace function public.room_limit_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim int;
begin
  select public.plan_room_limit(plan) into lim from public.hotels where id = new.hotel_id;
  if lim is not null and (select count(*) from public.rooms where hotel_id = new.hotel_id) >= lim then
    raise exception 'Your plan includes up to % rooms. Upgrade to add more.', lim;
  end if;
  return new;
end $$;
create trigger rooms_limit before insert on public.rooms
  for each row execute function public.room_limit_guard();

-- Who can sign in, by plan (keep in step with ACCESS in the app's lib/plans.js).
-- Tenants never need an account: they use the room's QR portal on every plan.
--   small   one account: the manager (stored as the owner role) runs everything
--   medium  owner, manager and staff (stored as the housekeeping role)
--   large / pilot ("custom")  every role
create or replace function public.plan_roles(p_plan text)
returns public.app_role[] language sql immutable as $$
  select case p_plan
    when 'small'  then array['owner']::public.app_role[]
    when 'medium' then array['owner', 'manager', 'housekeeping']::public.app_role[]
    else array['owner', 'manager', 'receptionist', 'housekeeping', 'maintenance']::public.app_role[]
  end
$$;
create or replace function public.plan_account_limit(p_plan text)
returns int language sql immutable as $$
  select case p_plan when 'small' then 1 else null end
$$;

create or replace function public.membership_plan_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plan text; lim int;
begin
  select plan into v_plan from public.hotels where id = new.hotel_id;
  lim := public.plan_account_limit(v_plan);
  -- One-account plans take no join requests.
  if new.role is null then
    if lim is not null and tg_op = 'INSERT' then
      raise exception 'This hotel''s plan has one account. Staff accounts come with the Medium plan.';
    end if;
    return new;
  end if;
  if not (new.role = any (public.plan_roles(v_plan))) then
    raise exception 'The % plan does not include the % role', v_plan, new.role;
  end if;
  if lim is not null and (tg_op = 'INSERT' or old.role is null)
     and (select count(*) from public.memberships
          where hotel_id = new.hotel_id and role is not null and user_id <> new.user_id) >= lim then
    raise exception 'Your plan includes % account. Upgrade to add staff.', lim;
  end if;
  return new;
end $$;
create trigger memberships_plan before insert or update on public.memberships
  for each row execute function public.membership_plan_guard();

-- Members may not promote themselves; only an owner can make or remove owners.
create or replace function public.membership_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if;   -- SQL editor / service role
  if tg_op = 'DELETE' then
    if old.role = 'owner' and not public.has_role(old.hotel_id, array['owner']::public.app_role[]) then
      raise exception 'Only an owner can remove an owner';
    end if;
    if old.role = 'owner' and (select count(*) from public.memberships
                               where hotel_id = old.hotel_id and role = 'owner') = 1 then
      raise exception 'A hotel must keep at least one owner';
    end if;
    return old;
  end if;
  if new.hotel_id <> old.hotel_id or new.user_id <> old.user_id then
    raise exception 'A membership cannot be moved';
  end if;
  if new.user_id = auth.uid() and new.role is distinct from old.role then
    raise exception 'You cannot change your own role';
  end if;
  if (new.role = 'owner' or old.role = 'owner') and new.role is distinct from old.role
     and not public.has_role(new.hotel_id, array['owner']::public.app_role[]) then
    raise exception 'Only an owner can grant or remove the owner role';
  end if;
  return new;
end $$;
create trigger memberships_guard before update or delete on public.memberships
  for each row execute function public.membership_guard();

-- ─── Views ───────────────────────────────────────────────────────────────────
-- One line per booking with its bill. security_invoker: the caller's RLS applies.
create view public.booking_folios with (security_invoker = true) as
select
  b.id as booking_id,
  b.hotel_id,
  (b.check_out - b.check_in)                          as nights,
  round((b.check_out - b.check_in) * b.rate_usd, 2)   as room_total_usd,
  coalesce(c.total, 0)                                as extras_total_usd,
  round((b.check_out - b.check_in) * b.rate_usd, 2) + coalesce(c.total, 0) as total_usd,
  coalesce(p.total, 0)                                as paid_usd,
  round((b.check_out - b.check_in) * b.rate_usd, 2) + coalesce(c.total, 0) - coalesce(p.total, 0) as balance_usd
from public.bookings b
left join (select booking_id, sum(amount_usd) total from public.charges  group by booking_id) c on c.booking_id = b.id
left join (select booking_id, sum(amount_usd) total from public.payments group by booking_id) p on p.booking_id = b.id;

-- Guest requests with an escalation flag: open for more than 15 minutes (5
-- when urgent), or acknowledged but not done after an hour.
create view public.service_requests_live with (security_invoker = true) as
select r.*,
  (r.status = 'open' and r.created_at < now() - case when r.urgency = 'urgent' then interval '5 minutes' else interval '15 minutes' end)
  or (r.status = 'acknowledged' and r.acknowledged_at < now() - interval '60 minutes') as escalated
from public.service_requests r;

-- ─── Functions the app calls ─────────────────────────────────────────────────
-- Register a hotel; the caller becomes its owner.
create or replace function public.create_hotel(p_name text, p_city text, p_full_name text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.hotels (name, city, phone, created_by)
  values (trim(p_name), nullif(trim(p_city), ''), p_phone, auth.uid())
  returning id into h;
  insert into public.memberships (hotel_id, user_id, role, full_name, phone)
  values (h, auth.uid(), 'owner', coalesce(nullif(trim(p_full_name), ''), 'Owner'), p_phone);
  return h;
end $$;

-- Ask to join a hotel's staff with the code a manager shared. Lands as pending.
create or replace function public.join_hotel(p_code text, p_full_name text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into h from public.hotels where join_code = upper(trim(p_code));
  if h is null then raise exception 'No hotel has that join code'; end if;
  insert into public.memberships (hotel_id, user_id, role, full_name, phone)
  values (h, auth.uid(), null, trim(p_full_name), p_phone)
  on conflict (hotel_id, user_id) do nothing;
  return h;
end $$;

-- New join code (e.g. after a staff member leaves).
create or replace function public.rotate_join_code(p_hotel uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.has_role(p_hotel, array['owner', 'manager']::public.app_role[]) then
    raise exception 'Only an owner or manager can do that';
  end if;
  update public.hotels set join_code = public.random_code(8) where id = p_hotel returning join_code into c;
  return c;
end $$;

-- Mark a preventive maintenance item done and roll its next due date forward.
create or replace function public.complete_schedule(p_schedule uuid)
returns void language plpgsql security definer set search_path = public as $$
declare s public.maintenance_schedules;
begin
  select * into s from public.maintenance_schedules where id = p_schedule;
  if s.id is null or not public.has_role(s.hotel_id, array['owner', 'manager', 'maintenance']::public.app_role[]) then
    raise exception 'Not allowed';
  end if;
  update public.maintenance_schedules
     set last_done = current_date, next_due = current_date + s.every_days
   where id = p_schedule;
end $$;

-- Guest QR page: what room is this? (No account needed; the token is the key.)
create or replace function public.guest_room_info(p_token text)
returns table (hotel_name text, room_number text)
language sql stable security definer set search_path = public as $$
  select h.name, r.number
  from public.rooms r join public.hotels h on h.id = r.hotel_id
  where r.qr_token = p_token
$$;

-- Guest portal (the tenant's view, behind the room's QR code): the current
-- stay in that room, its bill, and the requests made during it. Only what a
-- guest needs: first name, dates, totals. No ID, phone, or other guests.
create or replace function public.guest_stay(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'hotel', jsonb_build_object('name', h.name, 'phone', h.phone, 'checkout_time', h.checkout_time, 'exchange_rate', h.exchange_rate),
    'room', jsonb_build_object('number', r.number, 'type', t.name),
    'stay', (
      select jsonb_build_object(
        'first_name', split_part(g.full_name, ' ', 1),
        'check_in', b.check_in, 'check_out', b.check_out, 'nights', f.nights,
        'total_usd', f.total_usd, 'paid_usd', f.paid_usd, 'balance_usd', f.balance_usd,
        'extras', (select coalesce(jsonb_agg(jsonb_build_object('description', c.description, 'amount_usd', c.amount_usd) order by c.created_at), '[]'::jsonb)
                   from public.charges c where c.booking_id = b.id))
      from public.bookings b
      join public.guests g on g.id = b.guest_id
      join public.booking_folios f on f.booking_id = b.id
      where b.room_id = r.id and b.status = 'checked_in'
      order by b.checked_in_at desc limit 1),
    'requests', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', q.kind, 'note', q.note, 'urgency', q.urgency, 'status', q.status, 'created_at', q.created_at) order by q.created_at desc), '[]'::jsonb)
      from public.service_requests q
      where q.room_id = r.id and q.created_at > now() - interval '3 days'
        and q.created_at >= coalesce((select max(b2.checked_in_at) from public.bookings b2 where b2.room_id = r.id and b2.status = 'checked_in'), now() - interval '3 days'))
  )
  from public.rooms r
  join public.hotels h on h.id = r.hotel_id
  join public.room_types t on t.id = r.room_type_id
  where r.qr_token = p_token
$$;

-- ─── The public SNCInn website ───────────────────────────────────────────────
-- Listed hotels, their room types and rates. Nothing about guests or staff.
create or replace function public.public_hotels()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', h.slug, 'name', h.name, 'city', h.city, 'address', h.address, 'phone', h.phone, 'email', h.email,
    'description', h.description, 'amenities', h.amenities, 'photos', h.photos, 'checkout_time', h.checkout_time,
    'exchange_rate', h.exchange_rate, 'rooms', (select count(*) from public.rooms r where r.hotel_id = h.id),
    'from_usd', (select min(t.base_rate_usd) from public.room_types t where t.hotel_id = h.id),
    'room_types', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'rate_usd', t.base_rate_usd,
                     'capacity', t.capacity, 'description', t.description, 'photo_url', t.photo_url) order by t.base_rate_usd), '[]'::jsonb)
                   from public.room_types t where t.hotel_id = h.id)
  ) order by h.name), '[]'::jsonb)
  from public.hotels h
  where h.listed and h.slug is not null
$$;

-- An online booking request from the website: books the first free room of
-- the chosen type (the double-booking rule still applies) and lands on the
-- hotel's dashboard as a reserved, online booking. Returns a short reference.
create or replace function public.request_booking(
  p_slug text, p_room_type uuid, p_check_in date, p_check_out date,
  p_name text, p_phone text, p_email text default null, p_adults int default 1, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  h public.hotels;
  t public.room_types;
  free_room uuid;
  g uuid;
  b uuid;
begin
  select * into h from public.hotels where slug = p_slug and listed;
  if h.id is null then raise exception 'This hotel is not taking online bookings'; end if;
  select * into t from public.room_types where id = p_room_type and hotel_id = h.id;
  if t.id is null then raise exception 'Choose a room type'; end if;
  if p_check_in < current_date or p_check_out <= p_check_in or p_check_out > p_check_in + 30 then
    raise exception 'Choose valid dates (up to 30 nights, starting today or later)';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 or length(trim(coalesce(p_phone, ''))) < 6 then
    raise exception 'Enter your name and a phone number the hotel can call';
  end if;
  if p_adults < 1 or p_adults > t.capacity then raise exception 'This room sleeps up to %', t.capacity; end if;
  -- Flood protection: at most 20 online requests per hotel per hour.
  if (select count(*) from public.bookings where hotel_id = h.id and source = 'online' and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many requests right now. Please call the hotel.';
  end if;

  select r.id into free_room
  from public.rooms r
  where r.hotel_id = h.id and r.room_type_id = t.id and r.status <> 'out_of_service'
    and not exists (select 1 from public.bookings x where x.room_id = r.id and x.status in ('reserved', 'checked_in')
                    and daterange(x.check_in, x.check_out, '[)') && daterange(p_check_in, p_check_out, '[)'))
  order by r.number limit 1;
  if free_room is null then raise exception 'No % rooms are free for those dates. Try other dates or another room type.', t.name; end if;

  insert into public.guests (hotel_id, full_name, phone, email)
  values (h.id, left(trim(p_name), 120), left(trim(p_phone), 40), nullif(left(trim(coalesce(p_email, '')), 120), ''))
  returning id into g;
  insert into public.bookings (hotel_id, room_id, guest_id, check_in, check_out, adults, source, rate_usd, notes)
  values (h.id, free_room, g, p_check_in, p_check_out, p_adults, 'online', t.base_rate_usd,
          nullif('Online request. ' || left(coalesce(p_note, ''), 400), 'Online request. '))
  returning id into b;
  return upper(substr(b::text, 1, 8));
end $$;

-- Guest QR page: send a request. Limited to 5 open requests per room per hour.
create or replace function public.submit_guest_request(p_token text, p_kind text, p_note text default null, p_urgency text default 'normal')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  rm public.rooms;
  rid uuid;
begin
  select * into rm from public.rooms where qr_token = p_token;
  if rm.id is null then raise exception 'This QR code is not valid'; end if;
  if (select count(*) from public.service_requests
      where room_id = rm.id and created_at > now() - interval '1 hour' and status <> 'done') >= 5 then
    raise exception 'Too many requests from this room. Please call reception.';
  end if;
  insert into public.service_requests (hotel_id, room_id, kind, note, urgency, source)
  values (rm.hotel_id, rm.id, p_kind, left(nullif(trim(p_note), ''), 500),
          case when p_urgency in ('low', 'normal', 'urgent') then p_urgency else 'normal' end, 'guest_qr')
  returning id into rid;
  return rid;
end $$;

-- ─── Row Level Security ──────────────────────────────────────────────────────
alter table public.hotels                enable row level security;
alter table public.memberships           enable row level security;
alter table public.room_types            enable row level security;
alter table public.rooms                 enable row level security;
alter table public.guests                enable row level security;
alter table public.bookings              enable row level security;
alter table public.charges               enable row level security;
alter table public.payments              enable row level security;
alter table public.service_requests      enable row level security;
alter table public.housekeeping_tasks    enable row level security;
alter table public.maintenance_logs      enable row level security;
alter table public.maintenance_schedules enable row level security;
alter table public.audit_log             enable row level security;
alter table public.work_orders           enable row level security;

-- Hotels: members read; owner/manager edit. Created only through create_hotel().
create policy hotels_read   on public.hotels for select to authenticated using (public.has_role(id));
create policy hotels_update on public.hotels for update to authenticated
  using (public.has_role(id, array['owner', 'manager']::public.app_role[]))
  with check (public.has_role(id, array['owner', 'manager']::public.app_role[]));

-- Memberships: see your own (even pending) and your hotel's staff; owner/manager manage.
create policy memberships_read on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.has_role(hotel_id));
create policy memberships_update on public.memberships for update to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]) or user_id = auth.uid())
  with check (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]) or user_id = auth.uid());
create policy memberships_delete on public.memberships for delete to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]) or user_id = auth.uid());

-- Shorthand used below: one read policy for any member, one write policy for the listed roles.
do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('room_types',            array['owner','manager']),
      ('rooms',                 array['owner','manager']),
      ('guests',                array['owner','manager','receptionist']),
      ('bookings',              array['owner','manager','receptionist']),
      ('charges',               array['owner','manager','receptionist']),
      ('service_requests',      array['owner','manager','receptionist','housekeeping','maintenance']),
      ('housekeeping_tasks',    array['owner','manager','receptionist','housekeeping']),
      ('maintenance_logs',      array['owner','manager','receptionist','housekeeping','maintenance']),
      ('maintenance_schedules', array['owner','manager','maintenance'])
    ) as v(tbl, roles)
  loop
    execute format('create policy %1$s_read on public.%1$I for select to authenticated using (public.has_role(hotel_id))', t.tbl);
    execute format('create policy %1$s_insert on public.%1$I for insert to authenticated with check (public.has_role(hotel_id, %2$L::public.app_role[]))', t.tbl, t.roles);
    execute format('create policy %1$s_update on public.%1$I for update to authenticated using (public.has_role(hotel_id, %2$L::public.app_role[])) with check (public.has_role(hotel_id, %2$L::public.app_role[]))', t.tbl, t.roles);
    execute format('create policy %1$s_delete on public.%1$I for delete to authenticated using (public.has_role(hotel_id, array[''owner'',''manager'']::public.app_role[]))', t.tbl);
  end loop;
end $$;

-- Room status is the manager's to set by hand. Otherwise it changes on its
-- own: check-in (occupied), check-out (needs cleaning), cleaning done (available).
-- Maintenance staff work their own logs.
create policy maintenance_logs_update_maint on public.maintenance_logs for update to authenticated
  using (public.has_role(hotel_id, array['maintenance']::public.app_role[]))
  with check (public.has_role(hotel_id, array['maintenance']::public.app_role[]));

-- Payments: reception records them; only an owner can correct or delete one
-- (every change is in the audit trail either way).
create policy payments_read   on public.payments for select to authenticated using (public.has_role(hotel_id));
create policy payments_insert on public.payments for insert to authenticated
  with check (public.has_role(hotel_id, array['owner','manager','receptionist']::public.app_role[]));
create policy payments_update on public.payments for update to authenticated
  using (public.has_role(hotel_id, array['owner']::public.app_role[]))
  with check (public.has_role(hotel_id, array['owner']::public.app_role[]));
create policy payments_delete on public.payments for delete to authenticated
  using (public.has_role(hotel_id, array['owner']::public.app_role[]));

-- Work orders: managers and owners run them; staff see and update their own.
create policy work_orders_read on public.work_orders for select to authenticated
  using (public.has_role(hotel_id, array['owner','manager']::public.app_role[])
         or (assigned_to = auth.uid() and public.has_role(hotel_id)));
create policy work_orders_insert on public.work_orders for insert to authenticated
  with check (public.has_role(hotel_id, array['owner','manager']::public.app_role[]));
create policy work_orders_update on public.work_orders for update to authenticated
  using (public.has_role(hotel_id, array['owner','manager']::public.app_role[])
         or (assigned_to = auth.uid() and public.has_role(hotel_id)))
  with check (public.has_role(hotel_id, array['owner','manager']::public.app_role[])
              or (assigned_to = auth.uid() and public.has_role(hotel_id)));
create policy work_orders_delete on public.work_orders for delete to authenticated
  using (public.has_role(hotel_id, array['owner','manager']::public.app_role[]));

-- Audit trail: owners and managers read; nobody writes directly.
create policy audit_read on public.audit_log for select to authenticated
  using (public.has_role(hotel_id, array['owner','manager']::public.app_role[]));

-- Function access: the guest QR functions are open to anyone with a token;
-- the rest need a signed-in user.
revoke execute on all functions in schema public from public, anon;
grant  execute on function public.guest_room_info(text)                    to anon, authenticated;
grant  execute on function public.submit_guest_request(text, text, text, text) to anon, authenticated;
grant  execute on function public.guest_stay(text)                         to anon, authenticated;
grant  execute on function public.public_hotels()                          to anon, authenticated;
grant  execute on function public.request_booking(text, uuid, date, date, text, text, text, int, text) to anon, authenticated;
grant  execute on function public.create_hotel(text, text, text, text)     to authenticated;
grant  execute on function public.join_hotel(text, text, text)             to authenticated;
grant  execute on function public.rotate_join_code(uuid)                   to authenticated;
grant  execute on function public.complete_schedule(uuid)                  to authenticated;
grant  execute on function public.has_role(uuid, public.app_role[])        to authenticated;
grant  execute on function public.random_code(int)                         to authenticated;

-- ─── Guest ID photos (private storage bucket) ────────────────────────────────
-- Files are stored as <hotel_id>/<guest_id>.<ext>; only that hotel's front desk
-- and managers can read or write them.
insert into storage.buckets (id, name, public)
values ('guest-ids', 'guest-ids', false)
on conflict (id) do nothing;

create policy guest_ids_read on storage.objects for select to authenticated
  using (bucket_id = 'guest-ids'
         and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','manager','receptionist']::public.app_role[]));
create policy guest_ids_write on storage.objects for insert to authenticated
  with check (bucket_id = 'guest-ids'
              and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','manager','receptionist']::public.app_role[]));
create policy guest_ids_update on storage.objects for update to authenticated
  using (bucket_id = 'guest-ids'
         and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','manager','receptionist']::public.app_role[]));

-- ─── Hotel photos (public bucket: they appear on the SNCInn website) ─────────
-- Stored as <hotel_id>/<file>; anyone can view, only that hotel's owner and
-- managers can add, replace or remove them.
insert into storage.buckets (id, name, public)
values ('hotel-photos', 'hotel-photos', true)
on conflict (id) do nothing;

create policy hotel_photos_write on storage.objects for insert to authenticated
  with check (bucket_id = 'hotel-photos'
              and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','manager']::public.app_role[]));
create policy hotel_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'hotel-photos'
         and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','manager']::public.app_role[]));
create policy hotel_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'hotel-photos'
         and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','manager']::public.app_role[]));

-- ─── Realtime: live alerts for guest requests and cleaning tasks ─────────────
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.service_requests, public.housekeeping_tasks, public.work_orders;
  end if;
end $$;
