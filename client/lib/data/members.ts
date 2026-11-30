import 'server-only'

import { APPLICATION_ROLES, type ApplicationRole } from '@/lib/application/applicationTypes'
import { requireRole } from '@/lib/auth/dal'
import type { DbRow } from '@/lib/data/hackerApplication'
import { REVIEW_SOURCES } from '@/lib/data/reviewApplications'
import { fetchAllPages, fetchByIds } from '@/lib/supabase/batch'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Accepted members: everyone with at least one application whose status is 'accepted', one entry
// per person with every role they were accepted for. Read-only. Reads with the organizer's own
// session, so RLS decides what comes back (admins can read every row).

export type Member = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  /** As stored ("XS" … "3XL"), or "" when not given (the judge form doesn't ask). */
  shirtSize: string
  /** In APPLICATION_ROLES order. */
  roles: ApplicationRole[]
}

export type MemberList = {
  members: Member[]
  /** Whether the `status` column exists. Until it does, nobody can be accepted. */
  decisionsEnabled: boolean
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** Ids of this role's accepted applications, or null when the status column doesn't exist yet. */
async function acceptedIds(role: ApplicationRole): Promise<string[] | null> {
  const { table, idColumn } = REVIEW_SOURCES[role]
  const supabase = await createClient()

  // Only the id column, and only accepted rows.
  const { data, error } = await fetchAllPages((from, to) =>
    supabase
      .from(table)
      .select(idColumn)
      .eq('status', 'accepted')
      .order(idColumn)
      .range(from, to)
      .overrideTypes<DbRow[], { merge: false }>()
  )

  if (error) {
    if (error.code === '42703') return null
    logSupabaseError(`getMembers(${role}): failed to load accepted applications`, error)
    throw new Error('Could not load members.')
  }
  return (data ?? []).map((row) => String(row[idColumn]))
}

export async function getMembers(): Promise<MemberList> {
  await requireRole(['admin'])

  const accepted = await Promise.all(APPLICATION_ROLES.map(async (role) => ({ role, ids: await acceptedIds(role) })))
  if (accepted.some(({ ids }) => ids === null)) return { members: [], decisionsEnabled: false }

  const rolesById = new Map<string, ApplicationRole[]>()
  for (const { role, ids } of accepted) {
    for (const id of ids ?? []) rolesById.set(id, [...(rolesById.get(id) ?? []), role])
  }
  if (rolesById.size === 0) return { members: [], decisionsEnabled: true }

  const supabase = await createClient()
  const { data: users, error } = await fetchByIds([...rolesById.keys()], (batch) =>
    supabase
      .from('user')
      .select('user_id, first_name, last_name, email, phone_number, shirt_size')
      .in('user_id', batch)
      .overrideTypes<DbRow[], { merge: false }>()
  )

  if (error) {
    logSupabaseError('getMembers: failed to load profiles', error)
    throw new Error('Could not load members.')
  }

  const usersById = new Map((users ?? []).map((row) => [String(row.user_id), row]))

  const members = [...rolesById].map(([id, roles]): Member => {
    const user = usersById.get(id)
    return {
      id,
      firstName: text(user?.first_name),
      lastName: text(user?.last_name),
      email: text(user?.email),
      phone: text(user?.phone_number),
      shirtSize: text(user?.shirt_size),
      roles,
    }
  })

  members.sort((a, b) =>
    `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'en', { sensitivity: 'base' })
  )
  return { members, decisionsEnabled: true }
}
