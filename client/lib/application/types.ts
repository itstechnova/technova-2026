import type { PolicySlug } from "./policies";

// The application form is data: sections of typed questions (lib/application/forms/*). The
// database only stores answers; prompts, options and section ids live in the client config.
// A question's `id` is the name of the column its answer is stored in.

export type Option = { value: string; label: string };

type QuestionBase = {
  /**
   * Column name in the application's own table (`public.hacker`, `public.mentor`, …), or in
   * `public.user` when `table` is "user".
   */
  id: string;
  prompt: string;
  /** Helper text under the prompt. */
  description?: string;
  required?: boolean;
  /** Only shown (and only validated/stored) when another question has this answer. */
  showIf?: { question: string; equals: string };
  /**
   * Where the answer is stored. Defaults to the application's own table. "user": the applicant's
   * `public.user` profile row, shared by every application they fill in.
   */
  table?: "hacker" | "user";
  /**
   * Links shown with the question, e.g. the MLH policies next to a consent. With `policy`, the
   * document opens in a popup over the form (lib/application/policies.ts); `href` stays the
   * address of the original.
   */
  links?: { label: string; href: string; policy?: PolicySlug }[];
};

export type ShortTextQuestion = QuestionBase & {
  type: "short_text";
  placeholder?: string;
  inputType?: "text" | "email" | "tel" | "number" | "url";
  maxWords?: number;
  /** A character limit, shown with a live counter (for short answers). */
  maxChars?: number;
};

export type ParagraphQuestion = QuestionBase & {
  type: "paragraph";
  placeholder?: string;
  maxWords?: number;
  /** A character limit, shown with a live counter. */
  maxChars?: number;
};

/** Radio group, for short option lists. */
export type SingleChoiceQuestion = QuestionBase & {
  type: "single_choice";
  options: Option[];
  /** Adds an "Other" option with a free-text field; stored as `Other: <text>`. */
  allowOther?: boolean;
};

/** Select menu, for long option lists (programs, countries). */
export type DropdownQuestion = QuestionBase & {
  type: "dropdown";
  options: Option[];
  placeholder?: string;
  /** The options are whole numbers and the column is numeric (e.g. `age`). */
  numeric?: boolean;
};

/** Lists too long to ship with the form; served by /api/lists/[list] (lib/application/lists.ts). */
export type ListName = "schools";

/**
 * Search-and-pick from one of those lists. The answer is an entry of the list, or `otherValue`
 * when the form offers a way out for something that isn't listed.
 */
export type LookupQuestion = QuestionBase & {
  type: "lookup";
  list: ListName;
  placeholder?: string;
  /** Always offered under the matches, e.g. "Other". */
  otherValue?: string;
};

/** Checkbox group. */
export type MultiChoiceQuestion = QuestionBase & {
  type: "multi_choice";
  options: Option[];
  maxSelect?: number;
  /** Adds an "Other" option with a free-text field; stored as `Other: <text>`. */
  allowOther?: boolean;
};

/** A single checkbox the applicant agrees to. `prompt` is what they agree to. */
export type ConsentQuestion = QuestionBase & {
  type: "consent";
  /** Text beside the checkbox. Defaults to "I agree". */
  checkboxLabel?: string;
};

/**
 * A grid of checkboxes: one row per `rows` option, one column per `columns` option. The answer is
 * the list of ticked cells, each stored as readable text (see `gridCellValue`), e.g. "Sat 9-11 AM".
 */
export type CheckboxGridQuestion = QuestionBase & {
  type: "checkbox_grid";
  rows: Option[];
  columns: Option[];
  /** Cells that don't exist (e.g. times outside the event), as `gridCellValue` strings. */
  skip?: string[];
  /** Note under the grid, e.g. what ticking a cell means. */
  footnote?: string;
};

/**
 * A file uploaded to Supabase Storage as soon as it is picked. The answer is the object's path in
 * `bucket`: `<user id>/<question id>/<timestamp>-<file name>`.
 */
export type FileQuestion = QuestionBase & {
  type: "file";
  bucket: string;
  /** Allowed extensions, lowercase with the dot: [".pdf", ".docx"]. */
  accept: string[];
  maxBytes: number;
};

/**
 * Web addresses added one at a time (LinkedIn, GitHub, portfolio, …). Each one added is listed
 * under the input with a button to remove it. The answer is the list, in the order added.
 */
export type LinkListQuestion = QuestionBase & {
  type: "link_list";
  placeholder?: string;
  maxItems: number;
};

export type Question =
  | ShortTextQuestion
  | ParagraphQuestion
  | SingleChoiceQuestion
  | DropdownQuestion
  | LookupQuestion
  | MultiChoiceQuestion
  | ConsentQuestion
  | CheckboxGridQuestion
  | LinkListQuestion
  | FileQuestion;

export type QuestionType = Question["type"];

/**
 * short_text / paragraph / single_choice / dropdown / lookup / file: string.
 * multi_choice / checkbox_grid / link_list: string[]. consent: boolean.
 */
export type AnswerValue = string | string[] | boolean;
export type Answers = Record<string, AnswerValue | undefined>;

export type FormSection = {
  id: string;
  title: string;
  /** Short label for the stepper. Defaults to `title`. */
  shortTitle?: string;
  description?: string;
  /** "review": rendered on the Review & submit page ("Before you submit") instead of as its own step. */
  placement?: "step" | "review";
  questions: Question[];
};

export type Form = FormSection[];

/** The stored value of one checkbox-grid cell: column then row, e.g. "Sat 9-11 AM". */
export const gridCellValue = (column: Option, row: Option) => `${column.value} ${row.value}`;

/** Prefix of a free-text "Other" answer, e.g. "Other: Ottawa". */
export const OTHER_PREFIX = "Other: ";

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
