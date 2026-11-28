-- Mentor, volunteer and judge applications, v2 (Figma "08 · Mentor, volunteer & judge portal · v2").
--
-- Additive and idempotent, apart from dropping four legacy columns that production no longer has.
--
-- 1. Legacy columns. Production dropped volunteer.question_1/role_preference and
--    mentor.organization/question_1 by hand. Without this, a database built from these files keeps
--    mentor.organization NOT NULL and every mentor submission fails (23502). A no-op on production.
-- 2. Shared profile (note 12). Answers every role form asks (contact email, resume, links, "where did
--    you hear", and for mentors/volunteers the in-person answer and availability grid) are stored
--    once on public.user, next to name, pronouns, phone, gender and t-shirt size. Changing one in
--    any form updates it on every application, so organizers never see two phone numbers for one
--    person. The same-named columns on the role tables (from 20261122*) are left in place, unused.
--    Also role_preferences: the applicant's order of preference across the roles they applied to,
--    set by dragging in the portal ("Applicants rank their roles in the portal"). It lives on the
--    account, not the role rows, because a draft can be ranked before it is submitted.
-- 3. Role tables: mentor gets the Code of Conduct agreement, all three get updated_at. Applicants may now update their own submitted
--    application until role applications close; a trigger keeps score, the id and submitted_at
--    admin-only (RLS can't restrict columns).
-- 4. public.role_draft: unfinished role applications, one jsonb row per user and role, like
--    public.hacker_draft. Deleted when that application is submitted.

-- ---------------------------------------------------------------------------------------------
-- 1. Legacy columns
-- ---------------------------------------------------------------------------------------------
alter table public.volunteer
  drop column if exists question_1,
  drop column if exists role_preference;
alter table public.mentor
  drop column if exists organization,
  drop column if exists question_1;

-- ---------------------------------------------------------------------------------------------
-- 2. Shared profile on public.user. Column name == question id in
--    client/lib/application/forms/roleShared.ts.
-- ---------------------------------------------------------------------------------------------
alter table public."user"
  add column if not exists contact_email text,
  add column if not exists resume_path text,              -- object path in the "resumes" bucket
  add column if not exists links text,                    -- LinkedIn, GitHub, portfolio, ...
  add column if not exists opportunity_heard_from text,   -- may be "Other: <text>"
  add column if not exists in_person_waterloo text,       -- mentor/volunteer: "Yes" | "No" | "Maybe"
  add column if not exists unavailable_times text[],      -- mentor/volunteer: e.g. {"Sat 9-11 AM"}; empty = available throughout
  add column if not exists role_preferences text[];       -- e.g. {mentor,judge}: first choice first

alter table public."user" drop constraint if exists user_role_preferences_valid;
alter table public."user"
  add constraint user_role_preferences_valid
  check (role_preferences is null or role_preferences <@ array['mentor', 'volunteer', 'judge']::text[]);

-- ---------------------------------------------------------------------------------------------
-- 3. Role tables
-- ---------------------------------------------------------------------------------------------
alter table public.mentor
  add column if not exists code_of_conduct boolean;

alter table public.mentor    add column if not exists updated_at timestamptz;
alter table public.volunteer add column if not exists updated_at timestamptz;
alter table public.judge     add column if not exists updated_at timestamptz;

-- Applicants may edit their own submitted application until role applications close:
-- 11:59 PM Eastern on Dec 11, 2026 (ROLE_APPLICATIONS_CLOSE_AT in client/lib/application/config.ts).
drop policy if exists "Applicants update own mentor application before the deadline" on public.mentor;
create policy "Applicants update own mentor application before the deadline"
  on public.mentor
  for update
  to authenticated
  using (mentor_id = (select auth.uid()) and now() <= '2026-12-12T04:59:59Z'::timestamptz)
  with check (mentor_id = (select auth.uid()));

drop policy if exists "Applicants update own volunteer application before the deadline" on public.volunteer;
create policy "Applicants update own volunteer application before the deadline"
  on public.volunteer
  for update
  to authenticated
  using (volunteer_id = (select auth.uid()) and now() <= '2026-12-12T04:59:59Z'::timestamptz)
  with check (volunteer_id = (select auth.uid()));

drop policy if exists "Applicants update own judge application before the deadline" on public.judge;
create policy "Applicants update own judge application before the deadline"
  on public.judge
  for update
  to authenticated
  using (judge_id = (select auth.uid()) and now() <= '2026-12-12T04:59:59Z'::timestamptz)
  with check (judge_id = (select auth.uid()));


-- Column guard, like public.user_guard_protected_columns: non-admins may not change the score, the
-- applicant id or when it was first submitted. One function for all three tables; the id column is
-- <table>_id.
create or replace function public.role_application_guard_protected_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  claims jsonb := auth.jwt();
  id_column text := tg_table_name || '_id';
begin
  -- No end-user JWT (SQL editor, migrations, cron) or the service role: let it through.
  if claims is null or (claims ->> 'role') is distinct from 'authenticated' then
    return new;
  end if;

  if (claims -> 'app_metadata' ->> 'role') = 'admin' then
    return new;
  end if;

  if new.score is distinct from old.score
     or new.submitted_at is distinct from old.submitted_at
     or (to_jsonb(new) ->> id_column) is distinct from (to_jsonb(old) ->> id_column)
  then
    raise exception 'Not allowed to change protected columns on public.%', tg_table_name
      using errcode = '42501'; -- insufficient_privilege
  end if;

  return new;
end;
$$;

drop trigger if exists role_application_guard_protected_columns on public.mentor;
create trigger role_application_guard_protected_columns
  before update on public.mentor
  for each row execute function public.role_application_guard_protected_columns();

drop trigger if exists role_application_guard_protected_columns on public.volunteer;
create trigger role_application_guard_protected_columns
  before update on public.volunteer
  for each row execute function public.role_application_guard_protected_columns();

drop trigger if exists role_application_guard_protected_columns on public.judge;
create trigger role_application_guard_protected_columns
  before update on public.judge
  for each row execute function public.role_application_guard_protected_columns();

-- ---------------------------------------------------------------------------------------------
-- 4. Drafts
-- ---------------------------------------------------------------------------------------------
create table if not exists public.role_draft (
  user_id uuid not null references public."user" (user_id) on update cascade on delete cascade,
  role text not null,
  -- Answers keyed by question id (client/lib/application/forms/<role>.ts), the form's own shape.
  answers jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, role),
  constraint role_draft_role check (role in ('mentor', 'volunteer', 'judge')),
  constraint role_draft_answers_is_object check (jsonb_typeof(answers) = 'object'),
  -- A full application is a few kB; this only stops the row being used as free storage.
  constraint role_draft_size check (octet_length(answers::text) <= 100000)
);

alter table public.role_draft enable row level security;

revoke all on public.role_draft from anon;
grant select, insert, update, delete on public.role_draft to authenticated;

-- Applicants can only see and change their own drafts. Unfinished answers are not applications,
-- so admins get no access through the API.
drop policy if exists "Applicants can read own role drafts" on public.role_draft;
drop policy if exists "Applicants can create own role drafts" on public.role_draft;
drop policy if exists "Applicants can update own role drafts" on public.role_draft;
drop policy if exists "Applicants can delete own role drafts" on public.role_draft;

create policy "Applicants can read own role drafts"
  on public.role_draft for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Applicants can create own role drafts"
  on public.role_draft for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Applicants can update own role drafts"
  on public.role_draft for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Applicants can delete own role drafts"
  on public.role_draft for delete to authenticated
  using (user_id = (select auth.uid()));
