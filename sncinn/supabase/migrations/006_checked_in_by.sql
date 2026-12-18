-- 006: who checked a guest in, and who checked them out.
--
-- A hotel can have several managers. The owner sees, for every stay, which
-- manager handed over the room and which one closed the bill. The database
-- fills both from the signed-in account at the moment the status changes, so
-- nobody can type in, change or clear someone else's name.

alter table public.bookings
  add column if not exists checked_in_by  uuid,
  add column if not exists checked_out_by uuid;

create or replace function public.booking_status_flow()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Only this function writes who did it.
  new.checked_in_by  := old.checked_in_by;
  new.checked_out_by := old.checked_out_by;

  if new.status is distinct from old.status then
    if new.status = 'checked_in' then
      if old.status <> 'reserved' then
        raise exception 'Only a reserved booking can be checked in (this one is %)', old.status;
      end if;
      new.checked_in_at := now();
      new.checked_in_by := auth.uid();
      update public.rooms set status = 'occupied' where id = new.room_id;
    elsif new.status = 'checked_out' then
      if old.status <> 'checked_in' then
        raise exception 'Only a checked-in booking can be checked out (this one is %)', old.status;
      end if;
      new.checked_out_at := now();
      new.checked_out_by := auth.uid();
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

-- A new booking starts with nobody recorded (it is checked in later).
create or replace function public.booking_insert_who()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.checked_in_by  := case when new.status in ('checked_in', 'checked_out') then auth.uid() end;
  new.checked_out_by := case when new.status = 'checked_out' then auth.uid() end;
  return new;
end $$;
drop trigger if exists bookings_insert_who on public.bookings;
create trigger bookings_insert_who before insert on public.bookings
  for each row execute function public.booking_insert_who();

-- Trigger functions are not callable from the API.
revoke execute on function public.booking_insert_who() from public, anon;
revoke execute on function public.booking_status_flow() from public, anon;
