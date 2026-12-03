import {
  DIETARY_NONE,
  dietaryRestrictions,
  firstName,
  lastName,
  phoneNumber,
  pronouns,
  shirtSize,
} from '@/lib/application/forms/shared'
import { OTHER_PREFIX } from '@/lib/application/types'
import { isOtherValue, isPhoneNumber, otherText } from '@/lib/application/validate'

// Profile & settings: the details kept on the hacker's own public.user row. They are the same
// columns the application's "About you" questions write to.

export const PROFILE_FIELDS = [firstName, lastName, pronouns, phoneNumber, shirtSize] as const

/** The details the profile cannot be saved without. */
export const REQUIRED_PROFILE_FIELDS: readonly string[] = [firstName.id, lastName.id, phoneNumber.id, shirtSize.id]

export type ProfileField = (typeof PROFILE_FIELDS)[number]['id']
export type ProfileValues = Record<ProfileField, string>

export type ProfileState = {
  values: ProfileValues
  /** Dietary restrictions as stored: option values, with any "Other: …" entry last. */
  dietary: string[]
  errors?: Partial<Record<ProfileField | 'dietary_restrictions', string>>
  /** A problem that isn't about one field. */
  error?: string
  saved?: boolean
}

export const PROFILE_MAX_LENGTH = 100
const SHIRT_SIZES = new Set(shirtSize.options.map((option) => option.value))

/**
 * Whether `value` can be stored for `field`: short enough, a real size for the t-shirt and a real
 * number for the phone. Empty is storable; whether a field may be left empty is the form's call.
 */
export function validProfileValue(field: ProfileField, value: string): boolean {
  if (value.length > PROFILE_MAX_LENGTH) return false
  if (value === '') return true
  if (field === 'shirt_size') return SHIRT_SIZES.has(value)
  if (field === 'phone_number') return isPhoneNumber(value)
  return true
}

/**
 * The profile columns found in a set of application answers, ready for public.user. Only
 * questions the applicant has touched are included (so an untouched step never blanks the
 * profile); a cleared answer is stored as null, and an answer the profile wouldn't accept is left out.
 */
export function profileColumns(answers: Record<string, unknown>): Partial<Record<ProfileField, string | null>> {
  const row: Partial<Record<ProfileField, string | null>> = {}
  for (const { id } of PROFILE_FIELDS) {
    const value = answers[id]
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (validProfileValue(id, trimmed)) row[id] = trimmed || null
  }
  return row
}

const DIETARY_OPTIONS = dietaryRestrictions.options.map((option) => option.value)
const DIETARY_OTHER_MAX_LENGTH = 200

/**
 * Dietary restrictions as they are stored, from untrusted input: known options in list order, then
 * at most one "Other: …" entry. "None" stands alone, so it is dropped when anything else is picked.
 * Returns an error message instead when the answer can't be stored.
 */
export function parseDietary(input: unknown): { value: string[] } | { error: string } {
  const entries = Array.isArray(input) ? input.filter((entry): entry is string => typeof entry === 'string') : []
  const options = DIETARY_OPTIONS.filter((option) => entries.includes(option))
  const others = entries.filter((entry) => !DIETARY_OPTIONS.includes(entry) && isOtherValue(entry))
  const other = others.map(otherText).find((text) => text !== '')
  if (others.length > 0 && other === undefined) return { error: 'Tell us what “Other” is, or untick it.' }
  if (other !== undefined && other.length > DIETARY_OTHER_MAX_LENGTH) return { error: 'That’s too long.' }

  const value = [...options, ...(other === undefined ? [] : [OTHER_PREFIX + other])]
  if (value.length === 0) return { error: 'Choose what applies to you, or None.' }
  return { value: value.length > 1 ? value.filter((entry) => entry !== DIETARY_NONE) : value }
}
