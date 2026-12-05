-- Dietary restrictions on the applicant's profile.
--
-- Profile & settings now asks every applicant (hacker, mentor, volunteer, judge) for their dietary
-- restrictions and food allergies, so catering can be planned. No application form asks for them,
-- and public.hacker.dietary_restrictions (legacy, text) was never filled: applicants cannot change
-- their hacker row once it exists, and mentors, volunteers and judges have no hacker row. So the
-- answer lives on public.user with the other profile details.
--
-- The value is the list of options ticked in client/lib/application/forms/shared.ts
-- (dietaryRestrictions), e.g. {Vegetarian,"Nut allergy","Other: no shellfish"}, or {None}.
-- NULL means the applicant has not answered yet.
--
-- Additive and idempotent. Apply this BEFORE deploying the profile change: saving the profile
-- writes this column, so without it every profile save fails.

alter table public."user"
  add column if not exists dietary_restrictions text[];

comment on column public."user".dietary_restrictions is
  'Dietary restrictions and food allergies from Profile & settings, for catering. {None} = none; NULL = not answered.';
