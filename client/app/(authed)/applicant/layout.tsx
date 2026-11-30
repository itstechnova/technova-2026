import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/dal";
import Sidebar from "@/components/portal/Sidebar";
import { SpaceBackdrop } from "@/components/portal/ui";
import { SIGNUP_ROLE_KEY, applicationFocus } from "@/lib/application/focus";
import { getApplicationSummaries } from "@/lib/data/roleApplications";

// The applicant portal shell: nebula backdrop, sidebar (a top bar below `md`), page content. One
// portal for every applicant; the sidebar lists the applications this account is here for
// (lib/application/focus.ts) with the state of each.
export default async function ApplicantLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await requireRole(["admin", "applicant"]);
  const summaries = user ? await getApplicationSummaries(user.id) : [];
  const focus = applicationFocus(user?.user_metadata?.[SIGNUP_ROLE_KEY], summaries);
  const applications = focus.shown.map((role) => ({
    role,
    status: summaries.find((summary) => summary.role === role)?.status ?? ("not_started" as const),
  }));

  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col text-tn-ink md:flex-row md:items-start">
      <SpaceBackdrop />
      <Sidebar applications={applications} more={focus.more} />
      <main className="w-full min-w-0 flex-1">{children}</main>
    </div>
  );
}
