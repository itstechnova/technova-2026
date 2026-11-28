import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/dal";
import Sidebar from "@/components/portal/Sidebar";
import { SpaceBackdrop } from "@/components/portal/ui";
import { getRoleSummaries } from "@/lib/data/roleApplications";
import { getTrack } from "@/lib/data/track";

// The participant portal shell: nebula backdrop, sidebar (a top bar below `md`), page content.
// Hackers get the hacker dashboard's rail; mentors, volunteers and judges the support portal's,
// with the state of each of their role applications.
export default async function ApplicantLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await requireRole(["admin", "applicant"]);
  const track = user ? await getTrack(user) : "hacker";
  const roles = user && track === "support" ? await getRoleSummaries(user.id) : undefined;

  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col text-tn-ink md:flex-row md:items-start">
      <SpaceBackdrop />
      <Sidebar track={track} roles={roles?.map(({ role, status }) => ({ role, status }))} />
      <main className="w-full min-w-0 flex-1">{children}</main>
    </div>
  );
}
