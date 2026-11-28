import { heading } from "@/components/portal/ui";
import { SUPPORT_EMAIL } from "@/lib/application/config";

// Figma "Warning / hacker application on file" (note 10): shown on every role form, and after
// submitting, when the account has a submitted hacker application. It can't be dismissed.
// There is no self-serve withdraw yet, so the link asks organizers to withdraw it.

const WITHDRAW_HREF = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Withdraw my hacker application")}`;

export function HackerWarning({ submitted = false }: { submitted?: boolean }) {
  return (
    <div
      role="note"
      aria-labelledby="hacker-warning-title"
      className="flex max-w-[820px] gap-4 rounded-xl bg-tn-yellow px-5 py-4 text-tn-bg sm:px-6"
    >
      <span
        aria-hidden
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-tn-bg text-base font-bold text-tn-yellow"
      >
        !
      </span>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p id="hacker-warning-title" className={`${heading} text-xl leading-[1.25] text-tn-bg`}>
          You&apos;ve already applied as a hacker.
        </p>
        <p className="text-base leading-[1.45]">
          {submitted
            ? "We've kept your answers, but this application won't be considered while your hacker application stands. "
            : "Hackers will not be considered for mentor, volunteer or judge roles. You can still fill this in and we'll keep your answers, but it won't be reviewed while your hacker application stands. "}
          To be considered, withdraw your hacker application first.
        </p>
        <a
          href={WITHDRAW_HREF}
          className="w-fit text-base font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tn-bg"
        >
          Withdraw my hacker application
        </a>
      </div>
    </div>
  );
}
