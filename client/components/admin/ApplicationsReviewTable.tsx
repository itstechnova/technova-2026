'use client';

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Send, X } from "lucide-react";
import { SearchBar } from "@/components/ui/SearchBar";
import { useTableSearch } from "@/components/ui/useTableSearch";
import { Table, type TableColumn } from "@/components/admin/Table";
import { PAGE_SIZE, Pagination, usePagination } from "@/components/admin/Pagination";
import { STATUS_STYLES, filterAndSortApplications } from "@/lib/applicationReview";
import { cn } from "@/lib/utils";

export type AcceptanceStatus = "Pending" | "Accepted" | "Rejected" | "Waitlisted";

export interface ReviewApplicationBase {
  id: string;
  name: string;
  email: string;
  applicationDate: string;
  acceptanceStatus: AcceptanceStatus;
  initials: string;
  avatarColor: string;
  score: number;
}

export interface ApplicationFieldConfig<T> {
  label: string;
  value: (application: T) => string;
  href?: (application: T) => string | undefined;
}

/** A titled group of question/answer pairs in the review drawer. */
export interface ApplicationDetailSection {
  title: string;
  prompts: { question: string; answer: string }[];
}

export type SaveResult = { ok: true } | { ok: false; error: string };

interface ApplicationsReviewTableProps<T extends ReviewApplicationBase> {
  title: string;
  applications: T[];
  columns: TableColumn<T>[];
  searchKeys: (keyof T)[];
  searchPlaceholder: string;
  emptyMessage: string;
  acceptButtonLabel: string;
  fields: ApplicationFieldConfig<T>[];
  detailSections: (application: T) => ApplicationDetailSection[];
  /** Saves a decision ("Pending" undoes one). The row only changes once this succeeds. */
  onSaveStatus: (id: string, status: AcceptanceStatus) => Promise<SaveResult>;
  /** Saves a score; null clears it. The row only changes once this succeeds. */
  onSaveScore: (id: string, score: number | null) => Promise<SaveResult>;
  /** False until the status column exists: the decision buttons are shown disabled. */
  decisionsEnabled: boolean;
}

function Field({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div>
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-sm text-indigo-600 hover:underline"
        >
          {value}
        </a>
      ) : (
        <p className="mt-1 text-sm text-slate-900">{value}</p>
      )}
    </div>
  );
}

function Prompt({ question, answer }: { question: string; answer: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-900">{question}</p>
      <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{answer}</p>
      </div>
    </div>
  );
}

// Shared table + review drawer for admin application pages.
export function ApplicationsReviewTable<T extends ReviewApplicationBase>({
  title,
  applications: initialApplications,
  columns,
  searchKeys,
  searchPlaceholder,
  emptyMessage,
  acceptButtonLabel,
  fields,
  detailSections,
  onSaveStatus,
  onSaveScore,
  decisionsEnabled,
}: ApplicationsReviewTableProps<T>) {
  const [applications, setApplications] = useState<T[]>(initialApplications);
  const { query, setQuery, results } = useTableSearch(applications, searchKeys);
  const [statusFilter, setStatusFilter] = useState<"All" | AcceptanceStatus>("All");
  const [newestFirst, setNewestFirst] = useState(true);
  const [unscoredOnly, setUnscoredOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The list as it was when the drawer opened, so Previous / Next walk it in a fixed order even if
  // a row leaves the filtered list (e.g. scoring with "Unscored only" on).
  const [queue, setQueue] = useState<string[]>([]);
  const [pendingScore, setPendingScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedApplication = applications.find((a) => a.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedApplication) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedApplication]);

  const filteredResults = useMemo(() => {
    const sorted = filterAndSortApplications(results, statusFilter, newestFirst);
    // A score of 0 means nobody has scored it yet.
    return unscoredOnly ? sorted.filter((a) => a.score === 0) : sorted;
  }, [results, statusFilter, newestFirst, unscoredOnly]);

  const pagination = usePagination(
    filteredResults,
    [query, statusFilter, newestFirst, unscoredOnly].join("|"),
  );

  const queueIndex = selectedId ? queue.indexOf(selectedId) : -1;
  const previousId = queueIndex > 0 ? queue[queueIndex - 1] : null;
  const nextId = queueIndex >= 0 && queueIndex < queue.length - 1 ? queue[queueIndex + 1] : null;

  const select = (id: string) => {
    const application = applications.find((a) => a.id === id);
    if (!application) return;
    setSelectedId(id);
    setPendingScore(application.score);
    setSaveError(null);
    // Keep the table on the page of the application being reviewed, for when the drawer closes.
    const index = filteredResults.findIndex((a) => a.id === id);
    if (index >= 0) pagination.setPage(Math.floor(index / PAGE_SIZE));
  };

  const open = (application: T) => {
    setQueue(filteredResults.map((a) => a.id));
    select(application.id);
  };

  // The row only changes once the server has saved it, so the table never shows a decision or
  // score that is not in the database.
  const save = async (id: string, patch: Partial<T>, persist: () => Promise<SaveResult>) => {
    if (saving) return;
    setSaveError(null);
    setSaving(true);
    try {
      const result = await persist();
      if (result.ok) {
        setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
      } else {
        setSaveError(result.error);
      }
    } catch {
      setSaveError("Could not save. Please refresh and try again.");
    } finally {
      setSaving(false);
    }
  };

  const setStatus = (id: string, status: AcceptanceStatus) =>
    save(id, { acceptanceStatus: status } as Partial<T>, () => onSaveStatus(id, status));

  // 0 = no score: saved as null, shown as unscored.
  const setScore = (id: string, score: number) =>
    save(id, { score } as Partial<T>, () => onSaveScore(id, score === 0 ? null : score));

  const sections = selectedApplication ? detailSections(selectedApplication) : [];

  return (
    <>
      <div className="flex w-full flex-col">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {filteredResults.length} {filteredResults.length === 1 ? "application" : "applications"}
              </p>
            </div>
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder={searchPlaceholder}
              className="w-72"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["All", "Accepted", "Pending", "Rejected", "Waitlisted"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={[
                  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  statusFilter === status
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900",
                ].join(" ")}
              >
                {status}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setNewestFirst((prev) => !prev)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900"
            >
              {newestFirst ? "Newest first" : "Oldest first"}
            </button>
            <button
              type="button"
              aria-pressed={unscoredOnly}
              onClick={() => setUnscoredOnly((prev) => !prev)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                unscoredOnly
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900"
              )}
            >
              Unscored only
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-b-2xl">
          <Table
            columns={columns}
            data={pagination.pageItems}
            getRowId={(a) => a.id}
            onRowClick={open}
            emptyMessage={emptyMessage}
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

      <AnimatePresence>
        {selectedApplication && (
          <motion.div
            className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedId(null)}
          >
            <motion.div
              className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                    style={{ background: selectedApplication.avatarColor }}
                  >
                    {selectedApplication.initials}
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">{selectedApplication.name}</h2>
                    <p className="font-mono text-xs text-muted-foreground">{selectedApplication.email}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {queue.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => previousId && select(previousId)}
                        disabled={!previousId || saving}
                        className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Previous application"
                        title="Previous application"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="text-xs tabular-nums text-slate-500">
                        {queueIndex + 1} of {queue.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => nextId && select(nextId)}
                        disabled={!nextId || saving}
                        className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Next application"
                        title="Next application"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Keyed by application, so moving to the next one starts at the top. */}
              <div key={selectedApplication.id} className="flex-1 overflow-y-auto px-6 py-5">
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Basic Information</h3>
                  <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4">
                    {fields.map((field) => (
                      <Field
                        key={field.label}
                        label={field.label}
                        value={field.value(selectedApplication)}
                        href={field.href?.(selectedApplication)}
                      />
                    ))}
                  </div>
                </section>

                {sections.map((section) => (
                  <section key={section.title} className="mt-6 border-t border-slate-200 pt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{section.title}</h3>
                    <div className="mt-3 flex flex-col gap-4">
                      {section.prompts.map((prompt) => (
                        <Prompt key={prompt.question} question={prompt.question} answer={prompt.answer} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-200 px-6 py-4">
                <div>
                  <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-slate-500">Reviewer Score</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        // Tapping the selected score again unselects it, to clear the score.
                        onClick={() => setPendingScore((current) => (current === n ? 0 : n))}
                        aria-pressed={pendingScore === n}
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-sm font-medium transition-colors",
                          pendingScore === n
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900"
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-slate-500">Status</span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs font-medium",
                        STATUS_STYLES[selectedApplication.acceptanceStatus]
                      )}
                    >
                      {selectedApplication.acceptanceStatus}
                    </span>
                  </div>
                  {selectedApplication.acceptanceStatus !== "Pending" && (
                    <button
                      type="button"
                      onClick={() => setStatus(selectedApplication.id, "Pending")}
                      disabled={saving || !decisionsEnabled}
                      className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Move back to Pending
                    </button>
                  )}
                </div>

                {!decisionsEnabled && (
                  <p className="text-xs text-slate-500">
                    Accept, reject and waitlist are available once the status migration is applied.
                  </p>
                )}
                {saveError && (
                  <p role="alert" className="text-sm text-red-600">{saveError}</p>
                )}

                <div className="flex gap-2">
                  {(["Rejected", "Waitlisted"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatus(selectedApplication.id, status)}
                      disabled={saving || !decisionsEnabled || selectedApplication.acceptanceStatus === status}
                      className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {status === "Rejected" ? "Reject" : "Waitlist"}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus(selectedApplication.id, "Accepted")}
                    disabled={saving || !decisionsEnabled || selectedApplication.acceptanceStatus === "Accepted"}
                    className="flex-1 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {acceptButtonLabel}
                  </button>
                  <a
                    href={`mailto:${selectedApplication.email}`}
                    className="flex items-center justify-center rounded-full border border-slate-200 bg-white px-3 text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                    aria-label="Email applicant"
                    title="Email applicant"
                  >
                    <Send className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setScore(selectedApplication.id, pendingScore)}
                    disabled={saving || pendingScore === selectedApplication.score}
                    className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pendingScore === 0 ? "Clear Score" : "Save Score"}
                  </button>
                </div>

                {nextId && (
                  <button
                    type="button"
                    onClick={() => select(nextId)}
                    disabled={saving}
                    className="flex items-center justify-center gap-1 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next application
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
