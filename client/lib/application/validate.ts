// Validation for application forms. Pure and isomorphic: the form UI runs it for inline errors
// and the submit action runs it again on the server, where `answers` is untrusted input — so
// every check tolerates values of the wrong type instead of assuming the shape in types.ts.

import {
  OTHER_PREFIX,
  gridCellValue,
  type AnswerValue,
  type CheckboxGridQuestion,
  type Answers,
  type FileQuestion,
  type Form,
  type LinkListQuestion,
  type FormSection,
  type MultiChoiceQuestion,
  type Option,
  type ParagraphQuestion,
  type Question,
  type ShortTextQuestion,
} from "./types";

const REQUIRED = "This question is required";
const INVALID = "Please answer this question again";

// "Other:" without the trailing space, so a trimmed bare "Other: " is still recognised.
const OTHER_MARKER = OTHER_PREFIX.trimEnd();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A web address: optional scheme, then a host with a dot. Lenient on purpose ("linkedin.com/in/x").
const URL_PATTERN = /^(https?:\/\/)?[^\s/.]+\.[^\s]+$/i;
const PHONE_PATTERN = /^[\d\s()+-]+$/;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;
// The only number question is the applicant's age.
const MIN_AGE = 10;
const MAX_AGE = 100;
// Backstops against oversized payloads; real limits are the per-question `maxWords`.
const MAX_SHORT_TEXT_CHARS = 300;
const MAX_PARAGRAPH_CHARS = 10_000;

/** Whether `value` reads as a phone number: digits with the usual separators, 7 to 15 digits. */
export function isPhoneNumber(value: string): boolean {
  const digits = value.replace(/\D/g, "").length;
  return PHONE_PATTERN.test(value) && digits >= MIN_PHONE_DIGITS && digits <= MAX_PHONE_DIGITS;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}

/** True for a free-text "Other" answer such as "Other: Ottawa" (or a bare "Other: "). */
export function isOtherValue(value: string): boolean {
  return value.startsWith(OTHER_MARKER);
}

/** The free text of an "Other" answer: "Other: Ottawa" → "Ottawa". "" when it isn't one. */
export function otherText(value: string): string {
  return isOtherValue(value) ? value.slice(OTHER_MARKER.length).trim() : "";
}

export function isVisible(question: Question, answers: Answers): boolean {
  if (!question.showIf) return true;
  const controlling = answers[question.showIf.question];
  return typeof controlling === "string" && controlling.trim() === question.showIf.equals;
}

export function isAnswered(question: Question, value: AnswerValue | undefined): boolean {
  switch (question.type) {
    case "consent":
      return value === true;
    case "multi_choice":
    case "checkbox_grid":
    case "link_list":
      return Array.isArray(value) && value.length > 0;
    default:
      return typeof value === "string" && value.trim() !== "";
  }
}

/**
 * The problem with a text answer that is over its word limit, or null. The fields show this as
 * the applicant types, so going over is flagged straight away instead of at Submit. It leaves the
 * running count to the counter beside it, so the message stays the same while they edit.
 */
export function wordLimitError(
  question: ShortTextQuestion | ParagraphQuestion,
  value: string,
): string | null {
  if (question.maxWords === undefined) return null;
  return countWords(value) > question.maxWords
    ? `Please keep this to ${question.maxWords} words or fewer`
    : null;
}

/**
 * The problem with a text answer that is over its character limit, or null. Shown live, like
 * `wordLimitError`; the counter beside the field shows the running count.
 */
export function charLimitError(
  question: ShortTextQuestion | ParagraphQuestion,
  value: string,
): string | null {
  if (question.maxChars === undefined) return null;
  return value.trim().length > question.maxChars
    ? `Please keep this to ${question.maxChars} characters or fewer`
    : null;
}

function validateText(
  question: ShortTextQuestion | ParagraphQuestion,
  value: string,
): string | null {
  const maxChars =
    question.type === "paragraph" ? MAX_PARAGRAPH_CHARS : MAX_SHORT_TEXT_CHARS;
  if (value.length > maxChars) {
    return `Please keep this to ${maxChars.toLocaleString("en-CA")} characters or fewer`;
  }

  if (question.maxWords !== undefined) {
    const words = countWords(value);
    if (words > question.maxWords) {
      return `Please keep this to ${question.maxWords} words or fewer (you have ${words})`;
    }
  }

  if (question.maxChars !== undefined && value.length > question.maxChars) {
    return `Please keep this to ${question.maxChars} characters or fewer (you have ${value.length})`;
  }

  if (question.type === "paragraph") return null;

  switch (question.inputType) {
    case "email":
      return EMAIL_PATTERN.test(value) ? null : "Please enter a valid email address";
    case "url":
      return URL_PATTERN.test(value) ? null : "Please enter a web address, e.g. linkedin.com/in/you";
    case "number": {
      if (!/^\d+$/.test(value)) return "Please enter a whole number";
      const age = Number(value);
      return age >= MIN_AGE && age <= MAX_AGE ? null : "Please enter a valid age";
    }
    case "tel":
      return isPhoneNumber(value) ? null : "Please enter a valid phone number";
    default:
      return null;
  }
}

function validateChoice(
  question: { options: Option[]; allowOther?: boolean },
  value: string,
): string | null {
  if (question.options.some((option) => option.value === value)) return null;
  if (question.allowOther && isOtherValue(value)) {
    const text = otherText(value);
    if (text === "") return "Please specify";
    return text.length > MAX_SHORT_TEXT_CHARS
      ? `Please keep this to ${MAX_SHORT_TEXT_CHARS} characters or fewer`
      : null;
  }
  return "Please choose one of the listed options";
}

function validateChoices(question: MultiChoiceQuestion, values: string[]): string | null {
  if (new Set(values).size !== values.length) return INVALID;
  if (question.maxSelect !== undefined && values.length > question.maxSelect) {
    return `Choose up to ${question.maxSelect}`;
  }
  if (values.filter(isOtherValue).length > 1) return INVALID;
  for (const value of values) {
    const error = validateChoice(question, value);
    if (error) return error;
  }
  return null;
}

/** The problem with one web address, or null. Shared by the link list field and the checks below. */
export function linkError(value: string): string | null {
  const text = value.trim();
  if (text.length > MAX_SHORT_TEXT_CHARS) return `Please keep each link to ${MAX_SHORT_TEXT_CHARS} characters or fewer`;
  return URL_PATTERN.test(text) ? null : "Please enter a web address, e.g. linkedin.com/in/you";
}

function validateLinks(question: LinkListQuestion, values: string[]): string | null {
  if (values.length > question.maxItems) return `Please add up to ${question.maxItems} links`;
  const normalized = values.map((value) => value.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) return "Each link can only be added once";
  for (const value of values) {
    const error = linkError(value);
    if (error) return error;
  }
  return null;
}

/** Every cell of a checkbox grid that exists, as stored values. */
export function gridCells(question: CheckboxGridQuestion): string[] {
  const skip = new Set(question.skip);
  return question.rows.flatMap((row) =>
    question.columns.map((column) => gridCellValue(column, row)).filter((cell) => !skip.has(cell)),
  );
}

function validateGrid(question: CheckboxGridQuestion, values: string[]): string | null {
  if (new Set(values).size !== values.length) return INVALID;
  const cells = new Set(gridCells(question));
  return values.every((value) => cells.has(value)) ? null : INVALID;
}

// `<user id>/<question id>/<timestamp>-<file name>`; see FileQuestion.
const FILE_PATH_PATTERN = /^[0-9a-f-]{36}\/[a-z0-9_]+\/\d+-[^/\\]+$/;
const MAX_FILE_PATH_CHARS = 300;

/** The file name an applicant picked, from a stored path: ".../1700000000000-resume.pdf" → "resume.pdf". */
export function fileNameFromPath(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).replace(/^\d+-/, "");
}

/** The owner's user id from a stored path (its first folder). */
export function fileOwner(path: string): string {
  return path.split("/", 1)[0];
}

/** The problem with a stored file path for this question, or null. Does not check who owns it. */
export function validateFilePath(question: FileQuestion, path: string): string | null {
  if (
    path.length > MAX_FILE_PATH_CHARS ||
    !FILE_PATH_PATTERN.test(path) ||
    path.split("/")[1] !== question.id
  ) {
    return INVALID;
  }
  const name = path.toLowerCase();
  return question.accept.some((extension) => name.endsWith(extension))
    ? null
    : `Please upload a ${question.accept.join(" or ")} file`;
}

/** A human-readable problem with this question's answer, or null when it is fine. */
export function validateQuestion(question: Question, answers: Answers): string | null {
  if (!isVisible(question, answers)) return null;
  // Untrusted input may carry null for "no answer"; treat it like a missing one.
  const value = answers[question.id] ?? undefined;

  switch (question.type) {
    case "consent":
      if (value !== undefined && typeof value !== "boolean") return INVALID;
      return question.required && value !== true ? "Please agree to continue" : null;

    case "multi_choice": {
      if (value === undefined) return question.required ? REQUIRED : null;
      if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
        return INVALID;
      }
      const values = value.map((item) => item.trim());
      if (values.length === 0) return question.required ? REQUIRED : null;
      return validateChoices(question, values);
    }

    case "checkbox_grid": {
      if (value === undefined) return question.required ? REQUIRED : null;
      if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
        return INVALID;
      }
      if (value.length === 0) return question.required ? REQUIRED : null;
      return validateGrid(question, value);
    }

    case "link_list": {
      if (value === undefined) return question.required ? REQUIRED : null;
      if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
        return INVALID;
      }
      if (value.length === 0) return question.required ? REQUIRED : null;
      return validateLinks(question, value);
    }

    case "file": {
      if (value === undefined || value === "") return question.required ? "Please upload a file" : null;
      if (typeof value !== "string") return INVALID;
      return validateFilePath(question, value);
    }

    default: {
      if (value === undefined) return question.required ? REQUIRED : null;
      if (typeof value !== "string") return INVALID;
      const text = value.trim();
      if (text === "") return question.required ? REQUIRED : null;
      if (question.type === "short_text" || question.type === "paragraph") {
        return validateText(question, text);
      }
      // A lookup's list is not available here: the submit action checks the answer is on it.
      if (question.type === "lookup") {
        return text.length > MAX_SHORT_TEXT_CHARS ? INVALID : null;
      }
      return validateChoice(question, text);
    }
  }
}

function collectErrors(questions: Question[], answers: Answers): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const question of questions) {
    const error = validateQuestion(question, answers);
    if (error) errors[question.id] = error;
  }
  return errors;
}

/** Errors keyed by question id; empty when the section is valid. */
export function validateSection(
  section: FormSection,
  answers: Answers,
): Record<string, string> {
  return collectErrors(section.questions, answers);
}

/** Errors keyed by question id; empty when the whole form is valid. */
export function validateForm(form: Form, answers: Answers): Record<string, string> {
  return collectErrors(
    form.flatMap((section) => section.questions),
    answers,
  );
}

function isEmpty(value: AnswerValue): boolean {
  return value === "" || (Array.isArray(value) && value.length === 0);
}

/**
 * The answers worth storing: only questions that exist in the form and are currently visible,
 * with strings trimmed and unanswered (empty) questions left out. Does not validate.
 */
export function visibleAnswers(form: Form, answers: Answers): Answers {
  const result: Answers = {};
  for (const section of form) {
    for (const question of section.questions) {
      if (!isVisible(question, answers)) continue;
      const raw = answers[question.id];
      if (raw === undefined || raw === null) continue;
      const value: AnswerValue =
        typeof raw === "string"
          ? raw.trim()
          : Array.isArray(raw)
            ? raw.map((item) => (typeof item === "string" ? item.trim() : item))
            : raw;
      if (!isEmpty(value)) result[question.id] = value;
    }
  }
  return result;
}

/** Sections shown as their own step of the form. */
export function stepSections(form: Form): FormSection[] {
  return form.filter((section) => section.placement !== "review");
}

/** Sections shown on the Review & submit page. */
export function reviewSections(form: Form): FormSection[] {
  return form.filter((section) => section.placement === "review");
}
