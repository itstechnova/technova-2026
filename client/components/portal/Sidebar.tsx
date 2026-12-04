"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { APPLICATIONS, type ApplicationRole, type RoleType } from "@/lib/application/applicationTypes";
import { applicationRoleFromPath } from "@/lib/application/focus";
import { useHackerDeadline } from "@/components/application/useHackerDeadline";
import { timeLeftLabel, useTimeLeft } from "@/components/portal/TimeLeft";
import { BrandLockup } from "@/components/portal/ui";

// The applicant portal's navigation (Figma "Sidebar / hacker dashboard", 240px). From `md` up it is a
// flush rail pinned to the viewport with one hairline on its right: brand and deadline on top, the
// links scrolling if the window is short, and "Back to website" / "Sign out" at the bottom of the rail. On phones it is a top bar whose menu
// button reveals the same links.

// One portal for every applicant, but each account sees its own side of it (lib/application/focus.ts):
// "My applications" lists what the account signed up for and anything else it has started. A
// mentor, volunteer or judge also gets the other support roles in a collapsed "Other roles" list;
// a hacker gets no other roles.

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

const withoutYear = (dateLabel: string) => dateLabel.replace(/, \d{4}$/, "");

/** "3 days 8 hr left" until `closeAt`, then "Closed". Empty until the visitor's clock is read. */
function Left({ closeAt, className }: { closeAt: Date; className: string }) {
  const remaining = useTimeLeft(closeAt);
  return (
    <span className={`${className} tabular-nums`}>
      {remaining === null ? "\u00a0" : remaining > 0 ? `${timeLeftLabel(remaining)} left` : "Closed"}
    </span>
  );
}

/**
 * How long the account has to apply, counting down to its own deadline: Dec 11 for a mentor,
 * volunteer or judge; for a hacker Dec 4 until it passes, then the extended Dec 6. An account with
 * both kinds of application sees both.
 */
function Deadline({ roles }: { roles: ApplicationRole[] }) {
  // Null until the visitor's clock is read: the hacker's date is left blank until then.
  const hackers = useHackerDeadline();
  const hackerLeft = useTimeLeft(hackers?.closeAt);
  const deadlines: { names: string[]; date: string | null; time: string; closeAt: Date; extended: boolean }[] = [];
  for (const role of roles) {
    const { name, closeDateLabel, closeTimeLabel, closeAt } = APPLICATIONS[role];
    const shown =
      role === "hacker"
        ? { date: hackers?.dateLabel ?? null, closeAt: hackers?.closeAt ?? closeAt, extended: hackers?.extended ?? false }
        : { date: closeDateLabel, closeAt, extended: false };
    const deadline = deadlines.find((entry) => entry.closeAt.getTime() === shown.closeAt.getTime());
    if (deadline) deadline.names.push(name);
    else deadlines.push({ names: [name], time: closeTimeLabel, ...shown });
  }

  if (deadlines.length === 1) {
    const [{ date, time, closeAt, extended }] = deadlines;
    return (
      <div className="flex flex-col items-start gap-1.5 leading-none">
        <p className="text-xs tracking-wide text-tn-muted uppercase">
          {roles.length === 1 ? "Application closes" : "Applications close"}
        </p>
        <Left closeAt={closeAt} className="text-base font-semibold text-tn-yellow" />
        <p className="text-sm text-tn-muted">{date ? `${withoutYear(date)} · ${time}` : "\u00a0"}</p>
        {extended && hackerLeft !== null && hackerLeft > 0 && (
          <p className="mt-1 rounded border border-tn-yellow px-1.5 pt-[5px] pb-[3px] text-[11px] font-bold tracking-[0.12em] text-tn-yellow uppercase">
            Extended 48 hrs
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 leading-none">
      <p className="text-xs tracking-wide text-tn-muted uppercase">Applications close</p>
      {deadlines.map(({ names, date, closeAt, extended }) => (
        <p key={closeAt.getTime()} className="flex flex-col gap-1 text-sm leading-[1.3] text-tn-ink">
          <span>
            <span className="font-semibold">{names.join(", ")}</span>
            {date ? ` · ${withoutYear(date)}` : ""}
            {extended ? " (extended)" : ""}
          </span>
          <Left closeAt={closeAt} className="font-semibold text-tn-yellow" />
        </p>
      ))}
    </div>
  );
}

const isOn = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);

/** The applications under "My applications": a dot, the name and the state. */
function ApplicationLinks({
  applications,
  pathname,
  onNavigate,
  id,
}: {
  applications: SidebarApplication[];
  pathname: string;
  onNavigate: () => void;
  id?: string;
}) {
  return (
    <ul id={id} className="mt-1 flex flex-col gap-1.5">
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

/**
 * Support roles the account hasn't applied for, behind a toggle that starts closed: there if they
 * want to do more, out of the way if they don't.
 */
function OtherRoles({ roles, pathname, onNavigate }: { roles: RoleType[]; pathname: string; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  if (roles.length === 0) return null;
  return (
    <div className="mt-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="portal-other-roles"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 text-sm font-semibold text-tn-muted transition hover:text-tn-ink focus-visible:outline-2 focus-visible:outline-tn-cyan"
      >
        Other roles
        <ChevronDown aria-hidden size={16} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ApplicationLinks
          id="portal-other-roles"
          applications={roles.map((role) => ({ role, status: "not_started" }))}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

function NavLinks({
  applications,
  more,
  pathname,
  onNavigate,
}: {
  applications: SidebarApplication[];
  more: RoleType[];
  pathname: string;
  onNavigate: () => void;
}) {
  const onApplication = applications.some(({ role }) => isOn(pathname, APPLICATIONS[role].path));
  const [applicationsOpen, setApplicationsOpen] = useState(true);
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ label, href, applications: showsApplications }) => {
        if (showsApplications) {
          return (
            <li key={label}>
              {/* Open to begin with; the chevron folds the list (and "Other roles") away. */}
              <button
                type="button"
                aria-expanded={applicationsOpen}
                aria-controls="portal-applications"
                onClick={() => setApplicationsOpen((value) => !value)}
                className={`${navItem} w-full cursor-pointer justify-between gap-2 transition focus-visible:outline-2 focus-visible:outline-tn-cyan ${
                  onApplication
                    ? "border-l-[3px] border-tn-cyan pl-3.5 font-bold text-tn-cyan"
                    : "font-semibold text-tn-muted hover:text-tn-ink"
                }`}
              >
                {applications.length === 1 ? "My application" : label}
                <ChevronDown
                  aria-hidden
                  size={18}
                  className={`mr-2.5 shrink-0 transition ${applicationsOpen ? "rotate-180" : ""}`}
                />
              </button>
              <div id="portal-applications" hidden={!applicationsOpen}>
                <ApplicationLinks applications={applications} pathname={pathname} onNavigate={onNavigate} />
                <OtherRoles roles={more} pathname={pathname} onNavigate={onNavigate} />
              </div>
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
  applications = [{ role: "hacker", status: "not_started" }],
  more = [],
}: {
  /** The applications this account sees, the one it signed up for first. */
  applications?: SidebarApplication[];
  /** Support roles it could also apply for, kept collapsed. */
  more?: RoleType[];
}) {
  const pathname = usePathname();
  // An application they have opened but not started yet joins the list while they are on it.
  const current = applicationRoleFromPath(pathname);
  const list =
    current && !applications.some(({ role }) => role === current)
      ? [...applications, { role: current, status: "not_started" as const }]
      : applications;
  const rest = more.filter((role) => role !== current);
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
        <Deadline roles={list.map(({ role }) => role)} />
        <nav aria-label="Applicant portal" className="md:min-h-0 md:overflow-y-auto">
          <NavLinks applications={list} more={rest} pathname={pathname} onNavigate={close} />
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
