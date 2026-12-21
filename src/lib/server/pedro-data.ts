import "server-only";

// 21 Dec 2026: Pedro's tabs inside the dashboard. Reads Pedro's Apps Script server with a READ-ONLY pass
// (Pedro server Dashboard.js): only list/detail actions, nothing that changes Pedro's sheets.
// Env: PEDRO_URL (Pedro web app /exec URL) + PEDRO_DASH_KEY. Missing → the tabs show "not connected".

const URL_ = (process.env.PEDRO_URL ?? "").trim();
const KEY = (process.env.PEDRO_DASH_KEY ?? "").trim();

export const PEDRO_ACTIONS = [
  "leads", "leads_day", "lead_calls", "confirm_list", "winback", "winback_lead", "client_calls", "client_call",
  "va_checkins", "va_checkin_calls", "interviews", "interview_calls", "office", "guides", "overviews",
] as const;
export type PedroAction = (typeof PEDRO_ACTIONS)[number];

export function pedroConnected() {
  return URL_.startsWith("https://script.google.com/") && KEY.length >= 32;
}

export type PedroResult = { ok: boolean; error?: string; [k: string]: unknown };

/** One read from Pedro. Never throws: errors come back as { ok: false, error }. */
export async function pedroRead(action: PedroAction, params: Record<string, unknown> = {}): Promise<PedroResult> {
  if (!pedroConnected()) return { ok: false, error: "Pedro isn't connected to the dashboard yet." };
  if (!PEDRO_ACTIONS.includes(action)) return { ok: false, error: "not allowed" };
  try {
    const res = await fetch(URL_, {
      method: "POST",
      headers: { "content-type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...params, action, dash: KEY }),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
    const text = await res.text();
    try {
      return JSON.parse(text) as PedroResult;
    } catch {
      return { ok: false, error: `Pedro answered in an unexpected way (${res.status}).` };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Pedro took too long to answer." : "Couldn't reach Pedro." };
  }
}
