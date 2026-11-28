"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { buttonPrimary, buttonSecondary, heading } from "@/components/portal/ui";
import { ROLES, type RoleType } from "@/lib/application/applicationTypes";
import {
  ROLE_APPLICATIONS_CLOSE_AT,
  ROLE_APPLICATIONS_CLOSE_DATE_LABEL,
  ROLE_APPLICATIONS_CLOSE_TIME_LABEL,
} from "@/lib/application/config";
import { setRolePreferences } from "@/lib/application/roleActions";

// Client blocks of the support portal's overview (Figma "08 · … v2 / 05 · Role portal").

const pad = (n: number) => String(n).padStart(2, "0");
const caps = "font-semibold uppercase leading-none tracking-[0.12em]";

/** "Role applications close": the date, a days/hours/minutes countdown and the next thing to do. */
export function RoleDeadlineCard({ action }: { action?: { href: string; label: string } }) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(ROLE_APPLICATIONS_CLOSE_AT.getTime() - Date.now());
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const closed = remaining !== null && remaining <= 0;
  const minutes = remaining === null ? null : Math.floor(remaining / 60_000);
  const units = [
    { label: "Days", value: minutes === null ? "--" : pad(Math.floor(minutes / 1440)) },
    { label: "Hours", value: minutes === null ? "--" : pad(Math.floor((minutes % 1440) / 60)) },
    { label: "Minutes", value: minutes === null ? "--" : pad(minutes % 60) },
  ];

  return (
    <div className="flex max-w-[1100px] flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border border-tn-yellow/80 bg-tn-bg/60 px-6 py-6 sm:px-8">
      <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
        <p className="text-sm text-tn-muted">{closed ? "Role applications closed" : "Role applications close"}</p>
        <p className={`${heading} text-[clamp(2rem,1.4rem+2vw,3rem)] leading-[1.1]`}>{ROLE_APPLICATIONS_CLOSE_DATE_LABEL}</p>
        <p className="text-base text-tn-muted">
          {ROLE_APPLICATIONS_CLOSE_TIME_LABEL}
          {!closed && " · you can edit submitted answers until then"}
        </p>
      </div>
      {!closed && (
        <div aria-hidden className="flex gap-8">
          {units.map(({ label, value }) => (
            <span key={label} className="flex flex-col items-center gap-2">
              <span className={`${heading} text-[clamp(2rem,1.6rem+1.2vw,2.75rem)] leading-none tabular-nums`}>{value}</span>
              <span className={`${caps} text-[11px] text-tn-muted`}>{label}</span>
            </span>
          ))}
        </div>
      )}
      {action && !closed && (
        <Link href={action.href} className={buttonPrimary}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

export type ApplicationRow = {
  role: RoleType;
  status: "not_started" | "draft" | "submitted";
  rank: number | null;
  questionsLeft: number;
};

const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"} choice`;

function statusText({ status, questionsLeft }: ApplicationRow) {
  if (status === "submitted") return { text: "✓ Received · under review", tone: "text-tn-yellow" };
  if (status === "draft") {
    return {
      text: questionsLeft > 0 ? `Draft · ${questionsLeft} ${questionsLeft === 1 ? "question" : "questions"} left` : "Draft · ready to submit",
      tone: "text-tn-yellow",
    };
  }
  return { text: "Not started", tone: "text-tn-muted" };
}

function actionLabel(status: ApplicationRow["status"]) {
  return status === "submitted" ? "View or edit" : status === "draft" ? "Continue" : "Start application";
}

/**
 * "Your applications": one row per role, started ones ranked first. Started rows can be dragged
 * (or moved with the arrow buttons) to set the order of preference, which saves straight away.
 */
export function ApplicationsList({ rows: initialRows, editable }: { rows: ApplicationRow[]; editable: boolean }) {
  const [rows, setRows] = useState(initialRows);
  const [dragging, setDragging] = useState<RoleType | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [, startSave] = useTransition();
  const started = rows.filter((row) => row.status !== "not_started");
  const canRank = editable && started.length > 1;

  const commit = (nextStarted: ApplicationRow[]) => {
    const ranked = nextStarted.map((row, index) => ({ ...row, rank: index + 1 }));
    setRows([...ranked, ...rows.filter((row) => row.status === "not_started")]);
    startSave(async () => {
      const result = await setRolePreferences(ranked.map((row) => row.role));
      setSaveError(!result.ok);
    });
  };

  const move = (role: RoleType, to: number) => {
    const from = started.findIndex((row) => row.role === role);
    if (from === -1 || to < 0 || to >= started.length || from === to) return;
    const next = [...started];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(next);
  };

  return (
    <section aria-labelledby="your-applications" className="flex max-w-[1100px] flex-col gap-2 border-t border-tn-line/70 pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="your-applications" className="text-sm text-tn-muted">
          Your applications
        </h2>
        {canRank && <p className="text-sm text-tn-muted">Drag to set your order of preference</p>}
      </div>
      <ol className="flex flex-col">
        {rows.map((row) => {
          const { name, path, dotClass } = ROLES[row.role];
          const status = statusText(row);
          const rankable = canRank && row.status !== "not_started";
          const index = started.findIndex((candidate) => candidate.role === row.role);
          return (
            <li
              key={row.role}
              draggable={rankable}
              onDragStart={(event) => {
                setDragging(row.role);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(event) => {
                if (dragging && rankable) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging && rankable) move(dragging, index);
                setDragging(null);
              }}
              onDragEnd={() => setDragging(null)}
              className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 border-b border-tn-line/70 py-5 sm:grid-cols-[auto_minmax(9rem,12rem)_6rem_1fr_auto] ${
                dragging === row.role ? "opacity-50" : ""
              }`}
            >
              <span className="flex items-center gap-2">
                {rankable ? (
                  <span className="flex flex-col">
                    <GripVertical aria-hidden size={16} className="hidden cursor-grab text-tn-muted sm:block" />
                    <span className="flex sm:hidden">
                      <button
                        type="button"
                        onClick={() => move(row.role, index - 1)}
                        disabled={index === 0}
                        className="flex size-8 cursor-pointer items-center justify-center rounded text-tn-muted disabled:opacity-30"
                      >
                        <ChevronUp aria-hidden size={18} />
                        <span className="sr-only">Move {name} up</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => move(row.role, index + 1)}
                        disabled={index === started.length - 1}
                        className="flex size-8 cursor-pointer items-center justify-center rounded text-tn-muted disabled:opacity-30"
                      >
                        <ChevronDown aria-hidden size={18} />
                        <span className="sr-only">Move {name} down</span>
                      </button>
                    </span>
                  </span>
                ) : (
                  <span className="w-4" />
                )}
                <span aria-hidden className={`size-2.5 rounded-full ${dotClass}`} />
              </span>
              <span className={`${heading} text-2xl leading-none`}>{name}</span>
              <span className="hidden text-sm text-tn-ink sm:block">{row.rank ? ordinal(row.rank) : "–"}</span>
              <span className={`col-span-3 row-start-2 text-base sm:col-span-1 sm:row-start-auto ${status.tone}`}>
                {status.text}
                {row.rank && <span className="sr-only">, {ordinal(row.rank)}</span>}
              </span>
              <span className="col-start-3 row-start-1 flex items-center gap-2 sm:col-start-auto">
                {rankable && (
                  // Keyboard ranking on wider screens, where the arrows above are hidden.
                  <span className="hidden sm:flex">
                    <button
                      type="button"
                      onClick={() => move(row.role, index - 1)}
                      disabled={index === 0}
                      className="sr-only cursor-pointer focus:not-sr-only focus:rounded focus:px-2 focus:text-sm focus:text-tn-cyan"
                    >
                      Move {name} up
                    </button>
                    <button
                      type="button"
                      onClick={() => move(row.role, index + 1)}
                      disabled={index === started.length - 1}
                      className="sr-only cursor-pointer focus:not-sr-only focus:rounded focus:px-2 focus:text-sm focus:text-tn-cyan"
                    >
                      Move {name} down
                    </button>
                  </span>
                )}
                <Link href={path} className={`${buttonSecondary} min-h-11 px-5 py-2.5 text-base whitespace-nowrap`}>
                  {editable ? actionLabel(row.status) : "View"}
                  <span className="sr-only"> {name.toLowerCase()} application</span>
                </Link>
              </span>
            </li>
          );
        })}
      </ol>
      {saveError && (
        <p role="alert" className="text-sm text-tn-error">
          We couldn’t save your order. Please try again.
        </p>
      )}
    </section>
  );
}
