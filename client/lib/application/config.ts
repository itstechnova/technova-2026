// Event and application dates, in one place (Figma "06 · Login & dashboards · redesign v2").
export const EVENT_DATES_LABEL = "January 22-24, 2027";
export const EVENT_DATES_SHORT_LABEL = "Jan 22–24, 2027";
export const APPLICATIONS_CLOSE_TIME_LABEL = "11:59 PM ET";
// Hacker applications were extended by 48 hours. The date first announced: 11:59 PM Eastern (EST,
// UTC-5) on Dec 4, 2026.
export const APPLICATIONS_ORIGINAL_CLOSE_AT = new Date("2026-12-05T04:59:59Z");
// When hacker applications really close: 11:59 PM Eastern on Sunday, Dec 6, 2026. Submitting and
// saving drafts go by this one the whole time.
export const APPLICATIONS_CLOSE_AT = new Date("2026-12-07T04:59:59Z");
export const SUPPORT_EMAIL = "hello@itstechnova.org";

// Applicants let in after the close, by account id, and until when. Three so far, each working on
// a draft in the last minutes before the deadline. Open to those accounts until 1:00 PM Eastern on
// Tuesday, Dec 8, 2026. Nothing shown on the site changes for anyone.
const LATE_SUBMISSION_UNTIL = new Date("2026-12-08T18:00:00Z");
const LATE_SUBMISSION_CLOSE_AT: Record<string, Date> = {
  "25691cf2-c88d-4bf0-b656-62844ed40f5c": LATE_SUBMISSION_UNTIL,
  "7d016c58-1ad7-47b4-910d-8f07dc9462d0": LATE_SUBMISSION_UNTIL,
  "adf92676-f342-403d-a378-fd5bbac9fc3d": LATE_SUBMISSION_UNTIL,
  // One more account, opened after that window ended: until 11:59 PM Eastern on Wednesday, Dec 9, 2026.
  "340d01a4-9c8e-47d1-a6df-371290b06279": new Date("2026-12-10T04:59:59Z"),
};

/**
 * Whether the hacker application can still be saved and submitted. Pass the signed-in account's id
 * to count a late-submission window that account has been given.
 */
export const applicationsOpen = (now: Date = new Date(), userId?: string) => {
  if (now <= APPLICATIONS_CLOSE_AT) return true;
  const lateCloseAt = userId ? LATE_SUBMISSION_CLOSE_AT[userId] : undefined;
  return lateCloseAt !== undefined && now <= lateCloseAt;
};

/** The hacker deadline as the site shows it. */
export type HackerDeadline = {
  closeAt: Date;
  /** "Dec 6, 2026". */
  dateLabel: string;
  /** "Dec 6". */
  dayLabel: string;
  /** "Sunday", once extended. */
  weekdayLabel?: string;
  timeLabel: string;
  /** True once the first deadline has passed and the site has rolled over to the extension. */
  extended: boolean;
  /** The day it was extended from: "Dec 4". */
  previousDayLabel?: string;
};

const ORIGINAL_DEADLINE: HackerDeadline = {
  closeAt: APPLICATIONS_ORIGINAL_CLOSE_AT,
  dateLabel: "Dec 4, 2026",
  dayLabel: "Dec 4",
  timeLabel: APPLICATIONS_CLOSE_TIME_LABEL,
  extended: false,
};

const EXTENDED_DEADLINE: HackerDeadline = {
  closeAt: APPLICATIONS_CLOSE_AT,
  dateLabel: "Dec 6, 2026",
  dayLabel: "Dec 6",
  weekdayLabel: "Sunday",
  timeLabel: APPLICATIONS_CLOSE_TIME_LABEL,
  extended: true,
  previousDayLabel: ORIGINAL_DEADLINE.dayLabel,
};

/** True once the first hacker deadline has passed: the site then shows the extended one. */
export const applicationsExtended = (now: Date = new Date()) => now > APPLICATIONS_ORIGINAL_CLOSE_AT;

/**
 * The hacker deadline to show at `now`: the first one until it arrives, the extended one from then
 * on. Only what is displayed changes; applications are open until APPLICATIONS_CLOSE_AT either way.
 */
export const hackerDeadline = (now: Date = new Date()): HackerDeadline =>
  applicationsExtended(now) ? EXTENDED_DEADLINE : ORIGINAL_DEADLINE;

// Mentor, volunteer and judge applications have no deadline: they stay open, and nothing on the
// site or in the portal shows a closing date for them.
