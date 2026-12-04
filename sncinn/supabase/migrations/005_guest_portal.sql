-- SNCInn 005: the guest's account, complete. A guest can book a stay from
-- their own account (it is linked to them straight away, using the details
-- the hotel already has for them) and cancel an upcoming booking.
--
-- Run after 004_three_accounts.sql.

-- Book from the guest's account. Same rules as the website's online request
-- (listed hotel, valid dates, the double-booking rule, flood limits), plus:
-- a returning guest keeps one guest record per hotel, and at most 5 upcoming
-- bookings per account per hotel.
create or replace function public.tenant_book(
  p_slug text, p_room_type uuid, p_check_in date, p_check_out date,
  p_adults int default 1, p_note text default null, p_name text default null, p_phone text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  h public.hotels;
  t public.room_types;
  link public.tenants;
  free_room uuid;
  g uuid;
  b uuid;
  who text;
  phone text;
begin
  if not public.session_ok() then raise exception 'Sign in first'; end if;
  select * into h from public.hotels where slug = p_slug and listed;
  if h.id is null then raise exception 'This hotel is not taking online bookings'; end if;
  select * into t from public.room_types where id = p_room_type and hotel_id = h.id;
  if t.id is null then raise exception 'Choose a room type'; end if;
  if p_check_in < current_date or p_check_out <= p_check_in or p_check_out > p_check_in + 30 then
    raise exception 'Choose valid dates (up to 30 nights, starting today or later)';
  end if;
  if p_adults < 1 or p_adults > t.capacity then raise exception 'This room sleeps up to %', t.capacity; end if;
  if (select count(*) from public.bookings where hotel_id = h.id and source = 'online' and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many requests right now. Please call the hotel.';
  end if;

  select * into link from public.tenants where user_id = auth.uid() and hotel_id = h.id;
  if link.user_id is not null then
    if (select count(*) from public.bookings where guest_id = link.guest_id and status = 'reserved' and check_in >= current_date) >= 5 then
      raise exception 'You already have 5 upcoming bookings here. Call the hotel for more.';
    end if;
    g := link.guest_id;
  else
    -- First stay at this hotel: name and phone from the form, else from another hotel's record.
    select coalesce(nullif(trim(p_name), ''), (select full_name from public.tenants where user_id = auth.uid() order by created_at limit 1)),
           coalesce(nullif(trim(p_phone), ''), (select tn.phone from public.tenants tn where tn.user_id = auth.uid() order by created_at limit 1))
      into who, phone;
    if length(coalesce(who, '')) < 2 or length(coalesce(phone, '')) < 6 then
      raise exception 'Enter your name and a phone number the hotel can call';
    end if;
    insert into public.guests (hotel_id, full_name, phone, email)
    values (h.id, left(who, 120), left(phone, 40), (select email from auth.users where id = auth.uid()))
    returning id into g;
    insert into public.tenants (user_id, hotel_id, guest_id, full_name, phone) values (auth.uid(), h.id, g, left(who, 120), left(phone, 40));
  end if;

  select r.id into free_room
  from public.rooms r
  where r.hotel_id = h.id and r.room_type_id = t.id and r.status <> 'out_of_service'
    and not exists (select 1 from public.bookings x where x.room_id = r.id and x.status in ('reserved', 'checked_in')
                    and daterange(x.check_in, x.check_out, '[)') && daterange(p_check_in, p_check_out, '[)'))
  order by r.number limit 1;
  if free_room is null then raise exception 'No % rooms are free for those dates. Try other dates or another room type.', t.name; end if;

  insert into public.bookings (hotel_id, room_id, guest_id, check_in, check_out, adults, source, rate_usd, notes)
  values (h.id, free_room, g, p_check_in, p_check_out, p_adults, 'online', t.base_rate_usd,
          nullif('Booked from the guest account. ' || left(coalesce(p_note, ''), 400), 'Booked from the guest account. '))
  returning id into b;
  return jsonb_build_object('reference', upper(substr(b::text, 1, 8)), 'hotel_id', h.id, 'hotel_name', h.name,
                            'nights', p_check_out - p_check_in, 'total_usd', (p_check_out - p_check_in) * t.base_rate_usd);
end $$;

-- Cancel one of the guest's own upcoming bookings (reserved, not yet started).
create or replace function public.tenant_cancel_booking(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  if not public.session_ok() then raise exception 'Sign in first'; end if;
  select bk.* into b from public.bookings bk
   join public.tenants t on t.guest_id = bk.guest_id and t.hotel_id = bk.hotel_id and t.user_id = auth.uid()
   where bk.id = p_booking;
  if b.id is null then raise exception 'That booking is not on your account'; end if;
  if b.status <> 'reserved' or b.check_in < current_date then
    raise exception 'Only an upcoming booking can be cancelled here. Please call the hotel.';
  end if;
  update public.bookings set status = 'cancelled', notes = concat_ws(' ', notes, 'Cancelled by the guest from their account.') where id = b.id;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.guest_room_info(text)                    to anon, authenticated;
grant execute on function public.submit_guest_request(text, text, text, text) to anon, authenticated;
grant execute on function public.guest_stay(text)                         to anon, authenticated;
grant execute on function public.public_hotels()                          to anon, authenticated;
grant execute on function public.request_booking(text, uuid, date, date, text, text, text, int, text) to anon, authenticated;
grant execute on function public.tenant_book(text, uuid, date, date, int, text, text, text) to authenticated;
grant execute on function public.tenant_cancel_booking(uuid)              to authenticated;
