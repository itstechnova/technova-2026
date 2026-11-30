import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { textLink } from "@/components/portal/PortalPage";
import { buttonSecondary } from "@/components/portal/ui";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import { ROLE_APPLICATIONS_CLOSE_DATE_LABEL, roleApplicationsOpen } from "@/lib/application/config";
import { GET_INVOLVED_PATH, ROLES as ROLE_GUIDE } from "@/lib/roles";

/**
 * The Overview's way into the support roles the account hasn't applied for: closed until they ask,
 * so the page stays about the application they came for. Gone once those applications close.
 */
export function MoreRoles({ roles, title }: { roles: RoleType[]; title: string }) {
  if (roles.length === 0 || !roleApplicationsOpen()) return null;

  return (
    <details className="group max-w-[820px] border-t border-tn-line/70 pt-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg leading-[1.35] font-semibold text-tn-muted transition hover:text-tn-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tn-cyan [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden size={20} className="shrink-0 transition group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-2 pt-2 pb-1">
        <p className="text-base leading-[1.45] text-tn-muted">
          Each role has its own application, open until {ROLE_APPLICATIONS_CLOSE_DATE_LABEL}. If you apply for more
          than one, you can rank them in order of preference.{" "}
          <Link href={GET_INVOLVED_PATH} className={textLink}>
            Compare the roles
          </Link>
        </p>
        <ul className="flex flex-col">
          {roles.map((role) => {
            const { name, path, dotClass } = ROLES[role];
            const summary = ROLE_GUIDE.find((entry) => entry.id === role)?.summary;
            return (
              <li
                key={role}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-tn-line/70 py-4 last:border-b-0"
              >
                <span className="flex min-w-[220px] flex-1 items-baseline gap-3">
                  <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${dotClass}`} />
                  <span className="flex flex-col gap-1">
                    <span className="text-lg leading-[1.3] font-semibold text-tn-ink">{name}</span>
                    {summary && <span className="text-[15px] leading-[1.45] text-tn-muted">{summary}</span>}
                  </span>
                </span>
                <Link href={path} className={`${buttonSecondary} min-h-11 px-5 py-2.5 text-base whitespace-nowrap`}>
                  Apply<span className="sr-only"> as {name.toLowerCase()}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
