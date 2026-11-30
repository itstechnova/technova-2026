"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { controlInput, controlSurface } from "@/components/portal/ui";
import type { LinkListQuestion } from "@/lib/application/types";
import { linkError } from "@/lib/application/validate";

import { describedBy, QuestionShell, useFieldIds } from "./QuestionShell";

export type LinkListFieldProps = {
  question: LinkListQuestion;
  value: string[] | undefined;
  onChange: (value: string[]) => void;
  error?: string;
  disabled?: boolean;
};

/**
 * Links added one at a time: type a link, press Enter (or Add), and it moves into the list under
 * the input with a button to remove it. A valid link left in the input is added when the input
 * loses focus, so it isn't lost when the applicant goes straight to Submit.
 */
export function LinkListField({ question, value = [], onChange, error, disabled }: LinkListFieldProps) {
  const ids = useFieldIds(question);
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const full = value.length >= question.maxItems;

  /** Adds what's in the input to the list, or says why it can't. */
  const add = () => {
    const link = text.trim();
    if (link === "") return;
    const problem =
      linkError(link) ??
      (value.some((existing) => existing.toLowerCase() === link.toLowerCase()) ? "You've already added this link" : null) ??
      (full ? `You can add up to ${question.maxItems} links` : null);
    if (problem) {
      setInputError(problem);
      return;
    }
    onChange([...value, link]);
    setText("");
    setInputError(null);
  };

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  const shownError = inputError ?? error;

  return (
    <QuestionShell question={question} ids={ids} error={shownError}>
      <div className="flex gap-2">
        <input
          id={ids.control}
          name={question.id}
          type="text"
          inputMode="url"
          autoComplete="url"
          className={controlInput}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (inputError) setInputError(null);
          }}
          onKeyDown={(event) => {
            // Enter adds the link instead of submitting the form.
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          // Keep a finished link the applicant didn't press Enter for; flag one that isn't valid.
          onBlur={() => add()}
          placeholder={full ? `Up to ${question.maxItems} links` : question.placeholder}
          aria-required={question.required || undefined}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedBy(question, ids, { error: shownError })}
          disabled={disabled || full}
        />
        <button
          type="button"
          onClick={() => add()}
          disabled={disabled || full || text.trim() === ""}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] ${controlSurface} px-4 text-base font-semibold text-tn-ink focus-visible:outline-2 focus-visible:outline-tn-cyan disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Plus aria-hidden size={18} />
          Add
        </button>
      </div>

      {value.length > 0 && (
        <ul aria-label="Links added" className="flex flex-col gap-2">
          {value.map((link, index) => (
            <li
              key={link}
              className="flex min-h-12 items-center justify-between gap-3 rounded-[10px] border border-tn-line bg-white/5 py-1.5 pr-1.5 pl-4"
            >
              <span className="min-w-0 truncate text-base text-tn-ink" title={link}>
                {link}
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-tn-muted transition hover:bg-white/10 hover:text-tn-ink focus-visible:outline-2 focus-visible:outline-tn-cyan"
                >
                  <X aria-hidden size={18} />
                  <span className="sr-only">Remove {link}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </QuestionShell>
  );
}
