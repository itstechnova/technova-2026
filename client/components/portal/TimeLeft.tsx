"use client";

import { useEffect, useState } from "react";
import { useHackerDeadline } from "@/components/application/useHackerDeadline";
import { APPLICATIONS_CLOSE_AT } from "@/lib/application/config";

// A one-line countdown to an application deadline for the applicant portal ("11 days 4 hr left"):
// hackers' by default (the first deadline until it passes, then the extended one), or the one passed in. The Overview page has the full clock
// (components/auth/DeadlineCountdown.tsx).

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "11 days 4 hr", "4 hr 12 min", "12 min", "less than a minute". */
export function timeLeftLabel(ms: number): string {
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const minutes = Math.floor((ms % HOUR) / MINUTE);
  if (days > 0) return `${days} ${days === 1 ? "day" : "days"} ${hours} hr`;
  if (hours > 0) return `${hours} hr ${minutes} min`;
  return minutes > 0 ? `${minutes} min` : "less than a minute";
}

/** Milliseconds until `closeAt` (zero or less once closed); null until the page has loaded. */
export function useTimeLeft(closeAt: Date = APPLICATIONS_CLOSE_AT): number | null {
  const [remaining, setRemaining] = useState<number | null>(null);
  const closeTime = closeAt.getTime();

  useEffect(() => {
    const tick = () => setRemaining(closeTime - Date.now());
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [closeTime]);

  return remaining;
}

/**
 * Time left until applications close, e.g. "11 days 4 hr left". It runs on the visitor's clock, so
 * nothing is rendered on the server or the first paint, and nothing once the deadline has passed.
 */
export function TimeLeft({ prefix, className, closeAt }: { prefix?: string; className?: string; closeAt?: Date }) {
  const hackers = useHackerDeadline();
  const remaining = useTimeLeft(closeAt ?? hackers?.closeAt);
  // Without a deadline of its own it follows hackers', which isn't known until the clock is read.
  if ((!closeAt && !hackers) || remaining === null || remaining <= 0) return null;
  const label = timeLeftLabel(remaining);
  return <p className={className}>{prefix ? `${prefix} ${label}` : `${label} left`}</p>;
}

/**
 * One line saying the hacker deadline moved, from the moment the first one passes until
 * applications close. Nothing before that, on the server or on the first paint.
 */
export function ExtensionNote({ className }: { className?: string }) {
  const hackers = useHackerDeadline();
  const remaining = useTimeLeft(hackers?.closeAt);
  if (!hackers?.extended || remaining === null || remaining <= 0) return null;
  return (
    <p className={className}>
      Deadline extended from {hackers.previousDayLabel} to {hackers.weekdayLabel}, {hackers.dayLabel} at{" "}
      {hackers.timeLabel}.
    </p>
  );
}
