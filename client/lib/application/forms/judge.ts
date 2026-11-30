// The judge application (Figma "08 · … v2 / 04 · Judge application"). One long page; each section
// is an anchor group, not a step. Question ids are column names in public.judge, or in public.user
// for the shared profile questions (forms/shared.ts). Judges aren't asked the mentor/volunteer
// availability grid: they are only needed on the Sunday.

import type { Form } from "../types";
import { toOptions } from "./options";
import {
  additionalComments,
  codeOfConduct,
  contactEmail,
  firstName,
  heardFrom,
  lastName,
  links,
  pronouns,
  roleResume,
} from "./shared";

/** Stored value of the conflict-of-interest answer that reveals the explanation question. */
export const CONFLICT_YES = "Yes (please explain below)";

export const judgeForm: Form = [
  {
    id: "about",
    title: "About you",
    questions: [
      contactEmail,
      firstName,
      lastName,
      pronouns,
      {
        id: "role_and_organization",
        type: "short_text",
        prompt: "What is your current role and company or school?",
        description: "100 characters maximum.",
        placeholder: "Role, company or school",
        required: true,
        maxChars: 100,
      },
      { ...roleResume, prompt: "Please attach your resume below" },
      { ...links, prompt: "LinkedIn, GitHub, or portfolio link", description: undefined },
    ],
  },
  {
    id: "availability",
    title: "Availability",
    questions: [
      {
        id: "in_person",
        type: "single_choice",
        prompt:
          "Are you available to attend the hackathon in person in Waterloo on Sunday, Jan 24, from 10:00 AM to 4:00 PM?",
        required: true,
        options: toOptions(["Yes", "No"]),
      },
      {
        id: "briefing_session",
        type: "single_choice",
        prompt: "Are you able to attend a judge briefing session before the event?",
        required: true,
        options: toOptions(["Yes", "No", "Maybe"]),
      },
    ],
  },
  {
    id: "judging",
    title: "Judging experience",
    questions: [
      {
        id: "why_judge",
        type: "paragraph",
        prompt: "Why are you interested in being a judge at TechNova?",
        description: "150 words maximum.",
        required: true,
        maxWords: 150,
      },
      {
        id: "judging_experience",
        type: "single_choice",
        prompt: "Do you have any previous experience judging hackathons or competitions?",
        required: true,
        options: toOptions(["Yes", "No"]),
      },
      {
        id: "judging_experience_details",
        type: "paragraph",
        prompt: "If yes, please list the events and your role.",
        description: "100 words maximum.",
        maxWords: 100,
        showIf: { question: "judging_experience", equals: "Yes" },
      },
      {
        id: "judging_areas",
        type: "multi_choice",
        prompt: "Which areas are you most comfortable evaluating projects in?",
        description: "Select all that apply",
        required: true,
        allowOther: true,
        options: toOptions([
          "Frontend",
          "Backend",
          "Infrastructure",
          "Mobile Development",
          "Data Science, Machine Learning",
          "Design, UI/UX",
          "Hardware/IoT",
          "Game Development",
          "Pitch and Presentation",
          "Business Impact and Ideation",
        ]),
      },
      {
        id: "standout_qualities",
        type: "paragraph",
        prompt: "What qualities do you look for in a standout hackathon project?",
        description: "150 words maximum.",
        required: true,
        maxWords: 150,
      },
      {
        id: "constructive_feedback",
        type: "paragraph",
        prompt: "How would you give constructive feedback to a team whose project didn't work as planned?",
        description: "150 words maximum.",
        required: true,
        maxWords: 150,
      },
    ],
  },
  {
    id: "final",
    title: "A few last things",
    questions: [
      {
        ...codeOfConduct,
        prompt:
          "Do you agree to uphold the MLH Code of Conduct and TechNova's values, and to judge fairly and without bias?",
      },
      {
        id: "conflict_of_interest",
        type: "single_choice",
        prompt:
          "Have you ever worked for, or have a conflict of interest with, any sponsoring company or participating team?",
        required: true,
        options: toOptions([CONFLICT_YES, "No"]),
      },
      {
        id: "conflict_details",
        type: "paragraph",
        prompt: "If yes, please explain.",
        description: "100 words maximum.",
        // Only shown after a Yes, and then organizers need the explanation.
        required: true,
        maxWords: 100,
        showIf: { question: "conflict_of_interest", equals: CONFLICT_YES },
      },
      { ...heardFrom, required: false },
      additionalComments,
    ],
  },
];
