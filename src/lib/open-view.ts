/**
 * Open view (18 Dec 2026): when OPEN_VIEW=1 the dashboard opens without a login,
 * as a read-only "Guest" with admin visibility, so it can be shown to Paul.
 * Signed-in users still work as normal. Guests can't change anything (see proxy.ts).
 * To turn the login back on: remove OPEN_VIEW from Vercel env and redeploy.
 */
export const OPEN_VIEW = process.env.OPEN_VIEW === "1";

export const GUEST_ID = "00000000-0000-0000-0000-000000000000";
