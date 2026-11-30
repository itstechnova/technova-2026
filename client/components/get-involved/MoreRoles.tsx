import { HackerDoor } from "@/components/get-involved/deadline";
import { SectionHeading, wrap } from "@/components/landing/shared";

// "Want to do more than one?" (Figma 236:598): applying to several roles, what happens next, and
// the way back to the hacker application.

const link =
  "rounded-sm underline decoration-from-font underline-offset-4 hover:text-tn-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function MoreRoles() {
  return (
    <section className={`${wrap} flex flex-col gap-6 pt-6 pb-12 lg:pt-8`}>
      <SectionHeading title="Want to do more than one?" />

      <div className="scroll-in flex max-w-[66rem] flex-col gap-5 text-pretty">
        <p className="text-lg leading-[1.45] text-tn-muted sm:text-[21px]">
          Go for it. Apply to any mix of volunteer, mentor and judge from the same account and tell us your order of
          preference. You can also put your hand up to host or assist a workshop, speak on a panel, review resumes or
          lead a community activity.
        </p>
        <p className="text-[17px] leading-[1.45] sm:text-[19px]">
          We hand-review all applications, match skills and availability to what the event needs, and email you about
          onboarding.
        </p>
      </div>

      <hr className="mt-4 border-tn-line" />

      <HackerDoor />

      <p className="text-base leading-[1.45] sm:text-lg">
        Everyone at TechNova, including volunteers, mentors and judges, follows the{" "}
        <a href="https://mlh.io/code-of-conduct" target="_blank" rel="noopener noreferrer" className={link}>
          MLH Code of Conduct
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        .
      </p>
    </section>
  );
}
