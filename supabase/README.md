# Supabase migrations

Every file here is named with the version production recorded when it was applied (check with
`supabase migration list --remote`). Several were applied from the dashboard or a branch first and
got a timestamp then, so their names were changed to match afterwards; their SQL is unchanged.
**Never rename or edit a migration production has already recorded**: `supabase db push` would try
to run it again, or refuse because production has a version the repo doesn't.

- `20261121210631_hacker_application_columns.sql`: adds the hacker application answer columns and
  `submitted_at` to `public.hacker`, plus an INSERT policy (own row only, `score` null). Additive and
  idempotent. Required by the application form.
- `20261121210642_tighten_application_rls.sql`: optional hardening. Replaces the open SELECT/UPDATE
  policies on `public.user` and `public.hacker` with own-row-or-admin rules and a trigger guarding
  `role`, `accepted`, etc. Read its header for what could break before applying.
- `20261122000000_volunteer_application.sql` … `20261122000400_application_age.sql`: the volunteer,
  mentor and judge answer columns, own-row insert/read policies, admin-only updates, the re-keyed
  `judge` table and the private `resumes` bucket (own folder only, admins read all).
- `20261123070514_transportation_acknowledgement.sql`: adds `transportation_ack` to `public.hacker`
  for the "Getting to Waterloo" acknowledgement that replaced the transportation question. Additive
  and idempotent; the old `transportation` column is kept. Required by the application form.
- `20261123073923_hacker_application_draft.sql`: adds `public.hacker_draft`, one jsonb row per user
  holding their unfinished application (own-row RLS only). The form saves to it when the applicant
  switches sections or saves and exits, and deletes it on submit. Additive and idempotent.
- `20261123211706_country_of_residence.sql`: adds `country_of_residence` to `public.hacker`, one of
  the registration fields MLH requires. Additive and idempotent. Required by the application form.
- `20261124184948_user_resume_path.sql`: adds `resume_path` to `public.user` (the applicant's resume
  in the `resumes` bucket), checked to be in their own `<user id>/resume_path/` folder.
- `20261128000000_role_applications_v2.sql`: the mentor, volunteer and judge applications in the
  one applicant portal. Adds `contact_email` and `role_preferences` (order of preference across
  submitted applications) to `public.user`; on the role tables, drops columns production no
  longer has or the forms don't use, adds `mentor.code_of_conduct` and makes `mentor/judge.links`
  lists; gives `public.hacker_draft` a `role` column (existing rows become `hacker`) and a primary
  key of (user_id, role). **Not yet applied to production. Apply it together with the code that
  sends `role`**: the code live before it saves drafts by user_id alone.
- `migrations/20261130000000_application_status.sql`: adds `status` (`pending` | `accepted` |
  `rejected` | `waitlisted`, default `pending`) to `public.hacker`, `mentor`, `volunteer` and
  `judge`, for the admin dashboard's Accept / Reject / Waitlist buttons. Existing rows become
  `pending`; nothing else changes. Recreates each applicant INSERT policy with the same conditions
  plus `status = 'pending'`. One transaction. **Run the read-only check query in its header first**
  and confirm the live INSERT policy names match; then submit a test application afterwards.
  Until it is applied the dashboard shows every application as Pending and saving a decision fails.

Apply in filename order with `supabase db push` (linked project) or by pasting each file into the
dashboard SQL editor. Both can be re-run safely.

## Email templates

`email-templates/` holds the HTML saved in the Supabase dashboard (Authentication, Emails) for the
two auth emails Supabase sends itself: Confirm sign up and Reset password. The dashboard is what is
live; these files are the record of it.

They are rendered from `client/lib/resend/emails/confirm-signup.tsx` and `reset-password.tsx` with
Supabase's template variables in place of real values, so they match the emails the app sends
through Resend. After changing either component, render it again and paste the result into the
dashboard.

Both links go to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=...`. That page only
verifies when its button is pressed, so a mail scanner opening the link does not use it up.
`{{ .SiteURL }}` is the project's Site URL, so the links always open on production, including for
accounts created on a preview or on localhost.
