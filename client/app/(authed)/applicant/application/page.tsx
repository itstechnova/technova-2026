import { redirect } from "next/navigation";
import { Suspense } from "react";
import ApplicationForm from "@/components/application/ApplicationForm";
import { SubmittedApplication, SubmittedConfirmation } from "@/components/application/SubmittedApplication";
import { applicationsOpen } from "@/lib/application/config";
import { hackerForm } from "@/lib/application/forms/hacker";
import type { Answers } from "@/lib/application/types";
import { requireRole } from "@/lib/auth/dal";
import { getMyHackerApplication } from "@/lib/data/hackerApplication";
import { getMyHackerDraft } from "@/lib/data/hackerDraft";
import { getProfileAnswers, getResumePath } from "@/lib/data/profile";

/** What the account already knows, offered as starting answers: email and first/last name. */
function accountAnswers(email: string | undefined, fullName: unknown): Answers {
  const [firstName = "", ...rest] = typeof fullName === "string" ? fullName.trim().split(/\s+/) : [];
  const answers: Answers = {};
  if (email) answers.contact_email = email;
  if (firstName) answers.first_name = firstName;
  if (rest.length > 0) answers.last_name = rest.join(" ");
  return answers;
}

export default async function ApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireRole(["admin", "applicant"]);
  if (!user) redirect("/login");
  const application = await getMyHackerApplication();

  if (application) {
    const { submitted } = await searchParams;
    return submitted ? (
      <SubmittedConfirmation applicationPath="/applicant/application" />
    ) : (
      <SubmittedApplication
        label="Hacker application"
        form={hackerForm}
        answers={application.answers}
        submittedAt={application.submittedAt}
      />
    );
  }

  const [accountDraft, profile, resumePath] = await Promise.all([
    getMyHackerDraft(),
    getProfileAnswers(user.id),
    getResumePath(user.id),
  ]);

  return (
    // ApplicationForm reads the step from the URL with useSearchParams.
    <Suspense fallback={null}>
      <ApplicationForm
        userId={user.id}
        prefill={accountAnswers(user.email, user.user_metadata?.full_name)}
        profile={profile}
        resumePath={resumePath}
        accountDraft={accountDraft}
        closed={!applicationsOpen(new Date(), user.id)}
      />
    </Suspense>
  );
}
