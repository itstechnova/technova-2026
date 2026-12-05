'use server'

import { revalidatePath } from 'next/cache'
import { dietaryRestrictions } from '@/lib/application/forms/shared'
import {
  PROFILE_FIELDS,
  REQUIRED_PROFILE_FIELDS,
  parseDietary,
  validProfileValue,
  type ProfileState,
  type ProfileValues,
} from '@/lib/profile/fields'
import { requireRole } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'

const MISSING: Record<string, string> = {
  first_name: 'Enter your first name.',
  last_name: 'Enter your last name.',
  phone_number: 'Enter your phone number.',
  shirt_size: 'Choose your t-shirt size.',
}
const INVALID: Record<string, string> = {
  shirt_size: 'Choose a size from the list.',
  phone_number: 'Enter a valid phone number.',
}

export async function saveProfile(prevState: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireRole(['applicant', 'admin'])
  if (!user) return { values: prevState.values, dietary: prevState.dietary, error: 'Please log in again.' }

  const values = Object.fromEntries(
    PROFILE_FIELDS.map((field) => [field.id, String(formData.get(field.id) ?? '').trim()])
  ) as ProfileValues

  const errors: ProfileState['errors'] = {}
  for (const id of REQUIRED_PROFILE_FIELDS) {
    if (!values[id]) errors[id] = MISSING[id] ?? 'This is required.'
  }
  for (const { id } of PROFILE_FIELDS) {
    if (errors[id] || validProfileValue(id, values[id])) continue
    errors[id] = INVALID[id] ?? 'That’s too long.'
  }

  // The dietary answer arrives as one JSON list (the form keeps it in state, see ProfileForm).
  let submitted: unknown = []
  try {
    submitted = JSON.parse(String(formData.get(dietaryRestrictions.id) ?? '[]'))
  } catch {
    // Not a list: treated as unanswered below.
  }
  const parsed = parseDietary(submitted)
  // What they sent goes back with an error, so their ticks aren't lost.
  const dietary =
    'value' in parsed
      ? parsed.value
      : Array.isArray(submitted)
        ? submitted.filter((entry): entry is string => typeof entry === 'string').slice(0, 20)
        : []
  if ('error' in parsed) errors[dietaryRestrictions.id] = parsed.error

  if (Object.keys(errors).length > 0) return { values, dietary, errors }

  const supabase = await createClient()
  // Empty optional answers are stored as null, like the application does.
  const row = {
    ...Object.fromEntries(PROFILE_FIELDS.map((field) => [field.id, values[field.id] || null])),
    [dietaryRestrictions.id]: dietary,
  }
  const { data, error } = await supabase.from('user').update(row).eq('user_id', user.id).select('user_id')

  if (error || !data || data.length === 0) {
    console.error('saveProfile: failed to update user row', error ?? `no public.user row updated for ${user.id}`)
    return { values, dietary, error: 'We couldn’t save your changes. Please try again.' }
  }

  // An unfinished application asks for the same details: carry the change into the saved draft.
  // Its save time is left alone, so it doesn't outrank newer answers still in the browser.
  const { data: draft, error: draftError } = await supabase
    .from('hacker_draft')
    .select('answers')
    .eq('user_id', user.id)
    .eq('role', 'hacker')
    .maybeSingle()
  if (draft) {
    const answers = typeof draft.answers === 'object' && draft.answers !== null ? draft.answers : {}
    const { error: patchError } = await supabase
      .from('hacker_draft')
      .update({ answers: { ...answers, ...values } })
      .eq('user_id', user.id)
      .eq('role', 'hacker')
    if (patchError) console.error('saveProfile: failed to update the saved draft', patchError)
  } else if (draftError) {
    console.error('saveProfile: failed to load the saved draft', draftError)
  }

  revalidatePath('/applicant', 'layout')
  return { values, dietary, saved: true }
}
