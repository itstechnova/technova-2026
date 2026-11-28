import { redirect } from "next/navigation";
import RoleApplicationForm from "@/components/application/RoleApplicationForm";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import { roleApplicationsOpen } from "@/lib/application/config";
import { requireRole } from "@/lib/auth/dal";
import {
  getRoleDraft,
  getRoleProfileAnswers,
  getSubmittedRoleAnswers,
  hasHackerApplication,
} from "@/lib/data/roleApplications";

/** Loads everything one role form needs, then renders it (Figma "08 · … v2", frames 02–04). */
export async function RoleApplicationPage({ role }: { role: RoleType }) {
  const user = await requireRole(["admin", "applicant"]);
  if (!user) redirect("/login");
  const { form } = ROLES[role];

  const [profile, submitted, draft, hackerOnFile] = await Promise.all([
    getRoleProfileAnswers(user.id, form),
    getSubmittedRoleAnswers(user.id, role),
    getRoleDraft(user.id, role),
    hasHackerApplication(user.id),
  ]);

  // The account's own email is the starting answer for "Email".
  const accountDefaults = user.email ? { contact_email: user.email } : {};

  return (
    <RoleApplicationForm
      key={role}
      role={role}
      initialAnswers={{ ...accountDefaults, ...profile, ...submitted?.answers, ...draft }}
      submitted={submitted !== null}
      submittedAt={submitted?.submittedAt ?? null}
      closed={!roleApplicationsOpen()}
      hackerOnFile={hackerOnFile}
    />
  );
}
