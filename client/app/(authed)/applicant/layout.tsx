import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/dal";
import Sidebar from "@/components/portal/Sidebar";
import { SpaceBackdrop } from "@/components/portal/ui";
import { getApplicationSummaries } from "@/lib/data/roleApplications";

// The applicant portal shell: nebula backdrop, sidebar (a top bar below `md`), page content. One
// portal for every applicant; the sidebar lists the hacker, mentor, volunteer and judge
// applications with the state of each.
export default async function ApplicantLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await requireRole(["admin", "applicant"]);
  const applications = user ? await getApplicationSummaries(user.id) : undefined;

  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col text-tn-ink md:flex-row md:items-start">
      <SpaceBackdrop />
      <Sidebar applications={applications?.map(({ role, status }) => ({ role, status }))} />
      <main className="w-full min-w-0 flex-1">{children}</main>
    </div>
  );
}
