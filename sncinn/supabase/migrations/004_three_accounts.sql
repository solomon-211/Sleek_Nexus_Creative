-- SNCInn 004: three kinds of account, nothing else.
--
--   Owner    tracks how the hotel is doing (the owner's portal).
--   Manager  runs the hotel and does everything in it (the manager's portal).
--   Guest    books rooms and orders the hotel's services (their own account,
--            see 003; guests are not staff and have no membership).
--
-- The receptionist, housekeeping and maintenance roles are retired: the
-- database no longer accepts them on any plan, and anyone who held one goes
-- back to "waiting for approval" until the owner decides.
--
-- Run after 003_owner_manager_tenant.sql.

-- Retire the staff roles (role null = waiting for approval; no access).
update public.memberships set role = null
 where role in ('receptionist', 'housekeeping', 'maintenance');

-- Every plan: an owner and managers. Small: one owner and one manager.
create or replace function public.plan_roles(p_plan text)
returns public.app_role[] language sql immutable as $$
  select array['owner', 'manager']::public.app_role[]
$$;
create or replace function public.plan_account_limit(p_plan text)
returns int language sql immutable as $$
  select case p_plan when 'small' then 2 else null end
$$;

-- The manager does everything in the hotel, including correcting a payment
-- (every change stays in the audit trail the owner reads).
drop policy if exists payments_update on public.payments;
drop policy if exists payments_delete on public.payments;
create policy payments_update on public.payments for update to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]))
  with check (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));
create policy payments_delete on public.payments for delete to authenticated
  using (public.has_role(hotel_id, array['owner', 'manager']::public.app_role[]));

-- ─── Each person on their own side; replies across ──────────────────────────
-- Owner, manager and guest each sign in on their own and see only their own
-- side. The hotel never sees a guest's account (which guests have one, what
-- else they do on SNCInn); a guest never sees the hotel's staff side. What
-- crosses over is what the guest sends (a request, an order, a booking
-- request) and the hotel's reply to it.
drop policy if exists tenants_read on public.tenants;
create policy tenants_read on public.tenants for select to authenticated
  using (user_id = auth.uid() and public.session_ok());

-- The hotel's reply to a guest's request or order, shown in the guest's account.
alter table public.service_requests add column if not exists response text check (length(response) <= 500);
alter table public.service_requests add column if not exists responded_at timestamptz;
alter table public.service_requests add column if not exists responded_by uuid;

create or replace function public.request_reply_stamp()
returns trigger language plpgsql as $$
begin
  if new.response is distinct from old.response then
    new.response := nullif(trim(new.response), '');
    new.responded_at := case when new.response is null then null else now() end;
    new.responded_by := case when new.response is null then null else auth.uid() end;
    -- Answering an open request acknowledges it.
    if new.response is not null and new.status = 'open' then new.status := 'acknowledged'; end if;
  else
    new.responded_at := old.responded_at; new.responded_by := old.responded_by;
  end if;
  return new;
end $$;
drop trigger if exists service_requests_reply on public.service_requests;
-- Runs before the status-flow trigger (alphabetical order), so an answer that
-- acknowledges a request is timestamped like any other acknowledgement.
create trigger service_requests_areply before update on public.service_requests
  for each row execute function public.request_reply_stamp();

-- The guest's account now includes the hotel's replies.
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
        'quantity', q.quantity, 'service', s.name, 'price_usd', s.price_usd,
        'response', q.response, 'responded_at', q.responded_at) order by q.created_at desc), '[]'::jsonb)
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


grant execute on function public.tenant_overview() to authenticated;

-- ─── Function access ────────────────────────────────────────────────────────
-- New functions start open to everyone: close them, then reopen only the
-- guest and website ones (lib/access.js PUBLIC_FUNCTIONS).
revoke execute on all functions in schema public from public, anon;
grant execute on function public.guest_room_info(text)                    to anon, authenticated;
grant execute on function public.submit_guest_request(text, text, text, text) to anon, authenticated;
grant execute on function public.guest_stay(text)                         to anon, authenticated;
grant execute on function public.public_hotels()                          to anon, authenticated;
grant execute on function public.request_booking(text, uuid, date, date, text, text, text, int, text) to anon, authenticated;
