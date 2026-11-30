'use client';

import { useMemo, useState } from "react";
import { SearchBar } from "@/components/ui/SearchBar";
import { Table, type TableColumn } from "@/components/admin/Table";
import { Pagination, usePagination } from "@/components/admin/Pagination";
import { avatarColor, displayName, initials } from "@/components/admin/avatar";
import { useTableSearch } from "@/components/ui/useTableSearch";
import { Badge } from "@/components/ui/badge";
import { APPLICATION_ROLES, type ApplicationRole } from "@/lib/application/applicationTypes";
import { shirtSize as shirtSizeQuestion } from "@/lib/application/forms/shared";
import type { Member, MemberList } from "@/lib/data/members";
import { cn } from "@/lib/utils";

// Everyone accepted for at least one role: one row per person, a badge per role.

interface MemberRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  shirtSize: string;
  roles: ApplicationRole[];
  initials: string;
  avatarColor: string;
}

const ROLE_LABEL: Record<ApplicationRole, string> = {
  hacker: "Hacker",
  mentor: "Mentor",
  volunteer: "Volunteer",
  judge: "Judge",
};

const ROLE_STYLES: Record<ApplicationRole, string> = {
  hacker: "bg-blue-50 text-blue-700 border-blue-200",
  mentor: "bg-purple-50 text-purple-700 border-purple-200",
  volunteer: "bg-amber-50 text-amber-700 border-amber-200",
  judge: "bg-pink-50 text-pink-700 border-pink-200",
};

/** Sizes in the form's order (XS … 3XL). */
const SHIRT_SIZES = shirtSizeQuestion.options.map((option) => option.value);
const NO_SIZE = "Not given";

function toRow(member: Member): MemberRow {
  return {
    id: member.id,
    name: displayName(member.firstName, member.lastName),
    email: member.email,
    phone: member.phone,
    shirtSize: member.shirtSize,
    roles: member.roles,
    initials: initials(member.firstName, member.lastName),
    avatarColor: avatarColor(member.id),
  };
}

const SEARCH_KEYS: (keyof MemberRow)[] = ["name", "email"];

const COLUMNS: TableColumn<MemberRow>[] = [
  {
    key: "name",
    header: "Name",
    render: (m) => (
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
          style={{ background: m.avatarColor }}
        >
          {m.initials}
        </span>
        <span className="font-medium text-foreground">{m.name}</span>
      </div>
    ),
  },
  {
    key: "email",
    header: "Email",
    render: (m) => <span className="font-mono text-xs text-muted-foreground">{m.email}</span>,
  },
  {
    key: "roles",
    header: "Role(s)",
    render: (m) => (
      <div className="flex flex-wrap gap-1">
        {m.roles.map((role) => (
          <Badge key={role} variant="outline" className={cn("text-xs font-medium", ROLE_STYLES[role])}>
            {ROLE_LABEL[role]}
          </Badge>
        ))}
      </div>
    ),
  },
  {
    key: "shirtSize",
    header: "Shirt Size",
    align: "center",
    render: (m) =>
      m.shirtSize ? (
        <Badge variant="outline" className="rounded-md border-slate-200 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
          {m.shirtSize}
        </Badge>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
  },
  {
    key: "phone",
    header: "Phone",
    render: (m) => <span className="font-mono text-xs text-muted-foreground">{m.phone || "—"}</span>,
  },
];

/** How many of `members` need each shirt size, in size order, then anything unlisted. */
function shirtTotals(members: MemberRow[]): [size: string, count: number][] {
  const counts = new Map<string, number>(SHIRT_SIZES.map((size) => [size, 0]));
  for (const member of members) {
    const size = member.shirtSize || NO_SIZE;
    counts.set(size, (counts.get(size) ?? 0) + 1);
  }
  return [...counts].filter(([size, count]) => SHIRT_SIZES.includes(size) || count > 0);
}

export function MembersTable({ members, decisionsEnabled }: MemberList) {
  const rows = useMemo(() => members.map(toRow), [members]);
  const [roleFilter, setRoleFilter] = useState<"all" | ApplicationRole>("all");

  // The role filter applies to the totals and the table; search narrows only the table.
  const inRole = useMemo(
    () => (roleFilter === "all" ? rows : rows.filter((m) => m.roles.includes(roleFilter))),
    [rows, roleFilter]
  );
  const { query, setQuery, results } = useTableSearch(inRole, SEARCH_KEYS);
  const totals = useMemo(() => shirtTotals(inRole), [inRole]);
  const pagination = usePagination(results, `${query}|${roleFilter}`);

  return (
    <div className="flex w-full flex-col">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Accepted Members</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {results.length} {results.length === 1 ? "member" : "members"}
            </p>
          </div>
          <SearchBar value={query} onChange={setQuery} placeholder="Filter by name or email..." className="w-72" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", ...APPLICATION_ROLES] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                roleFilter === role
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900"
              )}
            >
              {role === "all" ? "All" : ROLE_LABEL[role]}
            </button>
          ))}
        </div>

        {inRole.length > 0 && (
          <div>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Shirt sizes{roleFilter === "all" ? "" : ` · ${ROLE_LABEL[roleFilter]}s`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {totals.map(([size, count]) => (
                <div
                  key={size}
                  className="flex items-baseline gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                >
                  <span className="font-mono text-xs font-medium text-slate-700">{size}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-b-2xl">
        <Table
          columns={COLUMNS}
          data={pagination.pageItems}
          getRowId={(m) => m.id}
          emptyMessage={
            !decisionsEnabled
              ? "Members appear here once the status migration is applied and applications are accepted."
              : rows.length === 0
                ? "No one has been accepted yet."
                : "No members match your search."
          }
          className="rounded-none border-0"
        />
        <Pagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          from={pagination.from}
          to={pagination.to}
          total={pagination.total}
          onPageChange={pagination.setPage}
        />
      </div>
    </div>
  );
}
