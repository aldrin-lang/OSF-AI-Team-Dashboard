import { createHash, timingSafeEqual } from "node:crypto";

/**
 * View pass (21 Dec 2026, replaces the 18 Dec open view).
 * Paul opens a private link  /view/<VIEW_TOKEN>  once. That sets a cookie and from then on
 * the dashboard opens for him without a login, as a read-only "Guest" with admin visibility.
 * Anyone without the cookie gets the normal login page. Guests can't change anything (proxy.ts).
 *
 * Needs both env vars on Vercel: OPEN_VIEW=1 and VIEW_TOKEN=<long random string>.
 * To cancel Paul's link: change VIEW_TOKEN (old link + cookie stop working) or remove OPEN_VIEW.
 */
const TOKEN = (process.env.VIEW_TOKEN ?? "").trim();

// Fail closed: no token (or a short one) means nobody gets the guest view.
export const OPEN_VIEW = process.env.OPEN_VIEW === "1" && TOKEN.length >= 32;

export const GUEST_ID = "00000000-0000-0000-0000-000000000000";
export const VIEW_COOKIE = "osf_view_pass";
export const VIEW_COOKIE_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

function sha(s: string): Buffer {
  return createHash("sha256").update(s).digest();
}

/** Value stored in the cookie: a hash of the token, never the token itself. */
export function viewPassValue(): string {
  return sha(`osf-view:${TOKEN}`).toString("hex");
}

/** True when the token in the private link is correct. */
export function isValidViewToken(token: string | undefined | null): boolean {
  if (!OPEN_VIEW || !token) return false;
  return timingSafeEqual(sha(token.trim()), sha(TOKEN));
}

/** True when the request carries a valid view-pass cookie. */
export function hasViewPass(cookieValue: string | undefined | null): boolean {
  if (!OPEN_VIEW || !cookieValue) return false;
  return timingSafeEqual(sha(cookieValue), sha(viewPassValue()));
}
