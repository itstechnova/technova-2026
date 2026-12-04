"use client";

import Link from "next/link";
import { useHackerDeadline } from "@/components/application/useHackerDeadline";
import { useApplicationsOpen, useBefore } from "@/components/landing/deadline";
import { buttonPrimary, buttonSecondary, heading } from "@/components/portal/ui";
import {
  ROLE_APPLICATIONS_CLOSE_AT,
  ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  ROLE_APPLICATIONS_CLOSE_LONG_LABEL,
} from "@/lib/application/config";
import { GET_INVOLVED_PATH, roleSignupPath, type Role } from "@/lib/roles";

// Everything about getting involved that depends on a deadline. Like the landing page's, it runs on
// the visitor's clock, so the server (and the first paint) renders the "applications open" state.

/** True until mentor, volunteer and judge applications close. */
const useRoleApplicationsOpen = () => useBefore(ROLE_APPLICATIONS_CLOSE_AT);

/** The hero's deadline, in yellow. */
export function RoleDeadline({ className = "" }: { className?: string }) {
  const open = useRoleApplicationsOpen();
  return (
    <p className={`${heading} text-tn-yellow! ${className}`}>
      {open ? `Apply by ${ROLE_APPLICATIONS_CLOSE_LONG_LABEL}` : "Applications are closed"}
    </p>
  );
}

/** A role card's action: its own Apply button, which leads through sign-up to that role's application. */
export function RoleApplyLink({ role }: { role: Role }) {
  const open = useRoleApplicationsOpen();
  if (!open) return <p className="py-[15px] text-lg leading-[1.35] font-semibold text-tn-muted">Applications closed</p>;
  return (
    <Link href={roleSignupPath(role.id)} className={buttonPrimary}>
      Apply as {role.title}
    </Link>
  );
}

/** The other door: hacking instead. The button goes once hacker applications have closed. */
export function HackerDoor() {
  const open = useApplicationsOpen();
  const deadline = useHackerDeadline();
  // The day isn't known until the visitor's clock is read.
  const closes = !deadline
    ? "Hacker applications are open."
    : deadline.extended
      ? `Hacker applications are extended until ${deadline.dayLabel}.`
      : `Hacker applications close ${deadline.dayLabel}.`;
  return (
    <div className="flex flex-col items-start gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
      <p className="text-lg leading-[1.4] text-pretty sm:text-xl">
        Rather hack? {open ? closes : "Hacker applications have closed."}
      </p>
      {open && (
        <Link href="/signup" className={`${buttonSecondary} shrink-0`}>
          Apply as a hacker
        </Link>
      )}
    </div>
  );
}

/** The landing page's callout beside the crew, shown while role applications are open. */
export function GetInvolvedCallout({ className = "" }: { className?: string }) {
  const open = useRoleApplicationsOpen();
  if (!open) return null;
  return (
    <aside
      aria-label="Get involved"
      className={`flex flex-col items-start gap-2.5 rounded-3xl border-[1.5px] border-tn-yellow bg-tn-surface px-[26px] py-[22px] backdrop-blur-[10px] ${className}`}
    >
      <p className="text-[13px] leading-none font-semibold tracking-[0.12em] text-tn-yellow uppercase">Not hacking this year?</p>
      <p className={`${heading} text-[28px] leading-[1.25]`}>Mentor, volunteer or judge.</p>
      <p className="text-[17px] leading-none text-tn-muted">Applications close {ROLE_APPLICATIONS_CLOSE_DATE_LABEL}</p>
      <Link href={GET_INVOLVED_PATH} className={`${buttonSecondary} mt-1`}>
        Get involved <span aria-hidden className="ml-2.5">→</span>
      </Link>
    </aside>
  );
}
