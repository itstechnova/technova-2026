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
//
// Every change is also kept in this browser's localStorage (one entry per user and role), a moment
// after it is typed. That copy is only a safety net: if the tab closes or the connection drops
// before a save reaches the account, the next visit on this device starts from it and sends it on.
// Once the account has everything, the copy is marked as such and the account's answers win.

/** How long after the last change a save goes out. */
const SAVE_DELAY_MS = 2000;
/** How long after the last change the browser's copy is written. */
const LOCAL_DELAY_MS = 400;

const localKey = (userId: string, role: RoleType) => `technova:${role}-application:draft:${userId}`;

type LocalDraft = {
  answers: Answers;
  /** Whether the account already has everything in `answers`. */
  synced: boolean;
};

function isAnswerValue(value: unknown): value is AnswerValue {
  return (
    typeof value === "string" ||
    typeof value === "boolean" ||
    (Array.isArray(value) && value.every((item) => typeof item === "string"))
  );
}

/** The browser's copy, or null. Tolerates a missing, corrupt or blocked localStorage. */
function readLocal(key: string): LocalDraft | null {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (typeof data !== "object" || data === null) return null;
    const { answers, synced } = data as Record<string, unknown>;
    if (typeof answers !== "object" || answers === null || Array.isArray(answers)) return null;
    const clean: Answers = {};
    for (const [id, value] of Object.entries(answers)) {
      if (isAnswerValue(value)) clean[id] = value;
    }
    return { answers: clean, synced: synced === true };
  } catch {
    return null;
  }
}

function writeLocal(key: string, draft: LocalDraft) {
  try {
    window.localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Storage is full or blocked: the account's copy is the one that matters.
  }
}

function removeLocal(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing was stored, or storage is blocked.
  }
}
/** Waits before each retry of a failed save; the last one repeats. */
const RETRY_DELAYS_MS = [2000, 5000, 15000, 30000];

export type AutosaveStatus = "idle" | "saving" | "saved" | "retrying";

export function useRoleDraftAutosave(role: RoleType, userId: string, initialAnswers: Answers, enabled: boolean) {
  const key = localKey(userId, role);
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
  const localTimer = useRef<number | undefined>(undefined);
  /** Changes not yet written to the browser's copy. */
  const localDirty = useRef(false);
  const failures = useRef(0);
  const stopped = useRef(!enabled);
  const mounted = useRef(true);

  // `flush`, for its own retry timer (a callback can't refer to itself).
  const retry = useRef<() => void>(() => {});

  /** Writes pending changes to the browser's copy now. */
  const saveLocal = useCallback(() => {
    window.clearTimeout(localTimer.current);
    if (!localDirty.current || stopped.current) return;
    localDirty.current = false;
    writeLocal(key, { answers: latest.current, synced: version.current === savedVersion.current });
  }, [key]);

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
      // The account has caught up with the browser's copy (unless more was typed meanwhile).
      if (version.current === sent) writeLocal(key, { answers: latest.current, synced: true });
    }
    setUnsaved(false);
    setStatus((current) => (current === "idle" ? current : "saved"));
    return true;
  }, [role, key]);

  useEffect(() => {
    retry.current = () => void flush();
  }, [flush]);

  // Answers typed on this device that never reached the account (the tab closed, or the connection
  // dropped, before a save got through): start from them and send them on.
  useEffect(() => {
    const restore = () => {
      if (stopped.current) return;
      const local = readLocal(key);
      if (!local || local.synced) return;
      const next = { ...latest.current, ...local.answers };
      latest.current = next;
      setAnswers(next);
      version.current += 1;
      setUnsaved(true);
      void flush();
    };
    restore();
  }, [key, flush]);

  const setAnswer = useCallback(
    (id: string, value: AnswerValue) => {
      const next = { ...latest.current, [id]: value };
      latest.current = next;
      setAnswers(next);
      if (stopped.current) return;
      version.current += 1;
      setUnsaved(true);
      localDirty.current = true;
      window.clearTimeout(localTimer.current);
      localTimer.current = window.setTimeout(saveLocal, LOCAL_DELAY_MS);
      // While a save is retrying, its own timer sends the newest answers.
      if (failures.current > 0) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush, saveLocal],
  );

  /** Ends autosaving for good, once the application has been submitted. */
  const stop = useCallback(() => {
    stopped.current = true;
    window.clearTimeout(timer.current);
    window.clearTimeout(localTimer.current);
    removeLocal(key);
    setUnsaved(false);
  }, [key]);

  // Don't lose the last few keystrokes when the tab is hidden or closed, or on leaving the form.
  useEffect(() => {
    mounted.current = true;
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      saveLocal();
      void flush();
    };
    const onPageHide = () => {
      saveLocal();
      void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      mounted.current = false;
      saveLocal();
      void flush();
    };
  }, [flush, saveLocal]);

  // A save sent as the tab closes can be cut off, so ask first while anything is unsaved.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return { answers, latest, setAnswer, status, unsaved, flush, stop };
}
