"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoleType } from "@/lib/application/applicationTypes";
import { saveRoleDraft } from "@/lib/application/roleActions";
import type { AnswerValue, Answers } from "@/lib/application/types";
import { encodeAnswers } from "@/lib/application/wire";

// Autosave for the mentor / volunteer / judge forms (Figma "08 · … v2", note 3: "Answers save as
// they type"). Answers go to the account through `saveRoleDraft`:
//   - a short pause after the last change;
//   - at once when the tab is hidden, the page is left, or the form unmounts (moving to another
//     page of the portal);
//   - one request at a time: changes made while a save is running go out in one follow-up save;
//   - a failed save is retried, a little later each time.

/** How long after the last change a save goes out. */
const SAVE_DELAY_MS = 2000;
/** Waits before each retry of a failed save; the last one repeats. */
const RETRY_DELAYS_MS = [2000, 5000, 15000, 30000];

export type AutosaveStatus = "idle" | "saving" | "saved" | "retrying";

export function useRoleDraftAutosave(role: RoleType, initialAnswers: Answers, enabled: boolean) {
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  /** Changes that haven't reached the account yet. */
  const [unsaved, setUnsaved] = useState(false);

  // Read from timers, event listeners and cleanup, so kept in refs.
  const latest = useRef(initialAnswers);
  /** Counts changes; a save covers every change up to the count it was sent at. */
  const version = useRef(0);
  const savedVersion = useRef(0);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const failures = useRef(0);
  const stopped = useRef(!enabled);
  const mounted = useRef(true);

  // `flush`, for its own retry timer (a callback can't refer to itself).
  const retry = useRef<() => void>(() => {});

  /** Saves whatever is pending. Resolves to whether everything has reached the account. */
  const flush = useCallback(async (): Promise<boolean> => {
    for (;;) {
      window.clearTimeout(timer.current);
      if (stopped.current) return false;
      if (version.current === savedVersion.current) break;
      // One request at a time: wait for the running save, then send what it didn't cover.
      if (inFlight.current) {
        await inFlight.current;
        continue;
      }

      const sent = version.current;
      setStatus("saving");
      const request = saveRoleDraft(role, encodeAnswers(latest.current)).then(
        (result) => result.ok,
        () => false,
      );
      inFlight.current = request;
      const ok = await request;
      inFlight.current = null;
      if (stopped.current) return false;

      if (!ok) {
        setStatus("retrying");
        // No retries once the form is gone: nothing could show that they failed.
        if (mounted.current) {
          const delay = RETRY_DELAYS_MS[Math.min(failures.current, RETRY_DELAYS_MS.length - 1)];
          failures.current += 1;
          timer.current = window.setTimeout(() => retry.current(), delay);
        }
        return false;
      }

      failures.current = 0;
      savedVersion.current = sent;
    }
    setUnsaved(false);
    setStatus((current) => (current === "idle" ? current : "saved"));
    return true;
  }, [role]);

  useEffect(() => {
    retry.current = () => void flush();
  }, [flush]);

  const setAnswer = useCallback(
    (id: string, value: AnswerValue) => {
      const next = { ...latest.current, [id]: value };
      latest.current = next;
      setAnswers(next);
      if (stopped.current) return;
      version.current += 1;
      setUnsaved(true);
      // While a save is retrying, its own timer sends the newest answers.
      if (failures.current > 0) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush],
  );

  /** Ends autosaving for good, once the application has been submitted. */
  const stop = useCallback(() => {
    stopped.current = true;
    window.clearTimeout(timer.current);
    setUnsaved(false);
  }, []);

  // Don't lose the last few keystrokes when the tab is hidden or closed, or on leaving the form.
  useEffect(() => {
    mounted.current = true;
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const onPageHide = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      mounted.current = false;
      void flush();
    };
  }, [flush]);

  // A save sent as the tab closes can be cut off, so ask first while anything is unsaved.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return { answers, latest, setAnswer, status, unsaved, flush, stop };
}
