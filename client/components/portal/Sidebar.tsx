"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { APPLICATIONS, APPLICATION_ROLES, type ApplicationRole } from "@/lib/application/applicationTypes";
import {
  APPLICATIONS_CLOSE_DAY_LABEL,
  ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  ROLE_APPLICATIONS_CLOSE_TIME_LABEL,
} from "@/lib/application/config";
import { BrandLockup } from "@/components/portal/ui";

// The applicant portal's navigation (Figma "Sidebar / hacker dashboard", 240px). From `md` up it is a
// flush rail pinned to the viewport with one hairline on its right: brand and deadline on top, the
// links scrolling if the window is short, and "Back to website" / "Sign out" at the bottom of the rail. On phones it is a top bar whose menu
// button reveals the same links.

// One portal for every applicant: "My applications" lists the hacker, mentor, volunteer and judge
// applications with each one's state (Figma "08 · … v2"). Switching application is following one.

type NavItem = { label: string; href?: string; applications?: true };

export type SidebarApplication = { role: ApplicationRole; status: "not_started" | "draft" | "submitted" };

// Items without an `href` are pages that don't exist yet: shown, but not links.
const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/applicant/dashboard" },
  { label: "My applications", applications: true },
  { label: "My schedule" },
  { label: "Resources" },
  { label: "Profile & settings", href: "/applicant/profile" },
  { label: "Help & support", href: "/applicant/help" },
];

const STATUS_LABEL: Record<SidebarApplication["status"], string> = {
  not_started: "Not started",
  draft: "Draft",
  submitted: "✓ Submitted",
};

// Labels line up with the logo; the current page is marked by a cyan bar and a small indent.
const navItem = "flex min-h-11 items-center py-2.5 text-base leading-[1.35] whitespace-nowrap 2xl:text-[17px]";
const footerLink =
  "flex min-h-10 cursor-pointer items-center text-base leading-[1.35] font-semibold text-tn-muted transition hover:text-tn-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tn-cyan";

/** Both deadlines: hackers close a week before mentors, volunteers and judges. */
function Deadline() {
  return (
    <div className="flex flex-col gap-1.5 leading-none">
      <p className="text-xs tracking-wide text-tn-muted uppercase">Applications close</p>
      <p className="text-sm leading-[1.35] text-tn-ink">
        <span className="font-semibold">Hackers</span> · {APPLICATIONS_CLOSE_DAY_LABEL}
        <br />
        <span className="font-semibold">Mentors, volunteers, judges</span> · {ROLE_APPLICATIONS_CLOSE_DATE_LABEL.replace(/, \d{4}$/, "")}
      </p>
      <p className="text-sm text-tn-muted">{ROLE_APPLICATIONS_CLOSE_TIME_LABEL}</p>
    </div>
  );
}

const isOn = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);

/** Hacker / Mentor / Volunteer / Judge under "My applications": a dot, the name and the state. */
function ApplicationLinks({
  applications,
  pathname,
  onNavigate,
}: {
  applications: SidebarApplication[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <ul className="mt-1 flex flex-col gap-1.5">
      {applications.map(({ role, status }) => {
        const { name, path, dotClass } = APPLICATIONS[role];
        const active = isOn(pathname, path);
        const editing = active && status !== "submitted";
        return (
          <li key={role}>
            <Link
              href={path}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={`flex min-h-11 items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-tn-cyan ${
                active ? "border-tn-cyan/80 bg-white/5" : "border-transparent hover:bg-white/5"
              }`}
            >
              <span aria-hidden className={`size-5 shrink-0 rounded-full ${dotClass} opacity-90`} />
              <span className="flex min-w-0 flex-col leading-[1.2]">
                <span className="text-[15px] font-semibold text-tn-ink">{name}</span>
                <span className="text-xs text-tn-muted">{editing ? "Editing now" : STATUS_LABEL[status]}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NavLinks({
  applications,
  pathname,
  onNavigate,
}: {
  applications: SidebarApplication[];
  pathname: string;
  onNavigate: () => void;
}) {
  const onApplication = applications.some(({ role }) => isOn(pathname, APPLICATIONS[role].path));
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ label, href, applications: showsApplications }) => {
        if (showsApplications) {
          return (
            <li key={label}>
              <span
                className={`${navItem} ${
                  onApplication ? "border-l-[3px] border-tn-cyan pl-3.5 font-bold text-tn-cyan" : "font-semibold text-tn-muted"
                }`}
              >
                {label}
              </span>
              <ApplicationLinks applications={applications} pathname={pathname} onNavigate={onNavigate} />
            </li>
          );
        }
        if (!href) {
          return (
            <li key={label}>
              <span
                aria-disabled="true"
                className={`${navItem} cursor-not-allowed justify-between gap-2 font-semibold text-tn-muted/50`}
              >
                {label}
                <span className="rounded border border-tn-line px-1.5 pt-1 pb-[3px] text-[10px] leading-none font-semibold tracking-[0.12em] text-tn-muted/80 uppercase">
                  Soon
                </span>
              </span>
            </li>
          );
        }
        const active = isOn(pathname, href);
        return (
          <li key={label}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={`${navItem} transition focus-visible:outline-2 focus-visible:outline-tn-cyan ${
                active
                  ? "border-l-[3px] border-tn-cyan pl-3.5 font-bold text-tn-cyan"
                  : "font-semibold text-tn-muted hover:text-tn-ink"
              }`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Sidebar({
  applications,
}: {
  /** Each application's state, when known. */
  applications?: SidebarApplication[];
}) {
  const pathname = usePathname();
  // Always all four, in the default order; known states fill in.
  const list = APPLICATION_ROLES.map(
    (role) => applications?.find((entry) => entry.role === role) ?? { role, status: "not_started" as const }
  );
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b border-tn-line/60 bg-tn-bg/85 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-r md:border-b-0 md:bg-tn-bg/55">
      <div className="flex items-center justify-between px-5 py-3 md:block md:px-6 md:pt-[clamp(1rem,3.5vh,2rem)] md:pb-0">
        <BrandLockup />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="portal-nav"
          onClick={() => setOpen((value) => !value)}
          className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-tn-ink focus-visible:outline-2 focus-visible:outline-tn-cyan md:hidden"
        >
          {open ? <X aria-hidden size={24} /> : <Menu aria-hidden size={24} />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>

      <div
        id="portal-nav"
        className={`${open ? "flex" : "hidden"} max-h-[calc(100dvh-68px)] flex-col gap-4 overflow-y-auto px-5 pt-2 pb-6 md:flex md:max-h-none md:min-h-0 md:flex-1 md:gap-[clamp(0.75rem,2.2vh,1.25rem)] md:overflow-visible md:px-6 md:pt-[clamp(0.625rem,1.6vh,0.875rem)] md:pb-[clamp(1rem,3.5vh,2rem)]`}
      >
        <p className="text-xs leading-[1.35] font-semibold text-tn-cyan uppercase">
          Applicant portal
        </p>
        <Deadline />
        <nav aria-label="Applicant portal" className="md:min-h-0 md:overflow-y-auto">
          <NavLinks applications={list} pathname={pathname} onNavigate={close} />
        </nav>
        {/* `md:mt-auto` takes the spare height above it, which puts these at the foot of the rail. */}
        <div className="flex flex-col md:mt-auto md:pt-1">
          <Link href="/" className={footerLink}>
            Back to website
          </Link>
          <form action={signOut}>
            <button type="submit" className={footerLink}>
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
