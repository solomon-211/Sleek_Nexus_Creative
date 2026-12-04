-- SNCInn 003: three kinds of account per hotel, each with its own door.
--
--   Owner    runs the business: overview, revenue, rooms and rates, services
--            and prices, the team, the hotel's website listing, the plan.
--   Manager  runs the hotel day to day: front desk, guest requests and service
--            orders, housekeeping, maintenance (Custom-plan staff roles sign
--            in through the same door and see only their own work).
--   Tenant   a guest's own account: their stays, their bill, the hotel's
--            services to order, their requests.
--
-- Tenants are not staff: they have no membership, so has_role() never lets
-- them near a staff table. Everything they see comes through the tenant_*
-- functions below, which return only their own stays.
--
-- Run after 002_access_and_sign_in.sql.

-- ─── Plans: Small now has an owner and a manager ────────────────────────────
create or replace function public.plan_roles(p_plan text)
returns public.app_role[] language sql immutable as $$
  select case p_plan
    when 'small'  then array['owner', 'manager']::public.app_role[]
    when 'medium' then array['owner', 'manager', 'housekeeping']::public.app_role[]
    else array['owner', 'manager', 'receptionist', 'housekeeping', 'maintenance']::public.app_role[]
  end
$$;
create or replace function public.plan_account_limit(p_plan text)
returns int language sql immutable as $$
  select case p_plan when 'small' then 2 else null end
$$;

create or replace function public.membership_plan_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plan text; lim int; others int;
begin
  select plan into v_plan from public.hotels where id = new.hotel_id;
  lim := public.plan_account_limit(v_plan);
  select count(*) into others from public.memberships
   where hotel_id = new.hotel_id and role is not null and user_id <> new.user_id;
  if new.role is null then
    -- A join request: only while the plan has room for another account.
    if lim is not null and tg_op = 'INSERT' and others >= lim then
      raise exception 'This hotel''s plan has % accounts (owner and manager), and both are taken.', lim;
    end if;
    return new;
  end if;
  if not (new.role = any (public.plan_roles(v_plan))) then
    raise exception 'The % plan does not include the % role', v_plan, new.role;
  end if;
  if lim is not null and (tg_op = 'INSERT' or old.role is null) and others >= lim then
    raise exception 'Your plan includes % accounts: an owner and a manager. Upgrade to add staff.', lim;
  end if;
  return new;
end $$;

-- ─── The hotel's services ───────────────────────────────────────────────────
-- What the hotel offers beyond the room: meals, laundry, airport pickup...
-- Shown on the public website and ordered from the tenant's account.
create table if not exists public.hotel_services (
  id          uuid primary key default gen_random_uuid(),
  hotel_id    uuid not null references public.hotels(id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  description text check (length(description) <= 500),
  category    text not null default 'other'
              check (category in ('food', 'laundry', 'transport', 'wellness', 'business', 'tours', 'other')),
  price_usd   numeric(12,2) check (price_usd >= 0), -- null: price on request
  unit        text check (length(unit) <= 30),        -- "per plate", "per kg", "per trip"
  available   boolean not null default true,
  sort        int not null default 0,
  created_at  timestamptz not null default now(),
  unique (id, hotel_id)
);
create index if not exists hotel_services_hotel_idx on public.hotel_services (hotel_id, sort);
create trigger audit_hotel_services after insert or update or delete on public.hotel_services
  for each row execute function public.audit_row();

-- ─── Tenant accounts ────────────────────────────────────────────────────────
-- A guest's own sign-in, linked to their guest record at each hotel.
create table if not exists public.tenants (
  user_id    uuid not null references auth.users(id) on delete cascade,
  hotel_id   uuid not null references public.hotels(id) on delete cascade,
  guest_id   uuid not null,
  full_name  text not null default '',
  phone      text,
  created_at timestamptz not null default now(),
  primary key (user_id, hotel_id),
  foreign key (guest_id, hotel_id) references public.guests (id, hotel_id) on delete cascade
);
create index if not exists tenants_guest_idx on public.tenants (hotel_id, guest_id);
create table if not exists public.tenant_link_failures (
  user_id uuid not null,
  at      timestamptz not null default now()
);

-- Is the caller a tenant of this hotel?
create or replace function public.is_tenant(p_hotel uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.session_ok() and exists (select 1 from public.tenants t where t.hotel_id = p_hotel and t.user_id = auth.uid())
$$;

alter table public.hotel_services enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_link_failures enable row level security;

create policy hotel_services_read on public.hotel_services for select to authenticated
  using (public.has_role(hotel_id) or public.is_tenant(hotel_id));
create policy hotel_services_insert on public.hotel_services for insert to authenticated
  with check (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));
create policy hotel_services_update on public.hotel_services for update to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]))
  with check (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));
create policy hotel_services_delete on public.hotel_services for delete to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));

-- Tenants see their own links; the front desk sees which guests have accounts.
create policy tenants_read on public.tenants for select to authenticated
  using ((user_id = auth.uid() and public.session_ok())
         or public.has_role(hotel_id, array['owner', 'manager', 'receptionist']::public.app_role[]));
create policy tenants_delete on public.tenants for delete to authenticated
  using ((user_id = auth.uid() and public.session_ok())
         or public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));
-- Linking happens only through tenant_link_stay().

-- ─── Service orders: a guest request for a catalogue item ───────────────────
alter table public.service_requests add column if not exists service_id uuid references public.hotel_services(id) on delete set null;
alter table public.service_requests add column if not exists quantity int not null default 1 check (quantity between 1 and 50);
alter table public.service_requests add column if not exists booking_id uuid references public.bookings(id) on delete set null;
alter table public.service_requests add column if not exists charged_at timestamptz;
alter table public.service_requests drop constraint if exists service_requests_source_check;
alter table public.service_requests add constraint service_requests_source_check check (source in ('guest_qr', 'staff', 'tenant_app'));

-- Delivered: the order goes on the guest's bill, once.
create or replace function public.service_order_charge()
returns trigger language plpgsql security definer set search_path = public as $$
declare s public.hotel_services;
begin
  if new.status = 'done' and old.status <> 'done' and new.service_id is not null
     and new.booking_id is not null and new.charged_at is null then
    select * into s from public.hotel_services where id = new.service_id;
    if s.id is not null and s.price_usd is not null and s.price_usd > 0 then
      insert into public.charges (hotel_id, booking_id, description, quantity, unit_usd)
      values (new.hotel_id, new.booking_id, s.name, new.quantity, s.price_usd);
      new.charged_at := now();
    end if;
  end if;
  return new;
end $$;
drop trigger if exists service_requests_charge on public.service_requests;
create trigger service_requests_charge before update on public.service_requests
  for each row execute function public.service_order_charge();

-- ─── What the tenant's account can do ───────────────────────────────────────
-- Link a stay to this account: the booking reference (first 8 characters, as
-- given at booking) and the phone number on the booking. Returns null when
-- nothing matches. 5 wrong tries in 15 minutes lock it.
create or replace function public.tenant_link_stay(p_reference text, p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  b public.bookings;
  g public.guests;
  want text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 7);
begin
  if not public.session_ok() then raise exception 'Sign in first'; end if;
  if (select count(*) from public.tenant_link_failures where user_id = auth.uid() and at > now() - interval '15 minutes') >= 5 then
    raise exception 'Too many tries. Wait 15 minutes, or ask the front desk.';
  end if;
  select * into b from public.bookings
   where upper(substr(id::text, 1, 8)) = upper(trim(coalesce(p_reference, '')))
     and status in ('reserved', 'checked_in', 'checked_out')
   limit 1;
  if b.id is not null then select * into g from public.guests where id = b.guest_id; end if;
  if b.id is null or length(want) < 6 or right(regexp_replace(coalesce(g.phone, ''), '\D', '', 'g'), 7) <> want then
    -- Recorded, then answered with null (raising would roll the record back).
    insert into public.tenant_link_failures (user_id) values (auth.uid());
    return null;
  end if;
  insert into public.tenants (user_id, hotel_id, guest_id, full_name, phone)
  values (auth.uid(), b.hotel_id, b.guest_id, g.full_name, g.phone)
  on conflict (user_id, hotel_id) do update set guest_id = excluded.guest_id;
  return jsonb_build_object('hotel_id', b.hotel_id, 'hotel_name', (select name from public.hotels where id = b.hotel_id));
end $$;

-- Everything the tenant's account shows, for every hotel they are linked to:
-- the hotel, their stays with the bill, their requests and orders, and the
-- services on offer. Only their own guest record's stays; nothing else.
create or replace function public.tenant_overview()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'hotel', jsonb_build_object('id', h.id, 'name', h.name, 'city', h.city, 'address', h.address, 'phone', h.phone,
                                'email', h.email, 'slug', case when h.listed then h.slug end, 'checkout_time', h.checkout_time,
                                'exchange_rate', h.exchange_rate, 'photo', h.photos -> 0 ->> 'url'),
    'guest', jsonb_build_object('full_name', t.full_name, 'phone', t.phone),
    'stays', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', b.id, 'reference', upper(substr(b.id::text, 1, 8)), 'status', b.status,
        'check_in', b.check_in, 'check_out', b.check_out, 'room', r.number, 'room_type', rt.name,
        'nights', f.nights, 'room_total_usd', f.room_total_usd, 'extras_total_usd', f.extras_total_usd,
        'total_usd', f.total_usd, 'paid_usd', f.paid_usd, 'balance_usd', f.balance_usd,
        'charges', (select coalesce(jsonb_agg(jsonb_build_object('description', c.description, 'quantity', c.quantity,
                     'unit_usd', c.unit_usd, 'amount_usd', c.amount_usd, 'created_at', c.created_at) order by c.created_at), '[]'::jsonb)
                    from public.charges c where c.booking_id = b.id),
        'payments', (select coalesce(jsonb_agg(jsonb_build_object('amount', p.amount, 'currency', p.currency, 'amount_usd', p.amount_usd,
                      'method', p.method, 'created_at', p.created_at) order by p.created_at), '[]'::jsonb)
                     from public.payments p where p.booking_id = b.id)
      ) order by b.check_in desc), '[]'::jsonb)
      from public.bookings b
      join public.rooms r on r.id = b.room_id
      join public.room_types rt on rt.id = r.room_type_id
      join public.booking_folios f on f.booking_id = b.id
      where b.guest_id = t.guest_id and b.status in ('reserved', 'checked_in', 'checked_out')),
    'requests', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', q.id, 'kind', q.kind, 'note', q.note, 'urgency', q.urgency, 'status', q.status, 'created_at', q.created_at,
        'quantity', q.quantity, 'service', s.name, 'price_usd', s.price_usd) order by q.created_at desc), '[]'::jsonb)
      from public.service_requests q
      join public.bookings b on b.id = q.booking_id
      left join public.hotel_services s on s.id = q.service_id
      where b.guest_id = t.guest_id),
    'services', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'description', s.description,
        'category', s.category, 'price_usd', s.price_usd, 'unit', s.unit) order by s.sort, s.name), '[]'::jsonb)
      from public.hotel_services s where s.hotel_id = h.id and s.available)
  ) order by t.created_at), '[]'::jsonb)
  from public.tenants t
  join public.hotels h on h.id = t.hotel_id
  where t.user_id = auth.uid() and public.session_ok()
$$;

-- The tenant's current stay at a hotel (checked in), or an error saying why not.
create or replace function public.tenant_current_stay(p_hotel uuid)
returns public.bookings language plpgsql stable security definer set search_path = public as $$
declare b public.bookings;
begin
  if not public.is_tenant(p_hotel) then raise exception 'This account is not linked to that hotel'; end if;
  select bk.* into b from public.bookings bk
   join public.tenants t on t.guest_id = bk.guest_id and t.hotel_id = bk.hotel_id
   where t.user_id = auth.uid() and bk.hotel_id = p_hotel and bk.status = 'checked_in'
   order by bk.checked_in_at desc limit 1;
  if b.id is null then raise exception 'Requests and orders open once you have checked in.'; end if;
  return b;
end $$;

-- A request from the tenant's account (towels, cleaning, a repair...).
create or replace function public.tenant_request(p_hotel uuid, p_kind text, p_note text default null, p_urgency text default 'normal')
returns uuid language plpgsql security definer set search_path = public as $$
declare b public.bookings; rid uuid;
begin
  b := public.tenant_current_stay(p_hotel);
  if (select count(*) from public.service_requests where booking_id = b.id and created_at > now() - interval '1 hour' and status <> 'done') >= 5 then
    raise exception 'Too many open requests. Please call reception.';
  end if;
  insert into public.service_requests (hotel_id, room_id, booking_id, kind, note, urgency, source)
  values (p_hotel, b.room_id, b.id, p_kind, left(nullif(trim(p_note), ''), 500),
          case when p_urgency in ('low', 'normal', 'urgent') then p_urgency else 'normal' end, 'tenant_app')
  returning id into rid;
  return rid;
end $$;

-- Order one of the hotel's services. It reaches the front desk as a request;
-- when it is marked done, it goes on the bill (service_order_charge).
create or replace function public.tenant_order_service(p_hotel uuid, p_service uuid, p_quantity int default 1, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare b public.bookings; s public.hotel_services; rid uuid;
begin
  b := public.tenant_current_stay(p_hotel);
  select * into s from public.hotel_services where id = p_service and hotel_id = p_hotel and available;
  if s.id is null then raise exception 'That service is not available'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then raise exception 'Choose a quantity from 1 to 50'; end if;
  if (select count(*) from public.service_requests where booking_id = b.id and created_at > now() - interval '1 hour' and status <> 'done') >= 5 then
    raise exception 'Too many open requests. Please call reception.';
  end if;
  insert into public.service_requests (hotel_id, room_id, booking_id, kind, note, source, service_id, quantity)
  values (p_hotel, b.room_id, b.id, case s.category when 'food' then 'room_service' else 'other' end,
          left(nullif(trim(coalesce(p_note, '')), ''), 500), 'tenant_app', s.id, p_quantity)
  returning id into rid;
  return rid;
end $$;

-- The tenant's name and phone, on every hotel they are linked to.
create or replace function public.tenant_update_profile(p_full_name text, p_phone text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.session_ok() then raise exception 'Sign in first'; end if;
  if length(trim(coalesce(p_full_name, ''))) < 2 then raise exception 'Enter your name'; end if;
  update public.tenants set full_name = left(trim(p_full_name), 120), phone = nullif(left(trim(coalesce(p_phone, '')), 40), '')
   where user_id = auth.uid();
end $$;

-- ─── The public website shows each hotel's services ─────────────────────────
create or replace function public.public_hotels()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', h.slug, 'name', h.name, 'city', h.city, 'address', h.address, 'phone', h.phone, 'email', h.email,
    'description', h.description, 'amenities', h.amenities, 'photos', h.photos, 'checkout_time', h.checkout_time,
    'exchange_rate', h.exchange_rate, 'rooms', (select count(*) from public.rooms r where r.hotel_id = h.id),
    'from_usd', (select min(t.base_rate_usd) from public.room_types t where t.hotel_id = h.id),
    'room_types', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'rate_usd', t.base_rate_usd,
                     'capacity', t.capacity, 'description', t.description, 'photo_url', t.photo_url) order by t.base_rate_usd), '[]'::jsonb)
                   from public.room_types t where t.hotel_id = h.id),
    'services', (select coalesce(jsonb_agg(jsonb_build_object('name', s.name, 'description', s.description, 'category', s.category,
                   'price_usd', s.price_usd, 'unit', s.unit) order by s.sort, s.name), '[]'::jsonb)
                 from public.hotel_services s where s.hotel_id = h.id and s.available)
  ) order by h.name), '[]'::jsonb)
  from public.hotels h
  where h.listed and h.slug is not null
$$;

-- ─── Function access ────────────────────────────────────────────────────────
revoke execute on all functions in schema public from public, anon;
grant execute on function public.guest_room_info(text)                    to anon, authenticated;
grant execute on function public.submit_guest_request(text, text, text, text) to anon, authenticated;
grant execute on function public.guest_stay(text)                         to anon, authenticated;
grant execute on function public.public_hotels()                          to anon, authenticated;
grant execute on function public.request_booking(text, uuid, date, date, text, text, text, int, text) to anon, authenticated;
grant execute on function public.is_tenant(uuid)                          to authenticated;
grant execute on function public.tenant_link_stay(text, text)             to authenticated;
grant execute on function public.tenant_overview()                        to authenticated;
grant execute on function public.tenant_request(uuid, text, text, text)   to authenticated;
grant execute on function public.tenant_order_service(uuid, uuid, int, text) to authenticated;
grant execute on function public.tenant_update_profile(text, text)        to authenticated;
