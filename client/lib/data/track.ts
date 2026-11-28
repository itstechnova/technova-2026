import 'server-only'

import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

// Which portal an applicant account belongs to (Figma "08 · … v2 / 00 · Access flow"): "Two doors,
// one account system". Every applicant has the same auth role (`app_metadata.role = 'applicant'`,
// which decides permissions); the track only decides where they land and which sidebar they see.
//
//   hacker   Apply now → hacker application → hacker dashboard (/applicant/dashboard)
//   support  role sign-up (/signup?role=mentor) → role application → support portal (/applicant/support)
//
// Signup and the first role-form save record the track in user_metadata. Accounts made before that
// existed are worked out from what they have filled in.

export type Track = 'hacker' | 'support'

export const SUPPORT_HOME = '/applicant/support'
export const HACKER_HOME = '/applicant/dashboard'

export function storedTrack(user: Pick<User, 'user_metadata'> | null | undefined): Track | null {
  const track = user?.user_metadata?.track
  return track === 'hacker' || track === 'support' ? track : null
}

async function exists(table: string, column: string, userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data, error } = await supabase.from(table).select(column).eq(column, userId).limit(1)
  if (error) console.error(`getTrack: failed to read ${table}`, error)
  return Boolean(data && data.length > 0)
}

/** Whether the account has started or submitted a hacker application. */
export async function hasHackerActivity(userId: string): Promise<boolean> {
  const [hacker, hackerDraft] = await Promise.all([
    exists('hacker', 'hacker_id', userId),
    exists('hacker_draft', 'user_id', userId),
  ])
  return hacker || hackerDraft
}

export async function getTrack(user: Pick<User, 'id' | 'user_metadata'>): Promise<Track> {
  const stored = storedTrack(user)
  if (stored) return stored
  if (await hasHackerActivity(user.id)) return 'hacker'

  const support = await Promise.all([
    exists('mentor', 'mentor_id', user.id),
    exists('volunteer', 'volunteer_id', user.id),
    exists('judge', 'judge_id', user.id),
    exists('role_draft', 'user_id', user.id),
  ])
  return support.some(Boolean) ? 'support' : 'hacker'
}

export const homeFor = (track: Track) => (track === 'support' ? SUPPORT_HOME : HACKER_HOME)
