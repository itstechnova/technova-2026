// Shared by the admin review pages (server and browser): the decision an organizer records on an
// application, stored in the `status` column of public.hacker / mentor / volunteer / judge.

export const REVIEW_STATUSES = ["pending", "accepted", "rejected", "waitlisted"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return typeof value === "string" && (REVIEW_STATUSES as readonly string[]).includes(value);
}

export const STATUS_STYLES = {
  Accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Rejected: "bg-red-50 text-red-700 border-red-200",
  Waitlisted: "bg-blue-50 text-blue-700 border-blue-200",
};

export function filterAndSortApplications<T extends { acceptanceStatus: string; applicationDate: string }>(
  applications: T[],
  status: string,
  newestFirst: boolean,
): T[] {
  const rows = status === "All"
    ? applications
    : applications.filter((application) => application.acceptanceStatus === status);

  // Rows with no (or an unparseable) date sort as the oldest.
  const time = (date: string) => new Date(date).getTime() || 0;
  return [...rows].sort((a, b) => {
    const difference = time(b.applicationDate) - time(a.applicationDate);
    return newestFirst ? difference : -difference;
  });
}
