-- 005: applicants may delete an application they no longer want to continue.
-- Run in the Supabase SQL editor after 004_applications.sql. Safe to run more than once.
--
-- Before: only drafts could be deleted.
-- Now:    drafts, and submitted applications that are closed: withdrawn by the
--         applicant or not selected by the team. An application still under
--         review is withdrawn first (the portal does both in one step), and an
--         accepted project cannot be deleted by the applicant.
-- The applicant's attached files are removed by the portal through the existing
-- "Applicants remove their files" storage policy.

drop policy if exists "Applicants delete drafts" on public.applications;
drop policy if exists "Applicants delete applications" on public.applications;
create policy "Applicants delete applications" on public.applications
  for delete to authenticated
  using (
    user_id = auth.uid()
    and (status = 'draft' or stage in ('withdrawn', 'declined'))
  );
