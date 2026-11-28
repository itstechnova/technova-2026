"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { HackerWarning } from "@/components/application/HackerWarning";
import { QuestionList, focusQuestion } from "@/components/application/QuestionList";
import { ChoiceInput } from "@/components/application/questions/ChoiceOption";
import { PortalPage, textLink } from "@/components/portal/PortalPage";
import { buttonPrimary, heading } from "@/components/portal/ui";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import { ROLE_APPLICATIONS_CLOSE_DATE_LABEL, SUPPORT_EMAIL } from "@/lib/application/config";
import { saveRoleDraft, submitRoleApplication } from "@/lib/application/roleActions";
import type { AnswerValue, Answers } from "@/lib/application/types";

// A mentor / volunteer / judge application (Figma "08 · … v2", frames 02–04): one long page with a
// heading per group (anchor links, not a stepper, note 3). Answers save as the applicant types
// (note 3): shared profile answers to their account, the rest as a draft. Switching role in the
// sidebar saves first (note 2). Submitting checks every required question and scrolls to the
// first one missing (note 7). A submitted application can be changed until the deadline.

const SUPPORT_HOME = "/applicant/support";
const AUTOSAVE_DELAY = 900;
const SUBMIT_FAILED = "Something went wrong while submitting your application. Please try again.";

type SaveState = "idle" | "saving" | "saved" | "error";

const submittedOn = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "America/Toronto" }).format(new Date(iso));

export default function RoleApplicationForm({
  role,
  initialAnswers,
  submitted,
  submittedAt,
  closed,
  hackerOnFile,
}: {
  role: RoleType;
  /** Shared profile answers, then the submitted application, then any newer draft on top. */
  initialAnswers: Answers;
  /** Whether it has been submitted already (then the button updates it). */
  submitted: boolean;
  /** When it was first submitted, when known. */
  submittedAt: string | null;
  /** After the deadline: read-only (note 8). */
  closed: boolean;
  hackerOnFile: boolean;
}) {
  const { form, title, intro, name } = ROLES[role];
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [sendCopy, setSendCopy] = useState(false);
  const [submitting, startSubmit] = useTransition();

  // The latest answers and whether they still need saving, for the timer and for leaving the page.
  const latest = useRef(answers);
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const save = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current || closed) return;
    dirty.current = false;
    setSaveState("saving");
    const result = await saveRoleDraft(role, latest.current);
    setSaveState(result.ok ? "saved" : "error");
    if (!result.ok) dirty.current = true;
  }, [closed, role]);

  // Save what's pending when leaving: another role's tab, the overview, or closing the tab.
  useEffect(() => {
    const flush = () => void save();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [save]);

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
    dirty.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save(), AUTOSAVE_DELAY);
  };

  const saveAndExit = async () => {
    await save();
    router.push(SUPPORT_HOME);
  };

  const submit = () => {
    setFormError(null);
    startSubmit(async () => {
      window.clearTimeout(timer.current);
      let result;
      try {
        result = await submitRoleApplication(role, latest.current, sendCopy);
      } catch {
        setFormError(SUBMIT_FAILED);
        return;
      }
      if (result.ok) {
        dirty.current = false;
        router.push(`${SUPPORT_HOME}?submitted=${role}`);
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
        ? "Couldn’t save. We’ll try again as you type."
        : submitted
          ? `Submitted${submittedAt ? ` ${submittedOn(submittedAt)}` : ""} · changes save as a draft until you update`
          : "Draft · saved automatically";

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

      {hackerOnFile && <HackerWarning />}

      {closed && (
        <p className="max-w-[820px] rounded-xl border border-tn-line bg-tn-surface px-5 py-4 text-base leading-[1.45] text-tn-muted">
          Applications closed on {ROLE_APPLICATIONS_CLOSE_DATE_LABEL}. Your answers are shown as they were saved. Questions?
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
          <div className="flex flex-col items-start gap-5 border-t border-tn-line/70 pt-8">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-tn-ink">
              <ChoiceInput
                type="checkbox"
                tone="row"
                checked={sendCopy}
                onChange={(event) => setSendCopy(event.target.checked)}
                disabled={submitting}
              />
              Send me a copy of my responses.
            </label>
            {formError && (
              <p role="alert" className="text-base leading-[1.45] text-tn-error">
                {formError}
              </p>
            )}
            <button type="submit" disabled={submitting} className={buttonPrimary}>
              {submitting
                ? "Submitting…"
                : `${submitted ? "Update" : "Submit"} ${name.toLowerCase()} application`}
            </button>
          </div>
        )}
      </form>
    </PortalPage>
  );
}
