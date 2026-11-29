// Event and application dates, in one place (Figma "06 · Login & dashboards · redesign v2").
export const EVENT_DATES_LABEL = "January 22-24, 2027";
export const EVENT_DATES_SHORT_LABEL = "Jan 22–24, 2027";
export const APPLICATIONS_CLOSE_DATE_LABEL = "Dec 4, 2026";
export const APPLICATIONS_CLOSE_DAY_LABEL = "Dec 4";
export const APPLICATIONS_CLOSE_YEAR_LABEL = "2026";
export const APPLICATIONS_CLOSE_TIME_LABEL = "11:59 PM ET";
// 11:59 PM Eastern (EST, UTC-5) on Dec 4, 2026.
export const APPLICATIONS_CLOSE_AT = new Date("2026-12-05T04:59:59Z");
// Mentor, volunteer and judge applications close a week after the hackers': 11:59 PM Eastern on Dec 11, 2026.
export const ROLE_APPLICATIONS_CLOSE_DATE_LABEL = "Dec 11, 2026";
export const ROLE_APPLICATIONS_CLOSE_LONG_LABEL = "December 11, 2026";
export const ROLE_APPLICATIONS_CLOSE_AT = new Date("2026-12-12T04:59:59Z");
export const SUPPORT_EMAIL = "hello@itstechnova.org";

export const applicationsOpen = (now: Date = new Date()) => now <= APPLICATIONS_CLOSE_AT;
