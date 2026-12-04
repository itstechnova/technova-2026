"use client";

import { useSyncExternalStore } from "react";
import { APPLICATIONS_ORIGINAL_CLOSE_AT, hackerDeadline, type HackerDeadline } from "@/lib/application/config";

// The hacker deadline on the visitor's clock. It changes once, when the first deadline passes and
// the site rolls over to the extended one, so a single timer set for that moment is enough.

const ROLLOVER = APPLICATIONS_ORIGINAL_CLOSE_AT.getTime();
// Browsers cap a timer's delay at 2^31 - 1 ms.
const MAX_DELAY = 2_147_483_647;

function subscribe(onChange: () => void) {
  const wait = ROLLOVER - Date.now();
  if (wait < 0) return () => {};
  const id = window.setTimeout(onChange, Math.min(wait + 50, MAX_DELAY));
  return () => window.clearTimeout(id);
}

const extendedNow = () => Date.now() > ROLLOVER;

/** The hacker deadline to show right now; null on the server and while hydrating. */
export function useHackerDeadline(): HackerDeadline | null {
  const extended = useSyncExternalStore<boolean | null>(subscribe, extendedNow, () => null);
  if (extended === null) return null;
  // A moment either side of the rollover, which is all this needs to tell the two apart.
  return hackerDeadline(new Date(extended ? ROLLOVER + 1 : ROLLOVER - 1));
}
