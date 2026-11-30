"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { QuestionList, focusQuestion } from "@/components/application/QuestionList";
import { useRoleDraftAutosave } from "@/components/application/useRoleDraftAutosave";
import { PortalPage, textLink } from "@/components/portal/PortalPage";
import { buttonPrimary, heading } from "@/components/portal/ui";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import { ROLE_APPLICATIONS_CLOSE_DATE_LABEL, SUPPORT_EMAIL } from "@/lib/application/config";
import { submitRoleApplication } from "@/lib/application/roleActions";
import type { AnswerValue, Answers } from "@/lib/application/types";
import { encodeAnswers } from "@/lib/application/wire";

// A mentor / volunteer / judge application (Figma "08 · … v2", frames 02–04): one long page with a
// heading per group (anchor links, not a stepper, note 3). Answers save to the account as they are
// typed (useRoleDraftAutosave): shared profile answers on the account, the rest as a draft, with a
// copy in this browser in case a save doesn't get through.
// Submitting checks every required question and scrolls to the first one missing (note 7). Once
// submitted, RoleApplicationPage shows SubmittedApplication instead.

const PORTAL_HOME = "/applicant/dashboard";
const SUBMIT_FAILED = "Something went wrong while submitting your application. Please try again.";

export default function RoleApplicationForm({
  role,
  userId,
  initialAnswers,
  closed,
}: {
  role: RoleType;
  /** Keys the copy of the answers kept in this browser. */
  userId: string;
  /** Shared profile answers, then the draft. */
  initialAnswers: Answers;
  /** After the deadline: read-only (note 8). */
  closed: boolean;
}) {
  const { form, title, intro, name } = ROLES[role];
  const router = useRouter();
  const { answers, latest, setAnswer, status: saveStatus, unsaved, flush, stop } = useRoleDraftAutosave(
    role,
    userId,
    initialAnswers,
    !closed,
  );
  // The sidebar lives in the portal's layout, which isn't re-read when moving between pages. Once
  // the first save has reached the account, re-read it so this application shows there as a draft.
  const sidebarRefreshed = useRef(false);
  useEffect(() => {
    if (saveStatus !== "saved" || sidebarRefreshed.current) return;
    sidebarRefreshed.current = true;
    router.refresh();
  }, [saveStatus, router]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);
  const [submitting, startSubmit] = useTransition();

  const onChange = (id: string, value: AnswerValue) => {
    setAnswer(id, value);
    if (errors[id]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
  };

  /** Leaves for the dashboard once everything typed has been saved; stays put if it can't be. */
  const exit = async () => {
    if (!closed && unsaved) {
      setExiting(true);
      const saved = await flush();
      setExiting(false);
      if (!saved) return;
    }
    router.push(PORTAL_HOME);
  };

  const submit = () => {
    setFormError(null);
    startSubmit(async () => {
      let result;
      try {
        result = await submitRoleApplication(role, encodeAnswers(latest.current));
      } catch {
        setFormError(SUBMIT_FAILED);
        return;
      }
      if (result.ok) {
        stop();
        router.push(`${ROLES[role].path}?submitted=1`);
        return;
      }
      setFormError(result.error);
      const fieldErrors = result.fieldErrors ?? {};
      setErrors(fieldErrors);
      // Scroll to the first question (in page order) that needs attention.
      const first = form.flatMap((section) => section.questions).find((question) => fieldErrors[question.id]);
      if (first) requestAnimationFrame(() => focusQuestion(first.id));
    });
  };

  const saveFailed = saveStatus === "retrying";
  const status = closed
    ? "Applications closed"
    : saveFailed
      ? "Saved on this device only. Retrying your account…"
      : unsaved || saveStatus === "saving"
        ? "Draft · saving…"
        : "Draft · saved automatically";

  return (
    <PortalPage>
      <div className="flex max-w-[820px] flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <span className={`${heading} text-2xl leading-[1.25]`}>My applications</span>
          <span aria-live="polite" className={`text-sm ${saveFailed ? "text-tn-error" : "text-tn-muted"}`}>
            {status}
          </span>
        </p>
        <button
          type="button"
          onClick={() => void exit()}
          disabled={exiting}
          className={`${textLink} flex min-h-11 cursor-pointer items-center text-[15px] font-semibold`}
        >
          {closed ? "Back to dashboard" : exiting ? "Saving…" : "Exit to dashboard"}
        </button>
      </div>

      <div className="flex max-w-[820px] flex-col gap-3">
        <h1
          tabIndex={-1}
          className={`${heading} title-shade w-fit pb-[0.08em] text-[clamp(1.875rem,1.2rem+2vw,3rem)] leading-[1.15] text-balance outline-none`}
        >
          {title}
        </h1>
        <p className="text-base leading-[1.45] text-tn-muted xl:text-lg">{intro}</p>
      </div>

      {closed && (
        <p className="max-w-[820px] rounded-xl border border-tn-line bg-tn-surface px-5 py-4 text-base leading-[1.45] text-tn-muted">
          Applications closed on {ROLE_APPLICATIONS_CLOSE_DATE_LABEL}. Your answers are shown as they were saved.{" "}
          Questions?
          Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className={textLink}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      )}

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex max-w-[820px] flex-col gap-8"
      >
        {form.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="flex scroll-mt-24 flex-col gap-6 border-t border-tn-line/70 pt-8"
          >
            <h2 id={`${section.id}-title`} className={`${heading} text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-[1.2]`}>
              {section.title}
            </h2>
            <QuestionList
              questions={section.questions}
              answers={answers}
              errors={errors}
              disabled={closed || submitting}
              onChange={onChange}
            />
          </section>
        ))}

        {!closed && (
          <div className="flex flex-col items-start gap-5 pt-2">
            {formError && (
              <p role="alert" className="text-base leading-[1.45] text-tn-error">
                {formError}
              </p>
            )}
            <button type="submit" disabled={submitting} className={buttonPrimary}>
              {submitting ? "Submitting…" : `Submit ${name.toLowerCase()} application`}
            </button>
          </div>
        )}
      </form>
    </PortalPage>
  );
}
