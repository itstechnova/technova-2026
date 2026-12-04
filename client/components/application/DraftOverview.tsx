"use client";

import type { ReactNode } from "react";
import {
  newerDraft,
  savedLabel,
  useNow,
  useStoredDraft,
  type Draft,
} from "@/components/application/useApplicationDraft";
import { useHackerDeadline } from "@/components/application/useHackerDeadline";
import { DeadlineBlock, EventCard, HelpBlock, MissionTracker } from "@/components/portal/overview";
import { PageHeading } from "@/components/portal/PortalPage";
import { hackerForm } from "@/lib/application/forms/hacker";
import type { Answers, FormSection } from "@/lib/application/types";
import { isAnswered, isVisible, stepSections, validateSection } from "@/lib/application/validate";

// The Overview page before submitting (Figma "02 · Hacker dashboard"). The latest draft may be the
// one in this browser's localStorage, so progress is worked out in the browser.

const SECTIONS = stepSections(hackerForm);

type Progress = { state: "complete" | "started" | "empty"; answered: number; of: number };

function progressOf(section: FormSection, answers: Answers): Progress {
  const questions = section.questions.filter((question) => isVisible(question, answers));
  const answered = questions.filter((question) => isAnswered(question, answers[question.id])).length;
  const complete = answered > 0 && Object.keys(validateSection(section, answers)).length === 0;
  return { state: complete ? "complete" : answered > 0 ? "started" : "empty", answered, of: questions.length };
}

export default function DraftOverview({
  userId,
  accountDraft,
  closed,
  children,
}: {
  userId: string;
  /** The draft saved to the applicant's account, if any. */
  accountDraft: Draft | null;
  closed: boolean;
  /** Shown under the deadline (the portal's "Your applications" list). */
  children?: ReactNode;
}) {
  const local = useStoredDraft(userId);
  const now = useNow();
  const deadline = useHackerDeadline();

  // Not known on the server or during hydration.
  if (local === undefined) {
    return (
      <div aria-busy="true" className="flex max-w-[820px] animate-pulse flex-col gap-[30px]">
        <span className="sr-only">Loading your dashboard…</span>
        <div className="h-12 w-1/2 rounded bg-white/10" />
        <div className="h-6 w-72 max-w-full rounded bg-white/10" />
        <div className="h-40 rounded-xl bg-white/10" />
      </div>
    );
  }

  const draft = newerDraft(local, accountDraft);
  const answers = draft?.answers ?? {};
  const progress = SECTIONS.map((section) => progressOf(section, answers));
  const started = Boolean(draft) && progress.some((item) => item.state !== "empty");

  const status = closed
    ? "The deadline to apply has passed, so new applications can no longer be submitted."
    : started && draft
      ? `Your draft is saved (${savedLabel(draft.savedAt, now).toLowerCase()}). It has not been submitted.`
      : "You haven’t started yet. Your answers are saved as you go, so you can finish later.";
  // Once the first deadline has passed, the extension leads the note.
  const note =
    !closed && deadline?.extended
      ? `We’ve extended hacker applications by 48 hours: submit by ${deadline.weekdayLabel}, ${deadline.dayLabel} at ${deadline.timeLabel}. ${status}`
      : status;

  return (
    <>
      <PageHeading title="Overview">
        {closed ? "Applications are closed." : "Finish your application before the deadline."}
      </PageHeading>

      <DeadlineBlock
        note={note}
        action={
          closed
            ? undefined
            : { href: "/applicant/application", label: started ? "Continue application" : "Start application" }
        }
      />

      {children}

      <MissionTracker current={1} />

      <EventCard />
      <HelpBlock />
    </>
  );
}
