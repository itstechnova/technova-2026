"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { QuestionList, focusQuestion } from "@/components/application/QuestionList";
import { PortalPage, textLink } from "@/components/portal/PortalPage";
import { buttonPrimary, buttonSecondary, heading } from "@/components/portal/ui";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import { ROLE_APPLICATIONS_CLOSE_DATE_LABEL, SUPPORT_EMAIL } from "@/lib/application/config";
import { saveRoleDraft, submitRoleApplication } from "@/lib/application/roleActions";
import type { AnswerValue, Answers } from "@/lib/application/types";
import { encodeAnswers } from "@/lib/application/wire";

// A mentor / volunteer / judge application (Figma "08 · … v2", frames 02–04): one long page with a
// heading per group (anchor links, not a stepper, note 3). Nothing saves on its own: "Save as
// Draft" (or "Save and exit") stores shared profile answers on the account and the rest as a
// draft. Submitting checks every required question and scrolls to the first one missing (note 7). Once submitted, RoleApplicationPage shows SubmittedApplication instead.

const PORTAL_HOME = "/applicant/dashboard";
const SUBMIT_FAILED = "Something went wrong while submitting your application. Please try again.";

type SaveState = "idle" | "saving" | "saved" | "error";

export default function RoleApplicationForm({
  role,
  initialAnswers,
  closed,
}: {
  role: RoleType;
  /** Shared profile answers, then the draft. */
  initialAnswers: Answers;
  /** After the deadline: read-only (note 8). */
  closed: boolean;
}) {
  const { form, title, intro, name } = ROLES[role];
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [unsaved, setUnsaved] = useState(false);
  const [submitting, startSubmit] = useTransition();

  // The latest answers, and a count of edits so a save only clears "unsaved" for what it sent.
  const latest = useRef(answers);
  const edits = useRef(0);

  /** Saves the draft. Resolves to whether it worked. */
  const save = async () => {
    if (closed) return false;
    const sent = edits.current;
    setSaveState("saving");
    const result = await saveRoleDraft(role, encodeAnswers(latest.current));
    setSaveState(result.ok ? "saved" : "error");
    if (result.ok && edits.current === sent) setUnsaved(false);
    return result.ok;
  };

  // Closing or reloading the tab with unsaved changes asks first (the browser's own prompt).
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const onChange = (id: string, value: AnswerValue) => {
    const next = { ...latest.current, [id]: value };
    latest.current = next;
    setAnswers(next);
    if (errors[id]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
    edits.current += 1;
    setUnsaved(true);
  };

  const saveAndExit = async () => {
    if (unsaved && !(await save())) return;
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
        setUnsaved(false);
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

  const status = closed
    ? "Applications closed"
    : saveState === "saving"
      ? "Saving…"
      : saveState === "error"
        ? "Couldn’t save. Please try again."
        : unsaved
          ? "Unsaved changes"
          : saveState === "saved"
            ? "Draft saved"
            : "Draft";

  return (
    <PortalPage>
      <div className="flex max-w-[820px] flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <span className={`${heading} text-2xl leading-[1.25]`}>My applications</span>
          <span aria-live="polite" className={`text-sm ${saveState === "error" ? "text-tn-error" : "text-tn-muted"}`}>
            {status}
          </span>
        </p>
        <button
          type="button"
          onClick={() => void saveAndExit()}
          className={`${textLink} flex min-h-11 cursor-pointer items-center text-[15px] font-semibold`}
        >
          {closed ? "Back to dashboard" : "Save and exit to dashboard"}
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
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={submitting} className={buttonPrimary}>
                {submitting ? "Submitting…" : `Submit ${name.toLowerCase()} application`}
              </button>
              <button
                type="button"
                onClick={() => void save()}
                disabled={submitting || saveState === "saving"}
                className={buttonSecondary}
              >
                {saveState === "saving" ? "Saving…" : "Save as Draft"}
              </button>
            </div>
          </div>
        )}
      </form>
    </PortalPage>
  );
}
