-- Online applications (/apply) — run this once in the Supabase SQL Editor,
-- after 002_admin_dashboard.sql. Safe to run again.
--
-- Applicants make their own account (Supabase Auth, email + password) on the
-- website. Each application is one row here, and its attached files live in
-- the private "application-files" storage bucket. Row Level Security keeps
-- every applicant to their own applications and files; admins (public.admins)
-- can read them all and move submitted applications through review.
--
-- Also in Supabase → Authentication → URL Configuration, add these redirect
-- URLs so the confirm and reset-password emails land back on the site:
--   https://<your domain>/apply/applications
--   https://<your domain>/apply/account

create table if not exists public.applications (
  id           uuid primary key default gen_random_uuid(),
  ref          text not null unique check (ref ~ '^[1-9][0-9]{9}$'), -- the application ID, e.g. 2090869603
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  program      text not null check (char_length(program) <= 40),
  status       text not null default 'draft' check (status in ('draft', 'submitted')),
  data         jsonb not null default '{}'::jsonb check (pg_column_size(data) < 64000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  submitted_at timestamptz
);

-- Review, set by the SNC team once an application is submitted. The applicant
-- sees the stage and the team's message in their portal.
alter table public.applications
  add column if not exists stage            text,
  add column if not exists team_message     text,
  add column if not exists stage_updated_at timestamptz;

do $$ begin
  -- Re-made each run so new stages (withdrawn) reach databases set up earlier.
  alter table public.applications drop constraint if exists applications_stage_check;
  alter table public.applications add constraint applications_stage_check
    check (stage in ('received', 'in_review', 'shortlisted', 'accepted', 'declined', 'withdrawn'));
  if not exists (select 1 from pg_constraint where conname = 'applications_team_message_check') then
    alter table public.applications add constraint applications_team_message_check
      check (char_length(team_message) <= 2000);
  end if;
end $$;

-- Application IDs are 10 digits (an earlier version used SNC-2026-XXXXX).
alter table public.applications drop constraint if exists applications_ref_check;
alter table public.applications add constraint applications_ref_check check (ref ~ '^[1-9][0-9]{9}$') not valid;

create index if not exists applications_user_idx on public.applications (user_id, updated_at desc);
create index if not exists applications_status_idx on public.applications (status, updated_at desc);

alter table public.applications enable row level security;

-- Has the signed-in person clicked the link in their confirmation email?
-- (auth.users is private, so this small function reads it for them.)
create or replace function public.email_confirmed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null)
$$;
revoke execute on function public.email_confirmed() from public, anon;
grant execute on function public.email_confirmed() to authenticated;

-- The database, not the browser, decides the owner, the dates and who may
-- change what: applicants edit their answers while it is a draft and may
-- submit it once; admins change only the review stage and their message.
create or replace function public.applications_stamp() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.email_confirmed() then
      raise exception 'Please confirm your email address before starting an application'
        using errcode = '42501';
    end if;
    new.user_id := auth.uid();
    new.status := 'draft';
    new.created_at := now();
    new.updated_at := now();
    new.submitted_at := null;
    new.stage := null;
    new.team_message := null;
    new.stage_updated_at := null;
    return new;
  end if;

  -- Never changes after the row is made.
  new.user_id := old.user_id;
  new.ref := old.ref;
  new.program := old.program;
  new.created_at := old.created_at;

  if auth.uid() is not distinct from old.user_id and old.status = 'submitted' then
    -- The applicant, after submitting: answers are locked. The only change
    -- allowed is withdrawing, and only before the team decides.
    new.status := old.status;
    new.data := old.data;
    new.submitted_at := old.submitted_at;
    new.updated_at := old.updated_at;
    new.team_message := old.team_message;
    if new.stage = 'withdrawn' and old.stage in ('received', 'in_review', 'shortlisted') then
      new.stage_updated_at := now();
    else
      new.stage := old.stage;
      new.stage_updated_at := old.stage_updated_at;
    end if;
    return new;
  end if;

  if auth.uid() is not distinct from old.user_id then
    -- The applicant: answers and submitting; review fields stay the team's.
    new.stage := old.stage;
    new.team_message := old.team_message;
    new.stage_updated_at := old.stage_updated_at;
    if old.status = 'draft' and new.status = 'submitted' then
      -- Every submitted application carries the applicant's ID number.
      if char_length(btrim(coalesce(new.data->>'idNumber', ''))) not between 4 and 30 then
        raise exception 'An ID number is required to submit an application'
          using errcode = '23514';
      end if;
      new.submitted_at := now();
      new.stage := 'received';
      new.stage_updated_at := now();
    else
      new.status := old.status;
      new.submitted_at := old.submitted_at;
    end if;
    new.updated_at := now();
  else
    -- An admin: only the review stage and the message to the applicant.
    new.status := old.status;
    new.data := old.data;
    new.submitted_at := old.submitted_at;
    new.updated_at := old.updated_at;
    if old.status <> 'submitted' then
      new.stage := old.stage;
      new.team_message := old.team_message;
    end if;
    if new.stage is distinct from old.stage or new.team_message is distinct from old.team_message then
      new.stage_updated_at := now();
    else
      new.stage_updated_at := old.stage_updated_at;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.applications_stamp() from public, anon;

drop trigger if exists applications_stamp on public.applications;
create trigger applications_stamp
  before insert or update on public.applications
  for each row execute function public.applications_stamp();

-- Policies: your own rows; once submitted, only the team can change anything.
drop policy if exists "Applicants read their applications" on public.applications;
create policy "Applicants read their applications" on public.applications
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Applicants start applications" on public.applications;
create policy "Applicants start applications" on public.applications
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "Applicants edit drafts" on public.applications;
create policy "Applicants edit drafts" on public.applications
  for update to authenticated
  using (user_id = auth.uid() and status = 'draft')
  with check (user_id = auth.uid());

-- Lets the trigger above see an applicant's change to a submitted application;
-- the trigger allows nothing but withdrawing.
drop policy if exists "Applicants withdraw applications" on public.applications;
create policy "Applicants withdraw applications" on public.applications
  for update to authenticated
  using (user_id = auth.uid() and status = 'submitted')
  with check (user_id = auth.uid());

drop policy if exists "Admins review applications" on public.applications;
create policy "Admins review applications" on public.applications
  for update to authenticated
  using (public.is_admin() and status = 'submitted')
  with check (public.is_admin());

drop policy if exists "Applicants delete drafts" on public.applications;
create policy "Applicants delete drafts" on public.applications
  for delete to authenticated using (user_id = auth.uid() and status = 'draft');

revoke all on public.applications from anon;
grant select, insert, update, delete on public.applications to authenticated;

-- Attached files ----------------------------------------------------------------
-- Private bucket; each file sits under <user id>/<application ref>/<file>.
-- 10 MB per file; documents, spreadsheets, slides and images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('application-files', 'application-files', false, 10485760, array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg', 'image/png', 'image/webp'
])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Applicants upload their files" on storage.objects;
create policy "Applicants upload their files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'application-files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Applicants and admins read application files" on storage.objects;
create policy "Applicants and admins read application files" on storage.objects
  for select to authenticated
  using (bucket_id = 'application-files' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists "Applicants remove their files" on storage.objects;
create policy "Applicants remove their files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'application-files' and (storage.foldername(name))[1] = auth.uid()::text);
