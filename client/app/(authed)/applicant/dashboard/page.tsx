import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import DraftOverview from "@/components/application/DraftOverview";
import { ApplicationsList } from "@/components/portal/applications";
import { DeadlineBlock, EventCard, HelpBlock, MissionTracker } from "@/components/portal/overview";
import { PageHeading, PortalPage } from "@/components/portal/PortalPage";
import { applicationsOpen, roleApplicationsOpen } from "@/lib/application/config";
import { requireRole } from "@/lib/auth/dal";
import { getMyHackerApplication } from "@/lib/data/hackerApplication";
import { getMyHackerDraft } from "@/lib/data/hackerDraft";
import { getApplicationSummaries } from "@/lib/data/roleApplications";

/** The hacker application is in and waiting for a decision. */
function Submitted({ children }: { children: ReactNode }) {
  return (
    <PortalPage>
      <PageHeading title="Overview">Your application is in. We’ll email you when your status changes.</PageHeading>
      <DeadlineBlock
        note="Application received. You can view what you submitted at any time; answers can’t be changed."
        action={{ href: "/applicant/application", label: "View my application" }}
      />
      {children}
      <MissionTracker current={2} />
      <EventCard />
      <HelpBlock />
    </PortalPage>
  );
}

export default async function ApplicantDashboard() {
  const user = await requireRole(["admin", "applicant"]);
  if (!user) redirect("/login");
  const [application, rows] = await Promise.all([getMyHackerApplication(), getApplicationSummaries(user.id)]);

  // Every application (hacker, mentor, volunteer, judge) with its state; submitted ones can be
  // dragged into the applicant's order of preference.
  const applications = (
    <ApplicationsList
      rankable={roleApplicationsOpen()}
      rows={rows.map(({ role, status, rank, questionsLeft }) => ({ role, status, rank, questionsLeft }))}
    />
  );

  if (application) return <Submitted>{applications}</Submitted>;
  const accountDraft = await getMyHackerDraft();

  return (
    <PortalPage>
      <DraftOverview userId={user.id} accountDraft={accountDraft} closed={!applicationsOpen()}>
        {applications}
      </DraftOverview>
    </PortalPage>
  );
}
