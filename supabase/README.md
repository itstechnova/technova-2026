# Supabase migrations

- `migrations/20261121210631_hacker_application_columns.sql`: adds the hacker application answer
  columns and `submitted_at` to `public.hacker`, plus an INSERT policy (own row only, `score` null).
  Additive and idempotent. Required by the application form.
- `migrations/20261121210642_tighten_application_rls.sql`: optional hardening. Replaces the open
  SELECT/UPDATE policies on `public.user` and `public.hacker` with own-row-or-admin rules and a
  trigger guarding `role`, `accepted`, etc. Read its header for what could break before applying.

- `migrations/20261123000100_hacker_application_draft.sql`: adds `public.hacker_draft`, one jsonb row
  per user holding their unfinished application (own-row RLS only). The form saves to it when the
  applicant switches sections or saves and exits, and deletes it on submit. Additive and idempotent.
- `migrations/20261123000000_transportation_acknowledgement.sql`: adds `transportation_ack` to
  `public.hacker` for the "Getting to Waterloo" acknowledgement that replaced the transportation
  question. Additive and idempotent; the old `transportation` column is kept. Required by the
  application form.

- `migrations/20261122000000_volunteer_application.sql` … `20261122000400_application_age.sql`: the
  volunteer, mentor and judge answer columns, own-row insert/read policies, admin-only updates, the
  re-keyed `judge` table and the private `resumes` bucket (own folder only, admins read all). Already
  applied to production (from PR #30); keep these files byte for byte.
- `migrations/20261128000000_role_applications_v2.sql`: the v2 role applications. Drops four legacy
  columns production no longer has; adds the shared profile columns to `public.user` (contact email,
  resume, links, where they heard about it, in person, unavailable times, `role_preferences`);
  lets applicants update their own submitted role application until Dec 11, 11:59 PM ET, with a
  trigger keeping `score`, the id and `submitted_at` admin-only; adds `public.role_draft`.

The hacker migrations were renamed to the versions production recorded (`20261121210631`,
`20261121210642`); their contents are unchanged. Without that, `supabase db push` tries to run them
again.

Apply in filename order with `supabase db push` (linked project) or by pasting each file into the
dashboard SQL editor. Both can be re-run safely.
