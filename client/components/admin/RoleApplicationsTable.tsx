'use client';

import type { TableColumn } from "@/components/admin/Table";
import { Badge } from "@/components/ui/badge";
import { avatarColor, displayName, initials } from "@/components/admin/avatar";
import {
  ApplicationsReviewTable,
  type AcceptanceStatus,
  type ApplicationDetailSection,
  type ApplicationFieldConfig,
  type ReviewApplicationBase,
} from "@/components/admin/ApplicationsReviewTable";
import { setApplicationScore, setApplicationStatus } from "@/app/(authed)/admin/reviewActions";
import { ROLES, type ApplicationRole } from "@/lib/application/applicationTypes";
import { hackerForm } from "@/lib/application/forms/hacker";
import { formatAnswer } from "@/lib/application/format";
import type { Answers, Form } from "@/lib/application/types";
import { isVisible } from "@/lib/application/validate";
import { STATUS_STYLES, type ReviewStatus } from "@/lib/applicationReview";
import type { ReviewRow } from "@/lib/data/reviewApplications";
import { cn } from "@/lib/utils";

// The admin review table for one kind of application. The drawer is built from the application's
// own form config, so it always shows the questions applicants were actually asked.

interface ReviewApplication extends ReviewApplicationBase {
  answers: Answers;
  resumeUrl: string | null;
}

type RoleView = {
  form: Form;
  /** "Hacker", "Mentor", ... */
  name: string;
  /** Answers shown at the top of the drawer (question id → short label), besides email, submitted and resume. */
  summary: [id: string, label: string][];
};

const VIEWS: Record<ApplicationRole, RoleView> = {
  hacker: {
    form: hackerForm,
    name: "Hacker",
    summary: [
      ["contact_email", "Contact Email"],
      ["school", "School"],
      ["level_of_study", "Level of Study"],
      ["major", "Program"],
      ["graduation_year", "Graduation Year"],
      ["country_of_residence", "Country"],
      ["age", "Age"],
    ],
  },
  mentor: {
    form: ROLES.mentor.form,
    name: "Mentor",
    summary: [
      ["contact_email", "Contact Email"],
      ["mentor_type", "Mentor Type"],
      ["hackathon_experience", "Hackathon Experience"],
      ["in_person", "In Person"],
      ["onboarding_session", "Onboarding Session"],
      ["tech_stacks", "Tech Stacks"],
    ],
  },
  volunteer: {
    form: ROLES.volunteer.form,
    name: "Volunteer",
    summary: [
      ["contact_email", "Contact Email"],
      ["age", "Age"],
      ["hackathon_experience", "Attended a Hackathon"],
      ["in_person", "In Person"],
      ["onboarding_session", "Onboarding Session"],
    ],
  },
  judge: {
    form: ROLES.judge.form,
    name: "Judge",
    summary: [
      ["contact_email", "Contact Email"],
      ["role_and_organization", "Role & Organization"],
      ["judging_experience", "Judged Before"],
      ["in_person", "In Person"],
      ["briefing_session", "Briefing Session"],
    ],
  },
};

const STATUS_LABEL: Record<ReviewStatus, AcceptanceStatus> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  waitlisted: "Waitlisted",
};

const STATUS_VALUE: Record<AcceptanceStatus, ReviewStatus> = {
  Pending: "pending",
  Accepted: "accepted",
  Rejected: "rejected",
  Waitlisted: "waitlisted",
};

// A fixed time zone, so the server render and the browser agree.
const DATE_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatDate(iso: string): string {
  const date = new Date(iso);
  return iso === "" || Number.isNaN(date.getTime()) ? "—" : DATE_FORMAT.format(date);
}

function toApplication(row: ReviewRow): ReviewApplication {
  return {
    id: row.id,
    name: displayName(row.firstName, row.lastName),
    email: row.email,
    applicationDate: row.submittedAt ?? "",
    acceptanceStatus: STATUS_LABEL[row.status],
    initials: initials(row.firstName, row.lastName),
    avatarColor: avatarColor(row.id),
    score: row.score ?? 0,
    answers: row.answers,
    resumeUrl: row.resumeUrl,
  };
}

/** Every section of the form, with the questions this applicant was shown. */
function detailSectionsFor(form: Form) {
  return (application: ReviewApplication): ApplicationDetailSection[] =>
    form
      .map((section) => ({
        title: section.title,
        prompts: section.questions
          .filter((question) => question.type !== "file" && isVisible(question, application.answers))
          .map((question) => ({
            question: question.prompt,
            // formatAnswer reads a missing consent as "Not agreed"; here it means no answer was
            // stored (rows from before the form existed), so say that instead.
            answer:
              question.type === "consent" && application.answers[question.id] === undefined
                ? "—"
                : formatAnswer(question, application.answers[question.id]),
          })),
      }))
      .filter((section) => section.prompts.length > 0);
}

/** The top of the drawer: who, when, the role's summary answers and the resume. */
function fieldsFor({ form, summary }: RoleView): ApplicationFieldConfig<ReviewApplication>[] {
  const questions = new Map(form.flatMap((section) => section.questions).map((q) => [q.id, q]));
  const answerFields = summary.flatMap(([id, label]): ApplicationFieldConfig<ReviewApplication>[] => {
    const question = questions.get(id);
    if (!question) return [];
    return [
      {
        label,
        // "School: Other" is only useful with the name they typed in.
        value: (a) =>
          id === "school" && a.answers.school_other
            ? String(a.answers.school_other)
            : formatAnswer(question, a.answers[id]),
      },
    ];
  });

  return [
    { label: "Account Email", value: (a) => a.email || "—" },
    { label: "Submitted", value: (a) => formatDate(a.applicationDate) },
    ...answerFields,
    {
      label: "Resume",
      value: (a) => (a.resumeUrl ? "Open resume" : a.answers.resume_path ? "Link unavailable" : "None"),
      href: (a) => a.resumeUrl ?? undefined,
    },
  ];
}

const SEARCH_KEYS: (keyof ReviewApplication)[] = ["name", "email"];

const COLUMNS: TableColumn<ReviewApplication>[] = [
  {
    key: "name",
    header: "Name",
    render: (a) => (
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
          style={{ background: a.avatarColor }}
        >
          {a.initials}
        </span>
        <span className="font-medium text-foreground">{a.name}</span>
      </div>
    ),
  },
  {
    key: "email",
    header: "Email",
    render: (a) => <span className="font-mono text-xs text-muted-foreground">{a.email}</span>,
  },
  {
    key: "applicationDate",
    header: "Applied",
    accessor: (a) => formatDate(a.applicationDate),
  },
  {
    key: "acceptanceStatus",
    header: "Status",
    align: "center",
    render: (a) => (
      <Badge variant="outline" className={cn("text-xs font-medium", STATUS_STYLES[a.acceptanceStatus])}>
        {a.acceptanceStatus}
      </Badge>
    ),
  },
  {
    key: "score",
    header: "Score",
    align: "center",
    accessor: (a) => (a.score > 0 ? a.score : "—"),
  },
];

export function RoleApplicationsTable({
  role,
  rows,
  decisionsEnabled,
}: {
  role: ApplicationRole;
  rows: ReviewRow[];
  decisionsEnabled: boolean;
}) {
  const view = VIEWS[role];
  return (
    <ApplicationsReviewTable<ReviewApplication>
      title={`${view.name} Applications`}
      applications={rows.map(toApplication)}
      columns={COLUMNS}
      searchKeys={SEARCH_KEYS}
      searchPlaceholder="Filter by name or email..."
      emptyMessage={`No ${view.name.toLowerCase()} applications match your search.`}
      acceptButtonLabel={`Accept as ${view.name}`}
      fields={fieldsFor(view)}
      detailSections={detailSectionsFor(view.form)}
      onSaveStatus={(id, status) => setApplicationStatus(role, id, STATUS_VALUE[status])}
      onSaveScore={(id, score) => setApplicationScore(role, id, score)}
      decisionsEnabled={decisionsEnabled}
    />
  );
}
