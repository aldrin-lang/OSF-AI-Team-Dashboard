import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { PEDRO_ACTIONS, pedroConnected, pedroRead, type PedroAction } from "@/lib/server/pedro-data";
import { pedroDemo } from "@/lib/server/pedro-demo";

// Pedro's tabs in the dashboard: GET /api/pedro-data?action=leads&p={"day":"2026-12-21"}
// READ-ONLY. Team + the view-only guest. Test copy only: PEDRO_DEMO=1 serves made-up sample data.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const me = await getCurrentProfile();
  if (!me || !me.active) return NextResponse.json({ ok: false, error: "Please sign in" }, { status: 401 });
  const url = new URL(request.url);
  const action = url.searchParams.get("action") as PedroAction | null;
  if (!action || !PEDRO_ACTIONS.includes(action)) return NextResponse.json({ ok: false, error: "unknown tab" }, { status: 400 });
  let params: Record<string, unknown> = {};
  try {
    const raw = url.searchParams.get("p");
    if (raw && raw.length < 2000) params = JSON.parse(raw);
  } catch {}
  // only simple values go to Pedro
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (/^[a-z]{1,12}$/i.test(k) && ["string", "number", "boolean"].includes(typeof v)) clean[k] = typeof v === "string" ? v.slice(0, 200) : v;
  }
  if (process.env.PEDRO_DEMO === "1" && !pedroConnected()) return NextResponse.json(pedroDemo(action, clean));
  const r = await pedroRead(action, clean);
  return NextResponse.json(r, { status: r.ok ? 200 : 502 });
}
