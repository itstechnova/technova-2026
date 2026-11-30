// Which applications an account's portal shows. One portal serves hackers, mentors, volunteers and
// judges, but each account only sees what it came for: the role it signed up as, plus any other
// application it has started. Everything else stays out of the way: the remaining support roles
// are offered in a collapsed "Other roles" list, and the hacker application is never offered to an
// account that signed up as a mentor, volunteer or judge.

import {
  APPLICATIONS,
  APPLICATION_ROLES,
  ROLE_TYPES,
  isApplicationRole,
  type ApplicationRole,
  type RoleType,
} from "./applicationTypes";

/** Key in the auth user's metadata holding the application the account signed up for. */
export const SIGNUP_ROLE_KEY = "signup_role";

/** The application a portal path belongs to: "/applicant/mentor?x=1" is the mentor's. */
export function applicationRoleFromPath(path: string | null | undefined): ApplicationRole | null {
  if (!path) return null;
  const pathname = path.split(/[?#]/)[0];
  return (
    APPLICATION_ROLES.find(
      (role) => pathname === APPLICATIONS[role].path || pathname.startsWith(`${APPLICATIONS[role].path}/`),
    ) ?? null
  );
}

export type ApplicationFocus = {
  /** What the account is here for: the portal is written around this application. */
  primary: ApplicationRole;
  /** The applications to show: the primary one first, then any others the account has started. */
  shown: ApplicationRole[];
  /** Support roles the account could also apply for, kept collapsed. Never the hacker application. */
  more: RoleType[];
};

/**
 * `signupRole` is what the account chose when it was created. Accounts from before that was
 * recorded are read from what they have started: a hacker unless they only began support-role
 * applications.
 */
export function applicationFocus(
  signupRole: unknown,
  applications: readonly { role: ApplicationRole; status: "not_started" | "draft" | "submitted" }[],
): ApplicationFocus {
  const started = APPLICATION_ROLES.filter((role) =>
    applications.some((application) => application.role === role && application.status !== "not_started"),
  );
  const primary: ApplicationRole = isApplicationRole(signupRole)
    ? signupRole
    : started.length === 0 || started.includes("hacker")
      ? "hacker"
      : started[0];
  const shown = [primary, ...started.filter((role) => role !== primary)];
  return { primary, shown, more: ROLE_TYPES.filter((role) => !shown.includes(role)) };
}
