// The volunteer application (Figma "08 · … v2 / 03 · Volunteer application"). One long page; each
// section is an anchor group, not a step. Question ids are column names in public.volunteer, or in
// public.user for the shared profile questions (forms/shared.ts).

import type { Form } from "../types";
import { toOptions } from "./options";
import {
  additionalComments,
  age,
  codeOfConduct,
  contactEmail,
  firstName,
  heardFrom,
  inPersonWaterloo,
  lastName,
  onboardingSession,
  pronouns,
  roleResume,
  rolePhoneNumber,
  roleGenderIdentity,
  roleShirtSize,
  unavailableTimes,
} from "./shared";

export const volunteerForm: Form = [
  {
    id: "about",
    title: "About you",
    questions: [contactEmail, firstName, lastName, pronouns, age, rolePhoneNumber, roleGenderIdentity, roleShirtSize],
  },
  {
    id: "availability",
    title: "Availability",
    questions: [
      {
        ...inPersonWaterloo,
        prompt: "Are you able to volunteer in person in Waterloo for the duration of the hackathon?",
        description: "All volunteers must be in person.",
      },
      unavailableTimes,
      onboardingSession("volunteer"),
    ],
  },
  {
    id: "experience",
    title: "Experience",
    questions: [
      roleResume,
      {
        id: "volunteer_experience",
        type: "paragraph",
        prompt: "Please describe any volunteering, event, or leadership experience you have.",
        description:
          "Eg. Hackathon X - Volunteer, Club Y - Events Coordinator. Put N/A if not applicable. 100 words maximum.",
        required: true,
        maxWords: 100,
      },
      {
        id: "hackathon_experience",
        type: "single_choice",
        prompt: "Have you attended a hackathon before?",
        required: true,
        allowOther: true,
        options: toOptions(["Yes, as a hacker", "Yes, as a mentor or volunteer", "No, never"]),
      },
      {
        id: "why_volunteer",
        type: "paragraph",
        prompt: "Why do you want to volunteer at TechNova?",
        description: "200 words maximum.",
        required: true,
        maxWords: 200,
      },
      {
        id: "interested_areas",
        type: "multi_choice",
        prompt: "Which areas are you interested in helping with?",
        description: "Select all that apply",
        required: true,
        allowOther: true,
        options: toOptions([
          "Workshop Assistant",
          "Food Bearer",
          "Setup + Clean-up",
          "Ceremonies",
          "Community Events",
          "Check-in + Swag",
          "Tech Support",
        ]),
      },
    ],
  },
  {
    id: "final",
    title: "A few last things",
    questions: [codeOfConduct, heardFrom, additionalComments],
  },
];
