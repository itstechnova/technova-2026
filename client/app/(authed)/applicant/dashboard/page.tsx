import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import DraftOverview from "@/components/application/DraftOverview";
import { ApplicationsList } from "@/components/portal/applications";
import { MoreRoles } from "@/components/portal/MoreRoles";
import { DeadlineBlock, EventCard, HelpBlock, MissionTracker } from "@/components/portal/overview";
import { PageHeading, PortalPage } from "@/components/portal/PortalPage";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import {
  EVENT_DATES_SHORT_LABEL,
  ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  applicationsOpen,
  roleApplicationsOpen,
} from "@/lib/application/config";
import { SIGNUP_ROLE_KEY, applicationFocus } from "@/lib/application/focus";
import { requireRole } from "@/lib/auth/dal";
import { getMyHackerApplication } from "@/lib/data/hackerApplication";
import { getMyHackerDraft } from "@/lib/data/hackerDraft";
import { getApplicationSummaries, type ApplicationSummary } from "@/lib/data/roleApplications";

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

const ROLE_CLOSE_DAY = ROLE_APPLICATIONS_CLOSE_DATE_LABEL.replace(/, \d{4}$/, "");

/**
 * The Overview of an account that is here to mentor, volunteer or judge: written around that
 * application, with its own deadline. Nothing about hacking.
 */
function RoleOverview({
  role,
  summary,
  children,
}: {
  role: RoleType;
  summary: ApplicationSummary | undefined;
  /** "Your applications" (when there are several) and the other roles they could add. */
  children: ReactNode;
}) {
  const { name, path } = ROLES[role];
  const lower = name.toLowerCase();
  const status = summary?.status ?? "not_started";
  const left = summary?.questionsLeft ?? 0;
  const open = roleApplicationsOpen();

  const subtitle =
    status === "submitted"
      ? `Your ${lower} application is in. We’ll email you when your status changes.`
      : open
        ? `Finish your ${lower} application before the deadline.`
        : "Applications are closed.";
  const note =
    status === "submitted"
      ? "Application received. You can view what you submitted at any time; answers can’t be changed."
      : !open
        ? "The deadline to apply has passed, so new applications can no longer be submitted."
        : status === "draft"
          ? left > 0
            ? `Your draft is saved. ${left} required ${left === 1 ? "question" : "questions"} left before you can submit.`
            : "Your draft is saved and ready to submit. It has not been submitted."
          : "You haven’t started yet. Your answers are saved as you go, so you can finish later.";
  const action =
    status === "submitted"
      ? { href: path, label: "View my application" }
      : !open
        ? undefined
        : { href: path, label: status === "draft" ? "Continue application" : "Start application" };

  return (
    <PortalPage>
      <PageHeading title="Overview">{subtitle}</PageHeading>
      <DeadlineBlock kind="roles" subject={`${name} applications`} note={note} action={action} />
      {children}
      <MissionTracker
        current={status === "submitted" ? 2 : 1}
        steps={[
          { name: "Create account", note: "Done" },
          { name: "Apply", note: `By ${ROLE_CLOSE_DAY}` },
          { name: "Review", note: `After ${ROLE_CLOSE_DAY}` },
          { name: "Decision", note: "By email" },
          { name: name, note: EVENT_DATES_SHORT_LABEL },
        ]}
      />
      <EventCard />
      <HelpBlock />
    </PortalPage>
  );
}

export default async function ApplicantDashboard() {
  const user = await requireRole(["admin", "applicant"]);
  if (!user) redirect("/login");
  const summaries = await getApplicationSummaries(user.id);
  // What this account is here for (lib/application/focus.ts): the role it signed up as, plus any
  // other application it has started.
  const focus = applicationFocus(user.user_metadata?.[SIGNUP_ROLE_KEY], summaries);
  const rows = summaries.filter(({ role }) => focus.shown.includes(role));
  const hacker = focus.shown.includes("hacker");

  const applications = (
    <>
      {/* With one application the page above is already about it; several can be ranked. */}
      {rows.length > 1 && (
        <ApplicationsList
          rankable={roleApplicationsOpen()}
          rows={rows.map(({ role, status, rank, questionsLeft }) => ({ role, status, rank, questionsLeft }))}
        />
      )}
      <MoreRoles roles={focus.more} title={hacker ? "Other ways to take part" : "Apply for another role"} />
    </>
  );

  // Here to mentor, volunteer or judge, and hasn't started a hacker application.
  if (focus.primary !== "hacker" && !hacker) {
    return (
      <RoleOverview role={focus.primary} summary={summaries.find(({ role }) => role === focus.primary)}>
        {applications}
      </RoleOverview>
    );
  }

  const application = await getMyHackerApplication();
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
