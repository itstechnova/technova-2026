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

export const applicationsOpen = (now: Date = new Date()) => now <= APPLICATIONS_CLOSE_AT;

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

// Mentor, volunteer and judge applications close a week after hackers' (Figma "08 · Mentor,
// volunteer & judge portal · v2", rule "Separate deadlines"). Each door shows only its own date.
export const ROLE_APPLICATIONS_CLOSE_DATE_LABEL = "Dec 11, 2026";
export const ROLE_APPLICATIONS_CLOSE_LONG_LABEL = "December 11, 2026";
export const ROLE_APPLICATIONS_CLOSE_TIME_LABEL = "11:59 PM ET";
// 11:59 PM Eastern (EST, UTC-5) on Dec 11, 2026.
export const ROLE_APPLICATIONS_CLOSE_AT = new Date("2026-12-12T04:59:59Z");

export const roleApplicationsOpen = (now: Date = new Date()) => now <= ROLE_APPLICATIONS_CLOSE_AT;
