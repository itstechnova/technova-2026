"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { buttonSecondary, heading } from "@/components/portal/ui";
import { APPLICATIONS, type ApplicationRole } from "@/lib/application/applicationTypes";
import { setRolePreferences } from "@/lib/application/roleActions";

// "Your applications" on the portal's Overview (Figma "08 · … v2 / 05 · Role portal"): the hacker,
// mentor, volunteer and judge applications with their state and the order of preference.

export type ApplicationRow = {
  role: ApplicationRole;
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

function actionLabel({ role, status }: ApplicationRow) {
  const { closeAt } = APPLICATIONS[role];
  if (status === "submitted" || (closeAt && Date.now() > closeAt.getTime())) return "View";
  return status === "draft" ? "Continue" : "Start application";
}

/**
 * "Your applications": one row per application (hacker, mentor, volunteer, judge), submitted ones ranked first. Only submitted rows can be
 * dragged (or moved with the arrow buttons) to set the order of preference, which saves straight away.
 */
export function ApplicationsList({ rows: initialRows, rankable: canReorder }: { rows: ApplicationRow[]; rankable: boolean }) {
  const [rows, setRows] = useState(initialRows);
  const [dragging, setDragging] = useState<ApplicationRole | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [, startSave] = useTransition();
  const submitted = rows.filter((row) => row.status === "submitted");
  const canRank = canReorder && submitted.length > 1;

  const commit = (nextSubmitted: ApplicationRow[]) => {
    const ranked = nextSubmitted.map((row, index) => ({ ...row, rank: index + 1 }));
    setRows([...ranked, ...rows.filter((row) => row.status !== "submitted")]);
    startSave(async () => {
      const result = await setRolePreferences(ranked.map((row) => row.role));
      setSaveError(!result.ok);
    });
  };

  const move = (role: ApplicationRole, to: number) => {
    const from = submitted.findIndex((row) => row.role === role);
    if (from === -1 || to < 0 || to >= submitted.length || from === to) return;
    const next = [...submitted];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(next);
  };

  return (
    <section aria-labelledby="your-applications" className="flex max-w-[820px] flex-col gap-2 border-t border-tn-line/70 pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="your-applications" className="text-sm text-tn-muted">
          Your applications
        </h2>
        {canRank && <p className="text-sm text-tn-muted">Drag to set your order of preference</p>}
      </div>
      {rows.length > 1 && (
        // Same outlined note as the application's "sections still to answer" reminder.
        <p className="mt-1 rounded-[10px] border border-tn-yellow/70 px-[18px] py-3.5 text-base leading-[1.45] text-tn-ink">
          <span className="font-semibold">You can take part in TechNova in one role.</span> You’re welcome to apply for
          more than one. Once they’re submitted, put them in your order of preference so we know which you’d choose.
        </p>
      )}
      <ol className="flex flex-col">
        {rows.map((row) => {
          const { name, path, dotClass } = APPLICATIONS[row.role];
          const status = statusText(row);
          const rankable = canRank && row.status === "submitted";
          const index = submitted.findIndex((candidate) => candidate.role === row.role);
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
              className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 border-b border-tn-line/70 py-5 last:border-b-0 sm:grid-cols-[auto_minmax(9rem,12rem)_6rem_1fr_auto] ${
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
                        disabled={index === submitted.length - 1}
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
              <span className="col-start-3 row-start-1 flex items-center gap-2 justify-self-end sm:col-start-auto sm:row-start-auto">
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
                      disabled={index === submitted.length - 1}
                      className="sr-only cursor-pointer focus:not-sr-only focus:rounded focus:px-2 focus:text-sm focus:text-tn-cyan"
                    >
                      Move {name} down
                    </button>
                  </span>
                )}
                <Link href={path} className={`${buttonSecondary} min-h-11 px-5 py-2.5 text-base whitespace-nowrap`}>
                  {actionLabel(row)}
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
