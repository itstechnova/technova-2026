import type { PlanetKind } from "@/components/landing/shared";
import { withNext } from "@/components/auth/safeNext";

// The three ways to help run TechNova without hacking (Figma "08 · Mentor, volunteer & judge
// portal", frame "01 · Get involved · role guide"). Each has its own application.

export type RoleId = "volunteer" | "mentor" | "judge";

export type Role = {
  id: RoleId;
  name: string;
  /** With its article, for "Apply as …". */
  title: string;
  /** The role's planet: on its card and in the hero's orbits. */
  planet: PlanetKind;
  summary: string;
  when: string;
  tasks: string;
  lookingFor: string;
};

export const ROLES: Role[] = [
  {
    id: "volunteer",
    name: "Volunteer",
    title: "a volunteer",
    planet: "meadow",
    summary:
      "Help the event run smoothly and connect hackers with the organizing team. No technical background or hackathon experience needed.",
    when: "In-person shifts between Friday 5 p.m. and Sunday 5 p.m. You don’t need to be there the whole weekend.",
    tasks: "Check-in, room setup, food, workshops and community activities, and answering questions.",
    lookingFor: "Reliability, friendly communication and willingness to learn.",
  },
  {
    id: "mentor",
    name: "Mentor",
    title: "a mentor",
    planet: "dusk",
    summary:
      "Help teams scope projects, debug problems and understand tradeoffs. Support hackers and guide them through their own decisions!",
    when: "Two-hour in-person shifts between Friday 8 p.m. and Sunday 10 a.m. Pick every window you can cover.",
    tasks: "Work the help queue, support beginners, and hand off open questions at the end of your shift.",
    lookingFor: "Confidence in at least one area, patience and dependability. Previous mentoring is helpful, not required.",
  },
  {
    id: "judge",
    name: "Judge",
    title: "a judge",
    planet: "ember",
    summary:
      "Listen to demos, ask clear questions and score projects against the rubric. Give feedback that’s respectful and specific.",
    when: "Sunday, January 24, 10 a.m.–4 p.m., in person. Briefing at 10:30, presentations from 11.",
    tasks: "Review the rubric, judge consistently, join deliberation and keep results confidential.",
    lookingFor: "Experience building or evaluating technical or design work, fairness, and disclosing any conflicts.",
  },
];

export const GET_INVOLVED_PATH = "/get-involved";

/** A role's application form. */
export const roleApplicationPath = (role: RoleId) => `/applicant/${role}`;

/**
 * Sign-up with the role's application as its destination (`next`): a new account lands on that
 * form once verified, and a signed-in applicant is sent straight to it.
 */
export const roleSignupPath = (role: RoleId) => withNext("/signup", roleApplicationPath(role));

// Each role's accent colour, as whole class names so Tailwind can see them.
export const ROLE_ACCENT: Record<RoleId, { border: string; text: string }> = {
  volunteer: { border: "border-tn-green", text: "text-tn-green" },
  mentor: { border: "border-tn-cyan", text: "text-tn-cyan" },
  judge: { border: "border-tn-pink", text: "text-tn-pink" },
};
