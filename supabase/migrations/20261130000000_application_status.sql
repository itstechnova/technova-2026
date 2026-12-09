-- Review status for every application: hacker, mentor, volunteer and judge.
--
-- Organizers set it on the admin dashboard (Accept / Reject / Waitlist). Before this there was
-- nowhere to save a decision: the tables only had `score`, and public.user.accepted is one
-- boolean per person (no waitlist, no way to tell which role someone was accepted for). That
-- column is left as it is and unused by the dashboard.
--
-- What this does, on each of public.hacker, public.mentor, public.volunteer, public.judge:
--   1. Adds `status text not null default 'pending'`, limited to
--      pending | accepted | rejected | waitlisted. Every existing row becomes 'pending'.
--      No existing value is changed or deleted.
--   2. Recreates the applicant INSERT policy with the same conditions as before (own row, score
--      null) plus `status = 'pending'`, so an applicant cannot submit their own application as
--      already accepted. The app never sends `status` on submit, so the default fills it in and
--      submissions keep working.
-- Changing `status` afterwards is covered by the existing admin-only UPDATE policies
-- (20261121210642_tighten_application_rls, 20261122000100_tighten_volunteer_mentor_judge_rls).
--
-- Safe to run more than once. Runs as one transaction: if any statement fails, nothing changes.
-- lock_timeout: if a table is busy, fail fast instead of holding up submissions while waiting.
--
-- ---------------------------------------------------------------------------------------------
-- BEFORE applying: run this read-only query and check that each table has exactly one INSERT
-- policy, named as below, with the condition shown. If a name or condition differs, stop: the
-- `drop policy if exists` lines would miss it and the old policy would stay alongside the new one.
--
--   select tablename, policyname, cmd, roles, with_check
--   from pg_policies
--   where schemaname = 'public'
--     and tablename in ('hacker', 'mentor', 'volunteer', 'judge')
--   order by tablename, cmd, policyname;
--
--   Expected INSERT policies (with_check = own id = auth.uid() and score is null):
--     hacker     "Applicants can insert own application"
--     mentor     "Applicants can insert own mentor application"
--     volunteer  "Applicants can insert own volunteer application"
--     judge      "Applicants can insert own judge application"
--
-- AFTER applying: run the same query (with_check should now also include status = 'pending'),
-- then submit one application from a test account and confirm its row has status 'pending'.
--
-- To undo (loses any decisions saved since): recreate the four policies from the migrations
-- above, then `alter table public.<table> drop column status;` on each table.
-- ---------------------------------------------------------------------------------------------

begin;

set local lock_timeout = '5s';

-- 1. The status column -----------------------------------------------------------------------

alter table public.hacker    add column if not exists status text not null default 'pending';
alter table public.mentor    add column if not exists status text not null default 'pending';
alter table public.volunteer add column if not exists status text not null default 'pending';
alter table public.judge     add column if not exists status text not null default 'pending';

alter table public.hacker    drop constraint if exists hacker_status_valid;
alter table public.mentor    drop constraint if exists mentor_status_valid;
alter table public.volunteer drop constraint if exists volunteer_status_valid;
alter table public.judge     drop constraint if exists judge_status_valid;

alter table public.hacker
  add constraint hacker_status_valid
  check (status in ('pending', 'accepted', 'rejected', 'waitlisted'));
alter table public.mentor
  add constraint mentor_status_valid
  check (status in ('pending', 'accepted', 'rejected', 'waitlisted'));
alter table public.volunteer
  add constraint volunteer_status_valid
  check (status in ('pending', 'accepted', 'rejected', 'waitlisted'));
alter table public.judge
  add constraint judge_status_valid
  check (status in ('pending', 'accepted', 'rejected', 'waitlisted'));

-- 2. Applicant INSERT policies: unchanged apart from `and status = 'pending'` -----------------

-- From 20261121210631_hacker_application_columns.
drop policy if exists "Applicants can insert own application" on public.hacker;
create policy "Applicants can insert own application"
  on public.hacker
  for insert
  to authenticated
  with check (
    hacker_id = (select auth.uid())
    and score is null
    and status = 'pending'
  );

-- From 20261122000200_mentor_application.
drop policy if exists "Applicants can insert own mentor application" on public.mentor;
create policy "Applicants can insert own mentor application"
  on public.mentor
  for insert
  to authenticated
  with check (
    mentor_id = (select auth.uid())
    and score is null
    and status = 'pending'
  );

-- From 20261122000000_volunteer_application.
drop policy if exists "Applicants can insert own volunteer application" on public.volunteer;
create policy "Applicants can insert own volunteer application"
  on public.volunteer
  for insert
  to authenticated
  with check (
    volunteer_id = (select auth.uid())
    and score is null
    and status = 'pending'
  );

-- From 20261122000300_judge_application.
drop policy if exists "Applicants can insert own judge application" on public.judge;
create policy "Applicants can insert own judge application"
  on public.judge
  for insert
  to authenticated
  with check (
    judge_id = (select auth.uid())
    and score is null
    and status = 'pending'
  );

commit;
