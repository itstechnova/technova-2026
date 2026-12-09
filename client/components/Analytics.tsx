"use client";

// Site analytics: records page views, clicks and sponsor impressions in the site's own Supabase
// table (public.analytics_event, see supabase/migrations/20261209191233_analytics_events.sql),
// which /admin/analytics reads back.
//
// What is recorded: the page's path (no query string), what was clicked and where it leads, the
// site the visitor came from, and a rough device size. No account, IP address or cookie: a visitor
// is a random ID kept in the tab's sessionStorage. Nothing is recorded outside the production
// domain, on admin pages, for browsers that send Do Not Track or Global Privacy Control, or for
// automated browsers.
//
// To name a click yourself, put data-track="Name" (and optionally data-track-category) on the
// element; otherwise links and buttons are named by their label. Add data-track-impression="Name"
// to count how often an element scrolls into view.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SITE_URL } from "@/lib/site";

const ENDPOINT = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/analytics_event`;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SESSION_KEY = "tn-analytics-session";

type AnalyticsEvent = {
  kind: "pageview" | "click" | "impression";
  category?: string;
  label?: string;
  href?: string;
  referrer?: string;
};

const bare = (host: string) => host.replace(/^www\./, "");

function enabled() {
  if (!KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return false;
  if (bare(window.location.hostname) !== bare(new URL(SITE_URL).hostname)) return false;
  if (window.location.pathname.startsWith("/admin")) return false;
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (privacy.doNotTrack === "1" || privacy.globalPrivacyControl) return false;
  if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return false;
  return true;
}

/** A random ID for this tab's visit, and whether this is the visit's first page. */
function session() {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return { id: existing, isNew: false };
    const id = crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_KEY, id);
    return { id, isNew: true };
  } catch {
    // Storage is blocked: every page view counts as its own visit.
    return { id: undefined, isNew: true };
  }
}

function device() {
  const width = window.innerWidth;
  return width < 768 ? "mobile" : width < 1024 ? "tablet" : "desktop";
}

function record(event: AnalyticsEvent, sessionId: string | undefined) {
  if (!enabled()) return;
  // keepalive lets the request finish after a click that leaves the page.
  fetch(ENDPOINT, {
    method: "POST",
    keepalive: true,
    headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...event, path: window.location.pathname.slice(0, 200), session_id: sessionId, device: device() }),
  }).catch(() => {
    // Analytics must never get in the visitor's way.
  });
}

let lastPageview = { path: "", at: 0 };

/** What a click landed on: the nearest tracked element, link or button, and how to name it. */
function describeClick(from: Element): AnalyticsEvent | null {
  const target = from.closest<HTMLElement>("[data-track], a[href], button, summary");
  if (!target) return null;
  const label = (target.dataset.track ?? target.getAttribute("aria-label") ?? target.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!label) return null;
  if (!(target instanceof HTMLAnchorElement)) return { kind: "click", category: target.dataset.trackCategory ?? "button", label };
  const url = new URL(target.href, window.location.href);
  const outbound = url.origin !== window.location.origin;
  // Query strings are dropped: they can carry tokens or personal details.
  const href = (outbound ? `${url.protocol === "mailto:" || url.protocol === "tel:" ? url.protocol : `${url.origin}`}${url.pathname}` : `${url.pathname}${url.hash}`).slice(0, 300);
  return { kind: "click", category: target.dataset.trackCategory ?? (outbound ? "outbound" : "link"), label, href };
}

export function Analytics() {
  const pathname = usePathname();

  // A page view on every navigation, and impressions for what scrolls into view on that page.
  useEffect(() => {
    if (!enabled()) return;
    const { id, isNew } = session();
    // React runs effects twice in development; one visit to a path is still one page view.
    const repeat = lastPageview.path === pathname && Date.now() - lastPageview.at < 1000;
    lastPageview = { path: pathname, at: Date.now() };
    let referrer: string | undefined;
    if (isNew && document.referrer) {
      try {
        const host = new URL(document.referrer).hostname;
        if (bare(host) !== bare(window.location.hostname)) referrer = bare(host).slice(0, 120);
      } catch {
        // Not a URL: leave the referrer out.
      }
    }
    if (!repeat) record({ kind: "pageview", referrer }, id);

    if (!("IntersectionObserver" in window)) return;
    const seen = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          const label = element.dataset.trackImpression;
          const category = element.dataset.trackCategory ?? "impression";
          // A logo drawn twice on the page (desktop and mobile layouts) still counts once.
          if (!label || seen.has(`${category}:${label}`)) continue;
          seen.add(`${category}:${label}`);
          record({ kind: "impression", category, label: label.slice(0, 120) }, id);
        }
      },
      { threshold: 0.5 },
    );
    document.querySelectorAll<HTMLElement>("[data-track-impression]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [pathname]);

  // Every click on a link, a button or anything marked data-track.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const described = describeClick(event.target);
      if (described) record(described, session().id);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
