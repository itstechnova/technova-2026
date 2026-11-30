// The mentor application (Figma "08 · … v2 / 02 · Mentor application"). One long page; each
// section is an anchor group, not a step. Question ids are column names in public.mentor, or in
// public.user for the shared profile questions (forms/shared.ts).

import type { Form } from "../types";
import { toOptions } from "./options";
import {
  additionalComments,
  codeOfConduct,
  contactEmail,
  firstName,
  heardFrom,
  inPersonWaterloo,
  lastName,
  links,
  onboardingSession,
  pronouns,
  roleResume,
  rolePhoneNumber,
  roleGenderIdentity,
  roleShirtSize,
  unavailableTimes,
} from "./shared";

export const mentorForm: Form = [
  {
    id: "about",
    title: "About you",
    questions: [contactEmail, firstName, lastName, pronouns, rolePhoneNumber, roleGenderIdentity, roleShirtSize],
  },
  {
    id: "availability",
    title: "Availability",
    questions: [
      { ...inPersonWaterloo, prompt: "Are you able to mentor in person in Waterloo for the hackathon?" },
      unavailableTimes,
      onboardingSession("mentor"),
    ],
  },
  {
    id: "experience",
    title: "Experience",
    questions: [
      roleResume,
      {
        id: "mentor_type",
        type: "single_choice",
        prompt: "I am an...",
        required: true,
        allowOther: true,
        options: toOptions(["Industry professional", "Upper-year post-secondary student"]),
      },
      {
        id: "hackathon_experience",
        type: "single_choice",
        prompt: "I have...",
        required: true,
        allowOther: true,
        options: toOptions([
          "Attended a hackathon as a hacker",
          "Attended a hackathon as a mentor",
          "Never been to a hackathon before",
        ]),
      },
      {
        id: "mentoring_experience",
        type: "paragraph",
        prompt: "Please list any experience you have mentoring an individual or group.",
        description: "Eg. Hackathon X - Mentor, Robotics Team - Mentor. Put N/A if not applicable. 100 words maximum.",
        required: true,
        maxWords: 100,
      },
      {
        id: "mentoring_areas",
        type: "multi_choice",
        prompt: "Which areas do you have experience in and feel comfortable mentoring?",
        description: "Select all that apply",
        required: true,
        allowOther: true,
        options: toOptions([
          "Design, UI/UX",
          "Frontend",
          "Backend",
          "Infrastructure",
          "Mobile Development",
          "Data Science, Machine Learning",
          "Project Development and Ideation",
          "Pitch Development",
          "Hardware/IoT",
          "General Hacker Support",
          "Game Development",
        ]),
      },
      {
        id: "tech_stacks",
        type: "short_text",
        prompt: "Are there any specific languages, tech stacks, or tools you want to mentor in?",
        description: "150 characters maximum.",
        placeholder: "Your answer",
        maxChars: 150,
      },
      links,
    ],
  },
  {
    id: "final",
    title: "A few last things",
    questions: [
      codeOfConduct,
      {
        id: "other_roles",
        type: "multi_choice",
        prompt: "Beyond mentoring, are you interested in helping with any of the following?",
        description: "Not binding",
        options: toOptions([
          "Workshop Host",
          "Workshop Mentor",
          "Community Lead",
          "Resume Critiquer",
          "Panel Speaker",
          "Judge",
          "I'm open to any role, as long as I'm available",
        ]),
      },
      {
        id: "volunteer_if_not_chosen",
        type: "single_choice",
        prompt: "Are you interested in participating as a volunteer if not chosen as a mentor?",
        required: true,
        options: toOptions(["Yes", "No"]),
      },
      heardFrom,
      additionalComments,
    ],
  },
];
