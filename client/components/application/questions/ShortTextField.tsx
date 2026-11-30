import type { HTMLAttributes, HTMLInputTypeAttribute } from "react";

import { controlInput } from "@/components/portal/ui";
import type { ShortTextQuestion } from "@/lib/application/types";
import { charLimitError, wordLimitError } from "@/lib/application/validate";

import { describedBy, QuestionShell, useFieldIds } from "./QuestionShell";
import { CharCount } from "./CharCount";
import { WordCount } from "./WordCount";

type InputKind = {
  type: HTMLInputTypeAttribute;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
};

// "number" stays a text input (numeric keypad, no spinner or scroll-to-change); the answer is a string.
const INPUT_KINDS: Record<NonNullable<ShortTextQuestion["inputType"]>, InputKind> = {
  text: { type: "text" },
  email: { type: "email", inputMode: "email", autoComplete: "email" },
  tel: { type: "tel", inputMode: "tel", autoComplete: "tel" },
  number: { type: "text", inputMode: "numeric", autoComplete: "off" },
  // "text", not "url": the browser's own check would reject "linkedin.com/in/you".
  url: { type: "text", inputMode: "url", autoComplete: "url" },
};

const AUTOCOMPLETE_BY_ID: Record<string, string> = {
  first_name: "given-name",
  last_name: "family-name",
};

export type ShortTextFieldProps = {
  question: ShortTextQuestion;
  value: string | undefined;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

export function ShortTextField({ question, value = "", onChange, error, disabled }: ShortTextFieldProps) {
  const ids = useFieldIds(question);
  const kind = INPUT_KINDS[question.inputType ?? "text"];
  const counter =
    question.maxWords !== undefined ? (
      <WordCount id={ids.hint} text={value} max={question.maxWords} />
    ) : question.maxChars !== undefined ? (
      <CharCount id={ids.hint} text={value} max={question.maxChars} />
    ) : null;
  const hasCounter = counter !== null;
  // A problem found at Submit, or else being over the word or character limit right now.
  const shownError = error ?? wordLimitError(question, value) ?? charLimitError(question, value) ?? undefined;

  return (
    <QuestionShell
      question={question}
      ids={ids}
      error={shownError}
      hint={counter}
    >
      <input
        id={ids.control}
        name={question.id}
        type={kind.type}
        inputMode={kind.inputMode}
        autoComplete={AUTOCOMPLETE_BY_ID[question.id] ?? kind.autoComplete}
        className={controlInput}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={question.placeholder}
        aria-required={question.required || undefined}
        aria-invalid={shownError ? true : undefined}
        aria-describedby={describedBy(question, ids, { error: shownError, hint: hasCounter })}
        disabled={disabled}
      />
    </QuestionShell>
  );
}
