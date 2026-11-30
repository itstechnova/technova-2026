import { redirect } from "next/navigation";
import RoleApplicationForm from "@/components/application/RoleApplicationForm";
import { SubmittedApplication, SubmittedConfirmation } from "@/components/application/SubmittedApplication";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import { roleApplicationsOpen } from "@/lib/application/config";
import { requireRole } from "@/lib/auth/dal";
import {
  getRoleDraft,
  getRoleProfileAnswers,
  getSubmittedRoleAnswers,
} from "@/lib/data/roleApplications";

/** Loads everything one role form needs, then renders it (Figma "08 · … v2", frames 02–04). */
export async function RoleApplicationPage({
  role,
  justSubmitted = false,
}: {
  role: RoleType;
  /** `?submitted=1`: the form just submitted, so thank them once (as the hacker application does). */
  justSubmitted?: boolean;
}) {
  const user = await requireRole(["admin", "applicant"]);
  if (!user) redirect("/login");
  const { form } = ROLES[role];

  const [profile, submitted, draft] = await Promise.all([
    getRoleProfileAnswers(user.id, form),
    getSubmittedRoleAnswers(user.id, role),
    getRoleDraft(user.id, role),
  ]);

  // Submitted: the same read-only page as the hacker application. Profile answers are the account's current ones.
  if (submitted) {
    if (justSubmitted) return <SubmittedConfirmation applicationPath={ROLES[role].path} />;
    return (
      <SubmittedApplication
        label={`${ROLES[role].name} application`}
        form={form}
        answers={{ ...profile, ...submitted.answers }}
        submittedAt={submitted.submittedAt}
      />
    );
  }

  // The account's own email is the starting answer for "Email".
  const accountDefaults = user.email ? { contact_email: user.email } : {};

  return (
    <RoleApplicationForm
      key={role}
      role={role}
      userId={user.id}
      initialAnswers={{
        ...accountDefaults,
        ...profile,
        ...draft,
      }}
      closed={!roleApplicationsOpen()}
    />
  );
}
