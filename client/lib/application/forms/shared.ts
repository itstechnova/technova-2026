// Questions more than one TechNova application asks: the hacker application, and the mentor,
// volunteer and judge ones (Figma "08 · … v2"). Import the ones a form needs and list them in its
// sections. Questions only the role forms use are in the second half; where a role form asks a
// hacker question differently, its version is named `role…` (rolePhoneNumber, roleResume, …).
//
// A question with `table: "user"` is stored once, on the applicant's public.user row, not on each
// application: filling it in on one form fills it in on the others, and changing it later (in any
// form, or in Profile & settings) changes it everywhere. The rest are stored on each
// application's own row, even when several forms ask them the same way.

import {
  gridCellValue,
  type CheckboxGridQuestion,
  type ConsentQuestion,
  type DropdownQuestion,
  type FileQuestion,
  type LinkListQuestion,
  type MultiChoiceQuestion,
  type Option,
  type ParagraphQuestion,
  type ShortTextQuestion,
  type SingleChoiceQuestion,
} from "../types";
import { POLICIES, type PolicySlug } from "../policies";
import { ages, toOptions } from "./options";

/** A link that opens one of the policy documents in a popup over the form. */
const policyLink = (policy: PolicySlug) => ({
  label: POLICIES[policy].title,
  href: POLICIES[policy].href,
  policy,
});

/** Stored value of the gender option that reveals the free-text follow-up question. */
export const GENDER_NOT_LISTED = "Not listed here";

export const firstName: ShortTextQuestion = {
  id: "first_name",
  type: "short_text",
  table: "user",
  prompt: "What's your first name?",
  placeholder: "e.g. Jane",
  required: true,
};

export const lastName: ShortTextQuestion = {
  id: "last_name",
  type: "short_text",
  table: "user",
  prompt: "What's your last name?",
  placeholder: "e.g. Smith",
  required: true,
};

export const pronouns: ShortTextQuestion = {
  id: "pronouns",
  type: "short_text",
  table: "user",
  prompt: "What are your pronouns?",
  placeholder: "e.g. she/her/hers (all lowercase)",
};

export const phoneNumber: ShortTextQuestion = {
  id: "phone_number",
  type: "short_text",
  inputType: "tel",
  table: "user",
  prompt: "What is your phone number?",
  placeholder: "Your phone number",
  required: true,
};

export const shirtSize: SingleChoiceQuestion = {
  id: "shirt_size",
  type: "single_choice",
  table: "user",
  prompt: "What t-shirt size are you?",
  description:
    "Unisex sizing. Measurements are given in inches. Please note that size availability may vary.",
  required: true,
  options: toOptions(["XS", "S", "M", "L", "XL", "2XL", "3XL"]),
};

// Kept on the applicant's public.user row, like the other profile details, so it can be added or
// replaced from Profile & settings at any time (including after the application is submitted).
// Required to submit; the column itself stays nullable, for applications sent before it was asked.
// The `resumes` bucket has the same limits as `accept` and `maxBytes`.
export const resume: FileQuestion = {
  id: "resume_path",
  type: "file",
  table: "user",
  prompt: "Upload your resume",
  description: "PDF or Word (.docx), up to 10 MB. You can replace it later in Profile & settings.",
  required: true,
  bucket: "resumes",
  accept: [".pdf", ".docx"],
  maxBytes: 10 * 1024 * 1024,
};

/** Stored value of the dietary option that means "nothing to plan around"; it excludes the rest. */
export const DIETARY_NONE = "None";

/**
 * Asked on Profile & settings (not in an application form), so every hacker, mentor, volunteer and
 * judge can answer it, before or after applying. Catering is planned from it.
 */
export const dietaryRestrictions: MultiChoiceQuestion = {
  id: "dietary_restrictions",
  type: "multi_choice",
  table: "user",
  prompt: "Do you have any dietary restrictions or food allergies?",
  description: "Select all that apply, or None. We only use this to plan meals at the event.",
  required: true,
  allowOther: true,
  options: toOptions([
    DIETARY_NONE,
    "Vegetarian",
    "Vegan",
    "Halal",
    "Kosher",
    "Gluten-free",
    "Dairy-free",
    "Nut allergy",
  ]),
};

export const genderIdentity: SingleChoiceQuestion = {
  id: "gender_identity",
  type: "single_choice",
  table: "user",
  prompt: "What is your gender identity?",
  required: true,
  options: [
    ...toOptions(["Female", "Male", "Non-binary"]),
    {
      value: GENDER_NOT_LISTED,
      label: "Not listed here (please specify in the next question)",
    },
  ],
};

// The three MLH checkboxes. Their wording is MLH's and has to match it:
// https://guide.mlh.com/general-information/managing-registrations/registrations
export const mlhCodeOfConduct: ConsentQuestion = {
  id: "mlh_code_of_conduct",
  type: "consent",
  prompt: "I have read and agree to the MLH Code of Conduct.",
  checkboxLabel: "I agree!",
  required: true,
  links: [policyLink("mlh-code-of-conduct")],
};

export const mlhDataSharing: ConsentQuestion = {
  id: "mlh_data_sharing",
  type: "consent",
  prompt:
    "I authorize you to share my application/registration information with Major League Hacking for event administration, ranking, and administration (including the creation of linked accounts on MLH and DEV (dev.to)) in line with the MLH Privacy Policy. I further agree to the terms of both the MLH Contest Terms and Conditions and the MLH Privacy Policy.",
  checkboxLabel: "I agree!",
  required: true,
  links: [policyLink("mlh-privacy-policy"), policyLink("mlh-contest-terms")],
};

export const mlhEmails: ConsentQuestion = {
  id: "mlh_emails",
  type: "consent",
  prompt:
    "I authorize MLH + DEV to send me occasional emails about relevant events, career opportunities, and community announcements.",
  checkboxLabel: "I agree!",
};

// ---------------------------------------------------------------------------------------------
// Mentor, volunteer and judge applications
// ---------------------------------------------------------------------------------------------

export const contactEmail: ShortTextQuestion = {
  id: "contact_email",
  type: "short_text",
  inputType: "email",
  table: "user",
  prompt: "Email",
  placeholder: "you@example.com",
  required: true,
};

/** The phone question above, required: the role forms need a way to reach people during the event. */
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

/**
 * How old they'll be at the event. Stored on the application's own row (public.hacker.age,
 * public.volunteer.age), not on the profile.
 */
export const age: DropdownQuestion = {
  id: "age",
  type: "dropdown",
  numeric: true,
  prompt: "How old will you be as of January 22, 2027?",
  placeholder: "Select your age",
  required: true,
  options: ages,
};

export const roleShirtSize: SingleChoiceQuestion = {
  ...shirtSize,
  prompt: "What t-shirt size are you (unisex sizing)?",
  description: undefined,
};

/**
 * The resume question above (#51) with the role forms' wording: it saves to the account as soon as
 * it uploads, so every role form and the hacker application share one resume.
 */
export const roleResume: FileQuestion = {
  ...resume,
  prompt: "Please upload your resume.",
  description: ".docx or .pdf, 10MB max",
};

/** Stored on each application (mentor.links, judge.links), not on the profile. */
export const links: LinkListQuestion = {
  id: "links",
  type: "link_list",
  prompt: "Any links you'd like to share?",
  description: "LinkedIn, portfolio, website, etc. Up to 3 links.",
  placeholder: "https://",
  maxItems: 3,
};

/** Stored on each application (mentor/volunteer/judge.heard_from), not on the profile. */
export const heardFrom: SingleChoiceQuestion = {
  id: "heard_from",
  type: "single_choice",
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

/**
 * Mentor and volunteer only; the prompt is set per form. Stored on the role's own row
 * (mentor.in_person / volunteer.in_person), so each application keeps its own answer.
 */
export const inPersonWaterloo: SingleChoiceQuestion = {
  id: "in_person",
  type: "single_choice",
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

/**
 * Mentor and volunteer only. Ticks mean NOT available. Stored on the role's own row
 * (mentor.unavailable_times / volunteer.unavailable_times), like the in-person answer.
 */
export const unavailableTimes: CheckboxGridQuestion = {
  id: "unavailable_times",
  type: "checkbox_grid",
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
