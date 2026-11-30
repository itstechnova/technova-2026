-- Role applications v2: mentor, volunteer and judge applications in the one applicant portal
-- (Figma "08 · Mentor, volunteer & judge portal · v2").
--
-- 1. public.user   contact_email (shared by every role form) and role_preferences (the order of
--                  preference across submitted applications, set by dragging in the portal).
-- 2. Role tables   drops columns production no longer has or the forms no longer use; adds
--                  mentor.code_of_conduct; makes mentor/judge.links a list (up to three links).
--                  Applications stay insert-only for applicants (policies from 20261122*).
-- 3. hacker_draft  holds every unfinished application: a `role` column (existing rows become
--                  'hacker') and a primary key of (user_id, role).
--
-- Idempotent: safe to run again. Apart from the column drops in 2, it only adds.
--
-- ⚠ Ship together with the code that sends `role` with drafts. The code live before this
--   migration saves drafts by user_id alone, which is no longer unique.

-- ---------------------------------------------------------------------------------------------
-- 1. public.user. Column name == question id (client/lib/application/forms/roleShared.ts).
-- ---------------------------------------------------------------------------------------------
alter table public."user"
  add column if not exists contact_email text,
  add column if not exists role_preferences text[];   -- e.g. {hacker,judge}: first choice first

alter table public."user" drop constraint if exists user_role_preferences_valid;
alter table public."user"
  add constraint user_role_preferences_valid
  check (role_preferences is null or role_preferences <@ array['hacker', 'mentor', 'volunteer', 'judge']::text[]);

-- ---------------------------------------------------------------------------------------------
-- 2. Role tables (public.mentor, public.volunteer, public.judge, from 20261122*)
-- ---------------------------------------------------------------------------------------------
-- Dropped: legacy questions production already dropped by hand (a database built from these files
-- would otherwise keep mentor.organization NOT NULL and reject every mentor submission), and
-- columns the forms don't use: email and resume are on public.user, and only the volunteer
-- application asks for age.
alter table public.mentor
  drop column if exists organization,
  drop column if exists question_1,
  drop column if exists contact_email,
  drop column if exists resume_path,
  drop column if exists age;

alter table public.volunteer
  drop column if exists question_1,
  drop column if exists role_preference,
  drop column if exists contact_email,
  drop column if exists resume_path;

alter table public.judge
  drop column if exists contact_email,
  drop column if exists resume_path,
  drop column if exists age;

alter table public.mentor
  add column if not exists code_of_conduct boolean;

-- Links become a list, one entry per link; a link stored as text becomes a one-item list. Only a
-- column that is still text is converted, so a re-run leaves it alone.
do $$
declare
  t text;
begin
  foreach t in array array['mentor', 'judge'] loop
    if (select data_type from information_schema.columns
        where table_schema = 'public' and table_name = t and column_name = 'links') = 'text' then
      execute format(
        'alter table public.%I alter column links type text[] using case when links is null or btrim(links) = %L then null else array[btrim(links)] end',
        t, '');
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3. public.hacker_draft: one draft per user and application
-- ---------------------------------------------------------------------------------------------
-- Every existing row is a hacker draft. The default makes a row saved without a role (by the code
-- live before this migration) a hacker draft too.
alter table public.hacker_draft
  add column if not exists role text;
update public.hacker_draft set role = 'hacker' where role is null;
alter table public.hacker_draft
  alter column role set default 'hacker',
  alter column role set not null;

alter table public.hacker_draft drop constraint if exists hacker_draft_role;
alter table public.hacker_draft
  add constraint hacker_draft_role
  check (role in ('hacker', 'volunteer', 'mentor', 'judge'));

-- The primary key moves from (user_id) to (user_id, role).
alter table public.hacker_draft drop constraint if exists hacker_draft_pkey;
alter table public.hacker_draft add constraint hacker_draft_pkey primary key (user_id, role);

-- The own-row RLS policies from 20261123073923_hacker_application_draft already cover every role.
