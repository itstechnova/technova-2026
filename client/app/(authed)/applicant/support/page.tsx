import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HackerWarning } from "@/components/application/HackerWarning";
import { EventCard, HelpBlock, MissionTracker, type MissionStep } from "@/components/portal/overview";
import { PageHeading, PortalPage } from "@/components/portal/PortalPage";
import { ApplicationsList, RoleDeadlineCard } from "@/components/portal/support";
import { heading } from "@/components/portal/ui";
import { ROLES, isRoleType, type RoleType } from "@/lib/application/applicationTypes";
import { EVENT_DATES_SHORT_LABEL, roleApplicationsOpen } from "@/lib/application/config";
import { formatAnswer } from "@/lib/application/format";
import type { Question } from "@/lib/application/types";
import { requireRole } from "@/lib/auth/dal";
import {
  getRoleDraft,
  getRoleProfileAnswers,
  getRoleSummaries,
  getSubmittedRoleAnswers,
  hasHackerApplication,
  type RoleSummary,
} from "@/lib/data/roleApplications";

// The support portal's Overview (Figma "08 · … v2 / 05 · Role portal · several applications"):
// the deadline, every role application with its state and the applicant's order of preference,
// where they are on the way to the event, and what they told us for their first choice.

export const metadata: Metadata = { title: "Support portal · TechNova" };

const MISSION: MissionStep[] = [
  { name: "Apply", note: "By Dec 11" },
  { name: "Review", note: "After Dec 11" },
  { name: "Decision", note: "By email" },
  { name: "Onboarding", note: "Session or recording" },
  { name: "Event", note: EVENT_DATES_SHORT_LABEL },
];

// "What you told us", per role (Figma "Portal by role"): the answers organizers place people by.
const SUMMARY: Record<RoleType, { label: string; question: string }[]> = {
  mentor: [
    { label: "In person in Waterloo", question: "in_person_waterloo" },
    { label: "Mentoring areas", question: "mentoring_areas" },
    { label: "Unavailable", question: "unavailable_times" },
    { label: "Volunteer if not chosen", question: "volunteer_if_not_chosen" },
    { label: "Onboarding", question: "onboarding_session" },
  ],
  volunteer: [
    { label: "In person in Waterloo", question: "in_person_waterloo" },
    { label: "Helping with", question: "interested_areas" },
    { label: "Unavailable", question: "unavailable_times" },
    { label: "Onboarding", question: "onboarding_session" },
  ],
  judge: [
    { label: "Sunday, Jan 24 in Waterloo", question: "in_person" },
    { label: "Judging areas", question: "judging_areas" },
    { label: "Conflict of interest", question: "conflict_of_interest" },
    { label: "Briefing session", question: "briefing_session" },
  ],
};

// "After you're accepted": locked until then (note 9). Judges have no shifts (note "Judge").
const AFTER_ACCEPTED: Record<RoleType, { title: string; note: string }[]> = {
  mentor: [
    { title: "Your shifts", note: "Built from the availability you gave us." },
    { title: "Onboarding session", note: "Date, link and recording appear here." },
    { title: "Mentor guide", note: "How the help queue works, and who to ask." },
  ],
  volunteer: [
    { title: "Your shifts", note: "Assignments by area, built from your availability." },
    { title: "Onboarding session", note: "Date, link and recording appear here." },
    { title: "Volunteer handbook", note: "What each area does, and who to ask." },
  ],
  judge: [
    { title: "Judging day", note: "Sunday, Jan 24, 10 a.m.–4 p.m. Your schedule appears here." },
    { title: "Briefing session", note: "Date, link and recording appear here." },
    { title: "Judging guide", note: "Criteria, rubric and how judging works." },
  ],
};

/** The first application they would want to carry on with, for the deadline card's button. */
function nextAction(rows: RoleSummary[]) {
  const draft = rows.find((row) => row.status === "draft");
  if (draft) return { href: ROLES[draft.role].path, label: `Continue ${ROLES[draft.role].name.toLowerCase()} application` };
  if (rows.some((row) => row.status === "submitted")) return undefined;
  return { href: ROLES.mentor.path, label: "Start an application" };
}

async function WhatYouToldUs({ userId, role }: { userId: string; role: RoleType }) {
  const { form, name } = ROLES[role];
  const [profile, submitted, draft] = await Promise.all([
    getRoleProfileAnswers(userId, form),
    getSubmittedRoleAnswers(userId, role),
    getRoleDraft(userId, role),
  ]);
  const answers = { ...profile, ...(submitted?.answers ?? draft) };
  const questions = new Map<string, Question>(
    form.flatMap((section) => section.questions).map((question) => [question.id, question])
  );

  return (
    <section aria-labelledby="what-you-told-us" className="flex min-w-0 flex-col">
      <h2 id="what-you-told-us" className="pb-2 text-sm text-tn-muted">
        What you told us · {name.toLowerCase()}
      </h2>
      <dl className="flex flex-col">
        {SUMMARY[role].map(({ label, question }) => {
          const definition = questions.get(question);
          if (!definition) return null;
          return (
            <div key={question} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-tn-line/70 py-3">
              <dt className="text-base text-tn-muted">{label}</dt>
              <dd className="text-right text-base font-semibold text-tn-ink">{formatAnswer(definition, answers[question])}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export default async function SupportOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireRole(["admin", "applicant"]);
  if (!user) redirect("/login");

  const [rows, hackerOnFile, { submitted }] = await Promise.all([
    getRoleSummaries(user.id),
    hasHackerApplication(user.id),
    searchParams,
  ]);
  const open = roleApplicationsOpen();
  const first = rows.find((row) => row.status !== "not_started");
  const anySubmitted = rows.some((row) => row.status === "submitted");
  const justSubmitted = isRoleType(submitted) ? ROLES[submitted] : null;

  return (
    <PortalPage>
      <PageHeading title="Overview">
        {anySubmitted
          ? "Thanks for applying. We’ll email you when there’s a decision."
          : "Mentor, volunteer or judge at TechNova. Apply to one, two or all three."}
      </PageHeading>

      {justSubmitted && (
        <p role="status" className="max-w-[1100px] rounded-xl border border-tn-cyan/60 bg-tn-surface px-5 py-4 text-base leading-[1.45] text-tn-ink">
          Your {justSubmitted.name.toLowerCase()} application is in. You can change your answers until applications close.
        </p>
      )}
      {justSubmitted && hackerOnFile && <HackerWarning submitted />}

      <RoleDeadlineCard action={open ? nextAction(rows) : undefined} />
      <ApplicationsList
        editable={open}
        rows={rows.map(({ role, status, rank, questionsLeft }) => ({ role, status, rank, questionsLeft }))}
      />

      {first && (
        <MissionTracker
          title={`Your mission · ${ROLES[first.role].name.toLowerCase()}`}
          steps={MISSION}
          current={anySubmitted ? 1 : 0}
        />
      )}

      <div className="grid max-w-[1100px] gap-8 border-t border-tn-line/70 pt-6 lg:grid-cols-2">
        {first ? <WhatYouToldUs userId={user.id} role={first.role} /> : <HelpBlock />}
        <EventCard />
      </div>

      {first && (
        <section aria-labelledby="after-accepted" className="flex max-w-[1100px] flex-col gap-5 border-t border-tn-line/70 pt-6">
          <h2 id="after-accepted" className={`${heading} text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-[1.2]`}>
            After you’re accepted
          </h2>
          <ul className="grid gap-6 sm:grid-cols-3">
            {AFTER_ACCEPTED[first.role].map(({ title, note }) => (
              <li key={title} className="flex flex-col gap-1.5 text-tn-muted/70">
                <p className="flex items-center gap-2.5">
                  <span className={`${heading} text-xl`}>{title}</span>
                  <span className="rounded border border-tn-line px-1.5 pt-1 pb-[3px] text-[10px] leading-none font-semibold tracking-[0.12em] uppercase">
                    Soon<span className="sr-only">: unlocks when you’re accepted</span>
                  </span>
                </p>
                <p className="text-base leading-[1.45]">{note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PortalPage>
  );
}
