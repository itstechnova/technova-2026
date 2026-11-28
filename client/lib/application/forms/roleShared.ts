// Questions the mentor, volunteer and judge applications share (Figma "08 · Mentor, volunteer &
// judge portal · v2", note 12 "Shared profile answers").
//
// Every question here with `table: "user"` is stored once, on the applicant's public.user row, not
// on each application: filling it in on one form fills it in on the others, and changing it later
// (in any form, or in Edit profile) changes it on applications already submitted too. Role-specific
// answers, the agreements, the conflict-of-interest answer and judge availability are not shared.

import { POLICIES } from "../policies";
import {
  gridCellValue,
  type CheckboxGridQuestion,
  type ConsentQuestion,
  type FileQuestion,
  type Option,
  type ParagraphQuestion,
  type ShortTextQuestion,
  type SingleChoiceQuestion,
} from "../types";
import { toOptions } from "./options";
import { firstName, lastName, phoneNumber, pronouns, shirtSize } from "./shared";

export { firstName, lastName, pronouns };

export const contactEmail: ShortTextQuestion = {
  id: "contact_email",
  type: "short_text",
  inputType: "email",
  table: "user",
  prompt: "Email",
  placeholder: "you@example.com",
  required: true,
};

/** Optional for hackers; the role forms need a way to reach people during the event. */
export const rolePhoneNumber: ShortTextQuestion = { ...phoneNumber, required: true };

/**
 * Same `public.user` column as the hacker form's question, with the options the role forms use.
 * A hacker's stored answer that isn't one of these is simply not prefilled.
 */
export const roleGenderIdentity: SingleChoiceQuestion = {
  id: "gender_identity",
  type: "single_choice",
  table: "user",
  prompt: "What is your gender identity?",
  required: true,
  allowOther: true,
  options: toOptions(["Woman", "Non-binary", "Man", "Prefer not to specify"]),
};

export const roleShirtSize: SingleChoiceQuestion = {
  ...shirtSize,
  prompt: "What t-shirt size are you (unisex sizing)?",
  description: undefined,
};

export const resume: FileQuestion = {
  id: "resume_path",
  type: "file",
  table: "user",
  prompt: "Please upload your resume.",
  description: ".docx or .pdf, 10MB max",
  required: true,
  bucket: "resumes",
  accept: [".pdf", ".docx"],
  maxBytes: 10 * 1024 * 1024,
};

export const links: ShortTextQuestion = {
  id: "links",
  type: "short_text",
  inputType: "url",
  table: "user",
  prompt: "Any links you'd like to share?",
  description: "LinkedIn, portfolio, website, etc.",
  placeholder: "https://",
};

export const heardFrom: SingleChoiceQuestion = {
  id: "opportunity_heard_from",
  type: "single_choice",
  table: "user",
  prompt: "Where did you hear about this opportunity?",
  required: true,
  allowOther: true,
  options: toOptions([
    "LinkedIn",
    "Instagram",
    "Word of Mouth",
    "Email/Mailing List",
    "University Student Organization/Club",
    "Corporate Opportunity",
  ]),
};

/** Mentor and volunteer only; the prompt is set per form. */
export const inPersonWaterloo: SingleChoiceQuestion = {
  id: "in_person_waterloo",
  type: "single_choice",
  table: "user",
  prompt: "Are you able to attend in person in Waterloo for the hackathon?",
  required: true,
  options: toOptions(["Yes", "No", "Maybe"]),
};

// The event runs Fri Jan 22, 5 PM to Sun Jan 24, 5 PM, in two-hour blocks (Figma note 4).
const DAYS: Option[] = [
  { value: "Fri", label: "Fri Jan 22" },
  { value: "Sat", label: "Sat Jan 23" },
  { value: "Sun", label: "Sun Jan 24" },
];
const SLOTS = toOptions(["9-11 AM", "11 AM-1 PM", "1-3 PM", "3-5 PM", "5-7 PM", "7-9 PM", "9-11 PM"]);
const [fri, , sun] = DAYS;
// Before the event starts on Friday and after it ends on Sunday.
const OUTSIDE_EVENT = [
  ...SLOTS.slice(0, 4).map((slot) => gridCellValue(fri, slot)),
  ...SLOTS.slice(4).map((slot) => gridCellValue(sun, slot)),
];

/** Mentor and volunteer only. Ticks mean NOT available. */
export const unavailableTimes: CheckboxGridQuestion = {
  id: "unavailable_times",
  type: "checkbox_grid",
  table: "user",
  prompt: "Please indicate the times you are NOT available during the event (Jan 22 5:00 PM to 24 5:00 PM):",
  description: "These are to gauge availability and are not binding.",
  required: false,
  rows: SLOTS,
  columns: DAYS,
  skip: OUTSIDE_EVENT,
  footnote: "Tick the two-hour slots you can NOT make. Greyed slots are outside the event.",
};

export const onboardingSession = (role: "mentor" | "volunteer"): SingleChoiceQuestion => ({
  id: "onboarding_session",
  type: "single_choice",
  prompt: `Do you agree to attend a ${role} onboarding session?`,
  required: true,
  options: toOptions(["Yes, I will attend", "If unable to attend, I will watch the recording afterwards"]),
});

export const codeOfConduct: ConsentQuestion = {
  id: "code_of_conduct",
  type: "consent",
  prompt: "Do you agree to uphold the MLH Code of Conduct and TechNova's values throughout the event?",
  checkboxLabel: "Yes",
  required: true,
  links: [
    {
      label: "Read the MLH Code of Conduct",
      href: POLICIES["mlh-code-of-conduct"].href,
      policy: "mlh-code-of-conduct",
    },
  ],
};

export const additionalComments: ParagraphQuestion = {
  id: "additional_comments",
  type: "paragraph",
  prompt: "Any additional comments?",
  description: "Eg. specific availability, questions, ideas... 100 words maximum.",
  maxWords: 100,
};

/** Every question stored on public.user by the role forms: the shared profile. */
export const ROLE_PROFILE_QUESTIONS = [
  contactEmail,
  firstName,
  lastName,
  pronouns,
  rolePhoneNumber,
  roleGenderIdentity,
  roleShirtSize,
  resume,
  links,
  heardFrom,
  inPersonWaterloo,
  unavailableTimes,
];
