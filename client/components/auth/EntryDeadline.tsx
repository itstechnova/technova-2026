'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { ROLES, isRoleType } from '@/lib/application/applicationTypes'
import { applicationRoleFromPath } from '@/lib/application/focus'
import { DeadlineCountdown } from './DeadlineCountdown'
import { SIGNUP_STORAGE_KEY, safeNextPath } from './safeNext'

// What the signup form left behind in this tab, for /verify-email (which has no `next` of its own).
const subscribe = () => () => {}
const readStored = () => {
  try {
    return sessionStorage.getItem(SIGNUP_STORAGE_KEY)
  } catch {
    return null
  }
}

function storedNext(raw: string | null): string | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    return typeof value === 'object' && value !== null ? safeNextPath((value as { next?: unknown }).next) : null
  } catch {
    return null
  }
}

/**
 * The deadline card on the login, signup and verify-email screens, for what the visitor is there
 * for: someone sent from a mentor, volunteer or judge door (`?next=/applicant/mentor`, or
 * `?role=mentor`) sees that role's deadline, everyone else the hackers'.
 */
export function EntryDeadline({ className }: { className?: string }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const stored = useSyncExternalStore(subscribe, readStored, () => null)

  const roleParam = searchParams.get('role')
  const next =
    safeNextPath(searchParams.get('next')) ?? (pathname === '/verify-email' ? storedNext(stored) : null)
  const application = isRoleType(roleParam) ? roleParam : applicationRoleFromPath(next)

  if (application && application !== 'hacker') {
    return <DeadlineCountdown className={className} kind="roles" subject={`${ROLES[application].name} applications`} />
  }
  return <DeadlineCountdown className={className} />
}
