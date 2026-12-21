import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { GUEST_ID } from "@/lib/open-view";
import { askPedro, pedroConfigured } from "@/lib/server/pedro";
import { getService } from "@/lib/server/service";
import type { SourciTurn } from "@/lib/sourci-types";

// Ask Pedro: read-only chat. Signed-in team + the view-only guest (Paul's private link).
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const me = await getCurrentProfile();
  if (!me || !me.active) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  if (!pedroConfigured()) {
    return NextResponse.json({ reply: "", actions: [], error: "Pedro isn't switched on yet (PEDRO_ANTHROPIC_API_KEY missing on Vercel)." }, { status: 503 });
  }

  let body: { text?: unknown; path?: unknown; history?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 1000) : "";
  if (!text) return NextResponse.json({ error: "Type a question first" }, { status: 400 });
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : "/";
  const history: SourciTurn[] = Array.isArray(body.history)
    ? (body.history as SourciTurn[])
        .filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
        .slice(-10)
    : [];

  try {
    const r = await askPedro({
      text,
      path,
      history,
      service: await getService(),
      guest: me.id === GUEST_ID,
      userName: (me.full_name || me.email || "there").split(" ")[0],
    });
    return NextResponse.json(r);
  } catch (e) {
    console.error("[pedro]", e);
    return NextResponse.json({ reply: "", actions: [], error: "Pedro couldn't answer just now. Try again in a moment." }, { status: 502 });
  }
}
