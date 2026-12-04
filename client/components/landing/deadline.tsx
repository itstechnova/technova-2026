"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useHackerDeadline } from "@/components/application/useHackerDeadline";
import { StarMark, action } from "@/components/landing/shared";
import { APPLICATIONS_CLOSE_AT } from "@/lib/application/config";

// Everything on the landing page that depends on the application deadline. It all runs on the
// visitor's clock, so the server (and the first paint) renders the "applications open" state with
// dashes for any ticking digits.

/** The current time, refreshed every `ms`; null on the server and while hydrating. */
function useNow(ms: number): number | null {
  return useSyncExternalStore(
    (onChange) => {
      const id = window.setInterval(onChange, ms);
      return () => window.clearInterval(id);
    },
    () => Math.floor(Date.now() / ms) * ms,
    () => null,
  );
}

/** True until `deadline` passes (and before the visitor's clock is known). */
export function useBefore(deadline: Date): boolean {
  const now = useNow(30_000);
  return now === null || now <= deadline.getTime();
}

/** True until hacker applications really close (the extended deadline). */
export const useApplicationsOpen = () => useBefore(APPLICATIONS_CLOSE_AT);

/**
 * "Apply now": to the sign-up screen (signed-in visitors are sent on to their application from
 * there). After the deadline it becomes "Applicant portal" and goes to the login screen.
 */
export function ApplyLink({ className = "" }: { className?: string }) {
  const open = useApplicationsOpen();
  return (
    <Link href={open ? "/signup" : "/login"} className={`${action} ${className}`}>
      {open ? "Apply now" : "Applicant portal"}
    </Link>
  );
}

/** The closing section's two dates in the open, a star between them; the deadline goes once it has passed. */
export function KeyDatesLine() {
  const open = useApplicationsOpen();
  const deadline = useHackerDeadline();
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-base leading-[1.4] font-semibold text-tn-ink sm:text-lg">
        {/* Which deadline applies isn't known until the visitor's clock is read. */}
        {open && deadline && (
          <>
            <span>
              Apply by {deadline.dateLabel} · {deadline.timeLabel}
            </span>
            <StarMark />
          </>
        )}
        <span>Hack January 22–24, 2027</span>
      </p>
      {open && deadline?.extended && (
        <p className="text-[15px] leading-none text-tn-muted">Extended from {deadline.previousDayLabel}</p>
      )}
    </div>
  );
}

/**
 * The strip across the top of the public pages once the first hacker deadline has passed, for as
 * long as the extension runs. Nothing before then, on the server or on the first paint.
 */
export function ExtensionBanner() {
  const open = useApplicationsOpen();
  const deadline = useHackerDeadline();
  if (!open || !deadline?.extended) return null;
  return (
    <aside aria-label="Announcement" className="relative z-50 border-b border-tn-line bg-[#120838] text-tn-ink">
      <p className="mx-auto flex max-w-[1208px] flex-wrap items-center justify-center gap-x-3.5 gap-y-0.5 px-6 py-1.5 text-center text-base leading-[1.35]">
        <span>
          Hacker applications extended until{" "}
          <strong className="font-bold text-tn-yellow">
            {deadline.weekdayLabel}, {deadline.dayLabel} at {deadline.timeLabel}
          </strong>
          .
        </span>
        <Link
          href="/signup"
          className="flex min-h-11 items-center font-semibold text-tn-cyan underline underline-offset-4 hover:text-tn-ink focus-visible:outline-2 focus-visible:outline-tn-cyan"
        >
          Apply now
        </Link>
      </p>
    </aside>
  );
}
