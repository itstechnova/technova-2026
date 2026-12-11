"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";
import { patchStoredDraft } from "@/components/application/useApplicationDraft";
import { Section, textLink } from "@/components/portal/PortalPage";
import { buttonPrimary, buttonSecondary, controlInput, fieldError } from "@/components/portal/ui";
import { SUPPORT_EMAIL } from "@/lib/application/config";
import { MultiChoiceField } from "@/components/application/questions/MultiChoiceField";
import { RequirementTag } from "@/components/application/questions/QuestionShell";
import { ResumeControl, useResumeUpload } from "@/components/resume/ResumeControl";
import {
  DIETARY_NONE,
  dietaryRestrictions,
  firstName,
  lastName,
  phoneNumber,
  pronouns,
  resume,
  shirtSize,
} from "@/lib/application/forms/shared";
import { saveProfile } from "@/lib/profile/actions";
import { REQUIRED_PROFILE_FIELDS, type ProfileField, type ProfileState, type ProfileValues } from "@/lib/profile/fields";

const label = "text-[17px] leading-[1.35] font-semibold text-tn-ink";
// A field's name on the left, Required or Optional on the right, as in the application.
const labelRow = `${label} flex items-baseline justify-between gap-4`;
const hint = "text-sm leading-[1.4] text-tn-muted";

/**
 * The resume, in its own block: it saves as soon as a file uploads, not with Save changes. `path` is held by the profile form, whose fields reset after each save.
 */
function ResumeSection({ path, onChange }: { path: string; onChange: (path: string) => void }) {
  const id = useId();
  const state = useResumeUpload(resume, onChange);

  return (
    <Section title="Resume">
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor={id} className={labelRow}>
          Your resume
          <RequirementTag required={resume.required} />
        </label>
        <p id={`${id}-hint`} className={hint}>
          PDF or Word (.docx), up to 10 MB. It’s saved as soon as it uploads, and it’s the one we see with your
          application.
        </p>
        <ResumeControl
          question={resume}
          value={path}
          state={state}
          id={id}
          describedBy={state.error ? `${id}-hint ${id}-error` : `${id}-hint`}
          invalid={Boolean(state.error)}
        />
        {state.error && (
          <p id={`${id}-error`} role="alert" className={fieldError}>
            {state.error}
          </p>
        )}
      </div>
    </Section>
  );
}

/** "None" stands alone: ticking it clears the rest, and ticking anything else clears it. */
function withNoneExclusive(previous: string[], next: string[]): string[] {
  if (next.includes(DIETARY_NONE) && !previous.includes(DIETARY_NONE)) return [DIETARY_NONE];
  return next.length > 1 ? next.filter((entry) => entry !== DIETARY_NONE) : next;
}

type ProfileFormProps = {
  userId: string;
  initial: ProfileValues;
  /** The dietary restrictions on their account; empty when they haven't answered. */
  dietary: string[];
  /** The resume on their account, if any. */
  resumePath: string | null;
  email: string;
};

/** Profile & settings (Figma "04 · Hacker dashboard / Profile & settings"). */
export function ProfileForm({ userId, initial, dietary: initialDietary, resumePath, email }: ProfileFormProps) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(saveProfile, {
    values: initial,
    dietary: initialDietary,
  });
  const { values, errors = {} } = state;
  const [resumeFile, setResumeFile] = useState(resumePath ?? "");
  // Held here, not in the form's own fields (which reset after each save), and sent as one JSON list.
  const [dietary, setDietary] = useState(initialDietary);

  // An unfinished application in this browser asks for the same details: keep it in step.
  useEffect(() => {
    if (state.saved) patchStoredDraft(userId, state.values);
  }, [state, userId]);

  const text = (
    question: { id: string; prompt: string; placeholder?: string },
    props: { name: string; type?: string; autoComplete?: string },
  ) => {
    const id = question.id as ProfileField;
    const required = REQUIRED_PROFILE_FIELDS.includes(id);
    return (
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor={id} className={labelRow}>
          {props.name}
          <RequirementTag required={required} />
        </label>
        <input
          id={id}
          name={id}
          type={props.type ?? "text"}
          autoComplete={props.autoComplete}
          defaultValue={values[id]}
          placeholder={question.placeholder}
          aria-required={required || undefined}
          aria-invalid={errors[id] ? true : undefined}
          aria-describedby={errors[id] ? `${id}-error` : undefined}
          className={controlInput}
        />
        {errors[id] && (
          <p id={`${id}-error`} role="alert" className={fieldError}>
            {errors[id]}
          </p>
        )}
      </div>
    );
  };

  return (
    // The key resets the fields to what was saved (or typed) after each submit.
    <form action={formAction} noValidate key={JSON.stringify(values)} className="flex flex-col gap-6 xl:gap-8">
      <Section title="About you">
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {text(firstName, { name: "First name", autoComplete: "given-name" })}
          {text(lastName, { name: "Last name", autoComplete: "family-name" })}
          {text(pronouns, { name: "Pronouns" })}
          {text(phoneNumber, { name: "Phone number", type: "tel", autoComplete: "tel" })}
          <div className="flex min-w-0 flex-col gap-2">
            <label htmlFor="shirt_size" className={labelRow}>
              T-shirt size
              <RequirementTag required />
            </label>
            <div className="relative">
              <select
                id="shirt_size"
                name="shirt_size"
                defaultValue={values.shirt_size}
                aria-required
                aria-invalid={errors.shirt_size ? true : undefined}
                aria-describedby={errors.shirt_size ? "shirt_size-error" : undefined}
                className={`${controlInput} cursor-pointer appearance-none pr-12`}
              >
                <option value="" disabled className="bg-tn-bg text-tn-muted">
                  Select a size
                </option>
                {shirtSize.options.map((option) => (
                  <option key={option.value} value={option.value} className="bg-tn-bg text-tn-ink">
                    {option.label}
                  </option>
                ))}
              </select>
              <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 right-[18px] size-5 -translate-y-1/2 text-tn-cyan" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 7.5l5 5 5-5" />
              </svg>
            </div>
            {errors.shirt_size && (
              <p id="shirt_size-error" role="alert" className={fieldError}>
                {errors.shirt_size}
              </p>
            )}
          </div>
        </div>
      </Section>

      <Section title="Meals">
        <input type="hidden" name={dietaryRestrictions.id} value={JSON.stringify(dietary)} />
        <MultiChoiceField
          question={dietaryRestrictions}
          value={dietary}
          onChange={(next) => setDietary((previous) => withNoneExclusive(previous, next))}
          error={errors[dietaryRestrictions.id]}
        />
      </Section>

      <ResumeSection
        path={resumeFile}
        onChange={(path) => {
          setResumeFile(path);
          // An unfinished application in this browser asks for it too: keep it in step.
          patchStoredDraft(userId, { [resume.id]: path });
        }}
      />

      <Section title="Account">
        <div className="flex max-w-[400px] flex-col gap-2">
          <label htmlFor="account-email" className={label}>
            Email address
          </label>
          <input id="account-email" value={email} readOnly aria-describedby="account-email-hint" className={`${controlInput} opacity-70`} />
          <p id="account-email-hint" className={hint}>
            This is the address you log in with. To change it, email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className={textLink}>
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </div>
        <div className="flex flex-col items-start gap-2">
          <p className={label}>Password</p>
          <Link href="/forgot-password" className={buttonSecondary}>
            Change password
          </Link>
          <p className={`${hint} max-w-[560px]`}>
            We’ll email you a link to set a new one. If you sign in with Google, your password is managed by Google.
          </p>
        </div>
      </Section>

      <div className="flex max-w-[820px] flex-wrap items-center gap-x-4 gap-y-3">
        <button type="submit" disabled={pending} className={buttonPrimary}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <p role="status" className={`text-sm ${state.error ? "text-tn-error" : "text-tn-muted"}`}>
          {state.error ?? (state.saved ? "Saved." : "Nothing is saved until you press Save changes.")}
        </p>
      </div>
    </form>
  );
}
