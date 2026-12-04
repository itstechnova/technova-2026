// The three support-role applications (mentor, volunteer, judge): each is a form config
// (lib/application/forms/*) plus where its answers are stored. The form and the submit action are
// shared. The hacker application keeps its own stepper and actions; APPLICATIONS (below) lists all
// four for the portal.

import { judgeForm } from "./forms/judge";
import { mentorForm } from "./forms/mentor";
import { volunteerForm } from "./forms/volunteer";
import type { Form } from "./types";
import {
  APPLICATIONS_CLOSE_AT,
  APPLICATIONS_CLOSE_TIME_LABEL,
  ROLE_APPLICATIONS_CLOSE_AT,
  ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  ROLE_APPLICATIONS_CLOSE_TIME_LABEL,
  hackerDeadline,
} from "./config";

export type RoleType = "mentor" | "volunteer" | "judge";

/** The order the portal lists them in when the applicant hasn't ranked them. */
export const ROLE_TYPES: readonly RoleType[] = ["mentor", "volunteer", "judge"];

export type RoleConfig = {
  role: RoleType;
  /** "Mentor". */
  name: string;
  /** "Mentor application" (the judge form is titled "Judging application" in the design). */
  title: string;
  intro: string;
  form: Form;
  /** The table holding one row per submitted application, keyed by the applicant's user id. */
  table: RoleType;
  idColumn: `${RoleType}_id`;
  /** The page with the form. */
  path: `/applicant/${RoleType}`;
  /** Badge colour in the portal (Figma "Portal by role"): cyan, green, pink. */
  dotClass: string;
};

export const ROLES: Record<RoleType, RoleConfig> = {
  mentor: {
    role: "mentor",
    name: "Mentor",
    title: "Mentor application",
    intro:
      "Thank you for your interest in mentoring at TechNova! Mentors guide hacker teams, answer technical questions, and help hackers grow their skills. Please have your resume ready to upload before starting.",
    form: mentorForm,
    table: "mentor",
    idColumn: "mentor_id",
    path: "/applicant/mentor",
    dotClass: "bg-tn-cyan",
  },
  volunteer: {
    role: "volunteer",
    name: "Volunteer",
    title: "Volunteer application",
    intro:
      "Thank you for your interest in volunteering at TechNova! Volunteers help the event run smoothly and are a key point of contact between hackers and organizers. Please have your resume ready to upload before starting.",
    form: volunteerForm,
    table: "volunteer",
    idColumn: "volunteer_id",
    path: "/applicant/volunteer",
    dotClass: "bg-tn-green",
  },
  judge: {
    role: "judge",
    name: "Judge",
    title: "Judging application",
    intro:
      "Hello! We're now accepting applications for hackathon judges. If you have strong technical or hackathon experience and will be available to join us in person, please fill out the form below.",
    form: judgeForm,
    table: "judge",
    idColumn: "judge_id",
    path: "/applicant/judge",
    dotClass: "bg-tn-pink",
  },
};

export function isRoleType(value: unknown): value is RoleType {
  return typeof value === "string" && Object.hasOwn(ROLES, value);
}

// Every application in the one applicant portal: the hacker application and the three roles. An
// account can apply to any of them and ranks the ones it has submitted (public.user.role_preferences).

export type ApplicationRole = "hacker" | RoleType;

/** The order the portal lists them in when the applicant hasn't ranked them. */
export const APPLICATION_ROLES: readonly ApplicationRole[] = ["hacker", ...ROLE_TYPES];

export type ApplicationInfo = {
  role: ApplicationRole;
  name: string;
  /** The application's page. */
  path: string;
  dotClass: string;
  closeAt: Date;
  closeDateLabel: string;
  closeTimeLabel: string;
};

export const APPLICATIONS: Record<ApplicationRole, ApplicationInfo> = {
  hacker: {
    role: "hacker",
    name: "Hacker",
    path: "/applicant/application",
    dotClass: "bg-tn-yellow",
    // When hacker applications really close. The sidebar shows the first deadline until it passes
    // (components/application/useHackerDeadline.ts).
    closeAt: APPLICATIONS_CLOSE_AT,
    closeDateLabel: hackerDeadline(APPLICATIONS_CLOSE_AT).dateLabel,
    closeTimeLabel: APPLICATIONS_CLOSE_TIME_LABEL,
  },
  ...(Object.fromEntries(
    ROLE_TYPES.map((role) => [
      role,
      {
        role,
        name: ROLES[role].name,
        path: ROLES[role].path,
        dotClass: ROLES[role].dotClass,
        closeAt: ROLE_APPLICATIONS_CLOSE_AT,
        closeDateLabel: ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
        closeTimeLabel: ROLE_APPLICATIONS_CLOSE_TIME_LABEL,
      },
    ]),
  ) as Record<RoleType, ApplicationInfo>),
};

export function isApplicationRole(value: unknown): value is ApplicationRole {
  return typeof value === "string" && Object.hasOwn(APPLICATIONS, value);
}

/** Whether this application still takes new answers. */
export const applicationOpen = (role: ApplicationRole, now: Date = new Date()) => now <= APPLICATIONS[role].closeAt;
