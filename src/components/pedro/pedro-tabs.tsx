"use client";

// Pedro's tabs inside the dashboard (21 Dec 2026). Same lists, colours and sub-tabs as the Pedro app,
// READ-ONLY: no status changes, no audio. Data: /api/pedro-data → Pedro's server (Dashboard.js pass).

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  type Any, Banner, Box, Calls, Chip, GhlLink, KV, ListDetail, Loading, PedroHeader, Pills, Problem, RefreshBtn, SPRING,
  Search, Stats, Switch, fmtDate, usePedro,
} from "./pedro-kit";

const ldColor = (s = "") => {
  const t = s.toLowerCase();
  if (!t || t === "new" || t === "all") return "#1D4ED8";
  if (/book|show|won|closed|qualified|answered/.test(t)) return "#16A34A";
  if (/no answer|follow|callback|voicemail|pending/.test(t)) return "#EA580C";
  if (/not interested|bad|dnc|lost|wrong|invalid/.test(t)) return "#DC2626";
  return "#5F6C82";
};
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");

/* ───────────────────────────── Leads (+ Confirm calls) ───────────────────────────── */

function LeadsTab() {
  const day = usePedro("leads_day");
  const all = usePedro("leads", { tab: "all" });
  const conf = usePedro("confirm_list");
  const [tab, setTab] = useState("today");
  const [q, setQ] = useState("");

  const statuses: { s: string; n: number }[] = (all.data?.statuses ?? []).slice(0, 9);
  const pills = [
    { key: "today", label: "New today", count: day.data?.leads?.length, color: "#7C3AED" },
    ...(day.data?.peter?.length ? [{ key: "peter", label: "Peter's leads", count: day.data.peter.length, color: "#2563EB" }] : []),
    ...(conf.data ? [{ key: "confirm", label: "Confirm calls", count: (conf.data.due ?? []).filter((b: Any) => !b.result).length, color: "#0D9488" }] : []),
    ...(day.data?.paul?.length ? [{ key: "paul", label: "Paul to call", count: day.data.paul.length, color: "#EA580C" }] : []),
    { key: "all", label: "All", count: all.data?.leads?.length, color: "#1D4ED8" },
    ...statuses.map((s) => ({ key: `s:${s.s}`, label: s.s || "No status", count: s.n, color: ldColor(s.s) })),
  ];

  const list: Any[] = useMemo(() => {
    let l: Any[] =
      tab === "today" ? day.data?.leads ?? [] : tab === "peter" ? day.data?.peter ?? [] : tab === "paul" ? day.data?.paul ?? [] : tab.startsWith("s:") ? (all.data?.leads ?? []).filter((x: Any) => x.status === tab.slice(2)) : all.data?.leads ?? [];
    if (q.trim()) {
      const t = q.toLowerCase();
      l = l.filter((x) => [x.name, x.business, x.looking, x.country, x.sdr].some((v) => String(v ?? "").toLowerCase().includes(t)));
    }
    return l;
  }, [tab, q, day.data, all.data]);

  const loading = day.loading && all.loading;
  const err = day.error || all.error;

  return (
    <>
      <PedroHeader
        kicker="Pedro · Sales"
        title="Leads"
        line="Every new lead, Peter's calls and the confirm calls for Paul's Zooms."
        right={<><Search value={q} onChange={setQ} placeholder="Search leads…" /><RefreshBtn busy={day.loading || all.loading} onClick={() => { day.reload(); all.reload(); conf.reload(); }} /></>}
      />
      <Stats
        items={[
          { label: "New today", value: day.data?.leads?.length ?? "–", color: "#7C3AED" },
          { label: "Peter's leads", value: day.data?.peter?.length ?? "–", color: "#2563EB" },
          { label: "Confirm calls left", value: conf.data ? (conf.data.due ?? []).filter((b: Any) => !b.result).length : "–", color: "#0D9488" },
          { label: "Paul to call", value: day.data?.paul?.length ?? "–", color: "#EA580C" },
          { label: "Latest leads", value: all.data?.leads?.length ?? "–", cap: "newest 400" },
          { label: "Booked", value: (all.data?.leads ?? []).filter((x: Any) => /book/i.test(x.status)).length || "–", color: "#16A34A" },
        ]}
      />
      {err && !day.data && !all.data ? <Problem text={err} /> : (
        <>
          <Pills items={pills} active={tab} onPick={setTab} />
          {tab === "confirm" ? <ConfirmList data={conf.data} /> : loading ? <Loading /> : (
            <ListDetail
              items={list}
              idOf={(x) => `${x.sheetTab}:${x.row}:${x.contact}`}
              empty="No leads here."
              card={(x) => (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[14.5px] font-bold text-ink">{x.name || "(no name)"}</p>
                    <Chip text={x.status || "New"} fg={ldColor(x.status)} />
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">{[x.country, x.industry || x.looking].filter(Boolean).join(" · ")}</p>
                  <p className="text-[12px] text-ink-faint">{[x.date, x.sdr && `SDR ${x.sdr}`].filter(Boolean).join(" · ")}</p>
                  {x.peter && <p className="mt-1 truncate text-[12px] text-[#2563EB]">🎙️ Peter · {x.peter}</p>}
                  {x.paul && <p className="mt-1 truncate text-[12px] text-[#C2410C]">📞 Paul to call · {x.paul}</p>}
                </>
              )}
              detail={(x) => (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[20px] font-bold text-ink">{x.name}</h2>
                      <p className="text-[13px] text-ink-muted">{[x.business, x.type, x.source].filter(Boolean).join(" · ")}</p>
                    </div>
                    <GhlLink href={x.link} />
                  </div>
                  {x.paul && <Banner text="Paul to call" color="#EA580C" sub={x.paul} />}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Chip text={`Status: ${x.status || "New"}`} fg={ldColor(x.status)} />
                    {x.quality && <Chip text={`Quality: ${x.quality}`} fg="#0F766E" />}
                    {x.sdr && <Chip text={`SDR: ${x.sdr}`} fg="#44526A" />}
                  </div>
                  <KV rows={[["Date", x.date], ["Country", x.country], ["Industry", x.industry], ["Looking for", x.looking], ["Lead age", x.age], ["Ad", x.ad], ["Code", x.code], ["Re-engagement", x.reengStatus || x.reeng]]} />
                  {x.notes && <Box title="Notes">{x.notes}</Box>}
                  {x.ai && <Box title="AI call notes (from the sheet)">{x.ai}</Box>}
                  {x.contact && <Calls action="lead_calls" params={{ contact: x.contact }} ai={["Peter"]} />}
                </>
              )}
            />
          )}
        </>
      )}
    </>
  );
}

const CF_ST: Record<string, [string, string, string]> = {
  confirmed: ["Confirmed", "✅", "#16A34A"],
  noanswer: ["No answer", "📞", "#D97706"],
  rescheduled: ["Rescheduled", "🔁", "#2563EB"],
  cancelled: ["Cancelled", "❌", "#DC2626"],
  none: ["To call", "☎️", "#0D9488"],
};

function ConfirmList({ data }: { data: Any | null }) {
  if (!data) return <Problem text="Confirm calls are only for the sales team." />;
  const due: Any[] = data.due ?? [], coming: Any[] = data.coming ?? [];
  const items = [...due, ...coming];
  return (
    <ListDetail
      items={items}
      idOf={(b) => b.id}
      empty="No bookings to confirm."
      header={(b, i) =>
        i === 0 ? (
          <div className="mb-2 rounded-[12px] bg-[#0D9488] px-4 py-2 text-[13px] font-bold text-white">Call today · meetings on {(data.callFor ?? []).join(", ")} · {due.length}</div>
        ) : i === due.length ? (
          <div className="mb-2 mt-3 rounded-[12px] bg-[#FEF3C7] px-4 py-2 text-[13px] font-bold text-[#B45309]">Coming up – not yet · {coming.length}</div>
        ) : null
      }
      card={(b) => {
        const st = CF_ST[b.result?.s ?? "none"];
        return (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[14.5px] font-bold text-ink">{b.name} <Chip text={b.kind === "AI" ? "AI demo" : "VA Call"} fg={b.kind === "AI" ? "#7C3AED" : "#1D4ED8"} /></p>
              {b.due ? <Chip text={`${st[1]} ${st[0]}${b.result?.tries > 1 ? ` ×${b.result.tries}` : ""}`} fg={st[2]} /> : <Chip text="📅 Call the day before" fg="#B45309" />}
            </div>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">🕒 PH {b.ph}</p>
            {b.local && <p className="text-[12px] text-ink-faint">{b.local}</p>}
          </>
        );
      }}
      detail={(b) => (
        <>
          <p className="text-[11px] font-bold uppercase tracking-[.08em] text-accent-500">{b.kind === "AI" ? "AI receptionist demo with Paul" : "VA call with Paul"}</p>
          <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-bold text-ink">{b.name}</h2>
              <p className="text-[13px] text-ink-muted">{b.business}</p>
            </div>
            <GhlLink href={b.link} />
          </div>
          <KV rows={[["Zoom (PH)", b.ph], ["Irish/UK time", b.ie], ["Their time", b.local], ["Phone", b.phone], ["Booked by", b.bookedBy], ["Result", b.result ? `${CF_ST[b.result.s]?.[0] ?? b.result.s} · by ${b.result.by}` : "Not called yet"]]} />
          {b.notes && <Box title="Booking notes">{b.notes}</Box>}
          <p className="mt-4 text-[12.5px] text-ink-faint">Confirm / No answer / Rescheduled / Cancelled is marked in the Pedro app.</p>
        </>
      )}
    />
  );
}

/* ───────────────────────────── Courtesy calls (Clients | VAs) ───────────────────────────── */

const CC_LOOK: Record<string, [string, string, string]> = {
  concern: ["Concern", "#B91C1C", "#FDECEC"], none: ["No answer", "#C2410C", "#FFF0E6"], good: ["All good", "#15803D", "#E8F5EC"],
  optout: ["Opted out", "#44526A", "#F0F2F6"], upcoming: ["Upcoming", "#1D4ED8", "#EAF0FF"], missed: ["Missed", "#92400E", "#FEF3C7"],
  nophone: ["Can't call", "#5F6C82", "#F0F2F6"], other: ["Called", "#44526A", "#F0F2F6"],
};
const CC_TABS = [
  { key: "all", label: "All", color: "#1D4ED8", f: () => true },
  { key: "called", label: "Called", color: "#0F766E", f: (r: Any) => ["good", "concern", "none", "optout", "other"].includes(r.result) },
  { key: "concern", label: "Concerns", color: "#DC2626", f: (r: Any) => r.result === "concern" },
  { key: "none", label: "No answer", color: "#EA580C", f: (r: Any) => r.result === "none" },
  { key: "good", label: "All good", color: "#16A34A", f: (r: Any) => r.result === "good" },
  { key: "optout", label: "Opted out", color: "#5F6C82", f: (r: Any) => r.result === "optout" },
  { key: "upcoming", label: "Upcoming", color: "#3B82F6", f: (r: Any) => r.result === "upcoming" },
  { key: "missed", label: "Missed", color: "#B45309", f: (r: Any) => r.result === "missed" },
];
const VA_LOOK: Record<string, [string, string, string]> = {
  concern: ["Needs action", "#B91C1C", "#FDECEC"], follow: ["AM follow-up", "#92400E", "#FEF3C7"], callback: ["Callback", "#1D4ED8", "#EAF0FF"],
  none: ["No answer", "#C2410C", "#FFF0E6"], good: ["All good", "#15803D", "#E8F5EC"], upcoming: ["Upcoming", "#1D4ED8", "#EAF0FF"],
  nophone: ["No number", "#5F6C82", "#F0F2F6"], noday: ["No schedule", "#5F6C82", "#F0F2F6"], other: ["Called", "#44526A", "#F0F2F6"],
};
const VA_TABS = [
  { key: "all", label: "All", color: "#1D4ED8", f: () => true },
  { key: "action", label: "Needs action", color: "#DC2626", f: (r: Any) => r.result === "concern" || r.result === "follow" },
  { key: "none", label: "No answer", color: "#EA580C", f: (r: Any) => r.result === "none" },
  { key: "good", label: "All good", color: "#16A34A", f: (r: Any) => r.result === "good" },
  { key: "upcoming", label: "Upcoming", color: "#3B82F6", f: (r: Any) => r.result === "upcoming" },
  { key: "nophone", label: "No number", color: "#5F6C82", f: (r: Any) => r.result === "nophone" || r.result === "noday" },
];
const scoreColor = (s: string) => { const n = parseFloat(s); return isNaN(n) ? "#44526A" : n <= 5 ? "#B91C1C" : n <= 7 ? "#92400E" : "#15803D"; };

function CourtesyTab() {
  const [side, setSide] = useState("clients");
  return (
    <>
      <PedroHeader
        kicker="Pedro · Client care"
        title="Courtesy calls"
        line="Peter's monthly check-in calls with clients, and Pedro's calls with the VAs."
        right={<Switch items={[{ key: "clients", label: "Clients", color: "#1D4ED8" }, { key: "vas", label: "VAs", color: "#EA580C" }]} active={side} onPick={setSide} />}
      />
      <motion.div key={side} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
        {side === "clients" ? <ClientCalls /> : <VaCalls />}
      </motion.div>
    </>
  );
}

function ClientCalls() {
  const [month, setMonth] = useState<string>("");
  const r = usePedro("client_calls", month ? { month } : {});
  const [tab, setTab] = useState("all");
  const rows: Any[] = r.data?.rows ?? [];
  const n = (k: string) => rows.filter((x) => x.result === k).length;
  const called = rows.filter(CC_TABS[1].f).length;
  if (r.error && !r.data) return <Problem text={r.error} />;
  const list = rows.filter(CC_TABS.find((t) => t.key === tab)!.f);
  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        {(r.data?.months?.length ?? 0) > 0 && (
          <select value={month || r.data?.month} onChange={(e) => setMonth(e.target.value)} className="h-9 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-semibold text-ink">
            {(r.data?.months ?? []).map((m: string) => <option key={m}>{m}</option>)}
          </select>
        )}
        <RefreshBtn busy={r.loading} onClick={r.reload} />
      </div>
      <Stats items={[
        { label: "Calls made", value: called || "–" },
        { label: "Answered", value: pct(called - n("none"), called), color: "#16A34A" },
        { label: "No answer", value: n("none"), color: "#EA580C" },
        { label: "Concerns", value: n("concern"), color: "#DC2626" },
        { label: "Upcoming", value: n("upcoming"), color: "#3B82F6" },
        { label: "Manager check-ins", value: `${rows.filter((x) => x.mgrDone).length} / ${rows.length}` },
      ]} />
      <Pills items={CC_TABS.map((t) => ({ ...t, count: rows.filter(t.f).length }))} active={tab} onPick={setTab} />
      {r.loading && !r.data ? <Loading /> : (
        <ListDetail
          items={list}
          idOf={(x) => String(x.row)}
          card={(x) => {
            const l = CC_LOOK[x.result] ?? CC_LOOK.other;
            return (
              <>
                <div className="flex items-center justify-between gap-2"><p className="truncate text-[14.5px] font-bold text-ink">{x.client}</p><Chip text={l[0]} fg={l[1]} bg={l[2]} /></div>
                <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">VA {x.va} · {x.manager}</p>
                <p className="text-[12px] text-ink-faint">{x.result === "upcoming" ? `Peter ${x.callOn}` : `Called ${x.when}`}{x.meet ? ` · Manager ${x.meet}` : ""}</p>
              </>
            );
          }}
          detail={(x) => {
            const l = CC_LOOK[x.result] ?? CC_LOOK.other;
            return (
              <>
                <h2 className="text-[20px] font-bold text-ink">{x.client}</h2>
                <p className="text-[13px] text-ink-muted">VA {x.va} · {x.manager} · Check-in day {x.day}</p>
                <Banner text={l[0]} color={l[1]} sub={x.concern || x.text || undefined} />
                <KV rows={[["Peter calls", x.callOn], ["Manager meeting", x.meet], ["Last call", x.when]]} />
                {x.note && <Box title="Note for the team">{x.note}</Box>}
                <Box title="VA manager check-in" tone={x.mgrDone ? "#15803D" : "#C2410C"}>{x.mgrDone ? "Done" : "Not done"}{x.mgr ? ` · ${x.mgr}` : ""}</Box>
                <Calls action="client_call" params={{ row: x.row }} ai={["Peter"]} />
              </>
            );
          }}
        />
      )}
    </>
  );
}

function VaCalls() {
  const r = usePedro("va_checkins");
  const [tab, setTab] = useState("all");
  const rows: Any[] = r.data?.rows ?? [];
  if (r.error && !r.data) return <Problem text={r.error} />;
  const soon = rows.filter((x) => x.next?.[0]?.ymd && (+new Date(x.next[0].ymd) - Date.now()) / 86400000 <= 7).length;
  const list = rows.filter(VA_TABS.find((t) => t.key === tab)!.f);
  return (
    <>
      <div className="mb-3"><RefreshBtn busy={r.loading} onClick={r.reload} /></div>
      {r.data && !r.data.live && <Problem text="Pedro's VA calls aren't switched on yet." />}
      <Stats items={[
        { label: "VAs", value: rows.length || "–" },
        { label: "With a number", value: rows.filter((x) => x.result !== "nophone").length },
        { label: "Next 7 days", value: soon, color: "#3B82F6" },
        { label: "Calls done", value: rows.filter((x) => x.last).length },
        { label: "Needs action", value: rows.filter(VA_TABS[1].f).length, color: "#DC2626" },
        { label: "No number", value: rows.filter(VA_TABS[5].f).length, color: "#5F6C82" },
      ]} />
      <Pills items={VA_TABS.map((t) => ({ ...t, count: rows.filter(t.f).length }))} active={tab} onPick={setTab} />
      {r.loading && !r.data ? <Loading /> : (
        <ListDetail
          items={list}
          idOf={(x) => String(x.key)}
          card={(x) => {
            const l = VA_LOOK[x.result] ?? VA_LOOK.other;
            return (
              <>
                <div className="flex items-center justify-between gap-2"><p className="truncate text-[14.5px] font-bold text-ink">{x.name}</p><Chip text={l[0]} fg={l[1]} bg={l[2]} /></div>
                <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">{(x.clients?.length > 1 ? `${x.clients.length} clients` : x.clients?.[0]) ?? ""} · {(x.managers ?? []).join(", ")}</p>
                <p className="text-[12px] text-ink-faint">{x.result === "nophone" ? "No number yet" : x.next?.[0] ? `Next: ${x.next[0].ymd} · ${x.next[0].round}` : ""}</p>
              </>
            );
          }}
          detail={(x) => {
            const l = VA_LOOK[x.result] ?? VA_LOOK.other, L = x.last ?? {};
            return (
              <>
                <h2 className="text-[20px] font-bold text-ink">{x.name}</h2>
                <p className="text-[13px] text-ink-muted">{(x.clients ?? []).join(", ")} · {(x.managers ?? []).join(", ")}</p>
                <Banner text={l[0]} color={l[1]} sub={L.summary} />
                {x.last && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {[["Client", L.sClient], ["Workload", L.sWork], ["AM support", L.sAm], ["Overall", L.sAll]].map(([k, v]) => (
                      <div key={k} className="rounded-[12px] bg-fill px-3 py-2 text-center">
                        <p className="text-[10.5px] font-bold uppercase tracking-[.06em] text-ink-faint">{k}</p>
                        <p className="text-[20px] font-bold" style={{ color: scoreColor(v) }}>{v || "–"}<span className="text-[12px] text-ink-faint">/10</span></p>
                      </div>
                    ))}
                  </div>
                )}
                <KV rows={[["Next calls", (x.next ?? []).map((n: Any) => `${n.ymd} · ${n.round}`).join(", ")], ["Last call", fmtDate(L.at)]]} />
                {L.cClient && <Box title="Client">{L.cClient}</Box>}
                {L.cWork && <Box title="Workload & schedule">{L.cWork}</Box>}
                {L.cAm && <Box title="Account manager">{L.cAm}</Box>}
                {L.cRet && <Box title="Staying on">{L.cRet}</Box>}
                {L.action && <Box title="Next step" tone="#C2410C">{L.action}</Box>}
                <Calls action="va_checkin_calls" params={{ key: x.key }} ai={["Pedro"]} />
              </>
            );
          }}
        />
      )}
    </>
  );
}

/* ───────────────────────────── Initial interviews ───────────────────────────── */

const IV_LOOK: Record<string, [string, string, string]> = {
  shortlist: ["Shortlist", "#15803D", "#E8F5EC"], maybe: ["Maybe", "#92400E", "#FEF3C7"], notfit: ["Not a fit", "#B91C1C", "#FDECEC"],
  callback: ["Callback", "#1D4ED8", "#EAF0FF"], noanswer: ["No answer", "#C2410C", "#FFF0E6"], waiting: ["Waiting for call", "#44526A", "#F0F2F6"], other: ["Called", "#44526A", "#F0F2F6"],
};
const IV_TABS = [
  { key: "all", label: "All", color: "#1D4ED8" }, { key: "shortlist", label: "Shortlist", color: "#16A34A" }, { key: "maybe", label: "Maybe", color: "#D97706" },
  { key: "notfit", label: "Not a fit", color: "#DC2626" }, { key: "callback", label: "Callback", color: "#3B82F6" }, { key: "waiting", label: "Waiting", color: "#5F6C82" },
  { key: "noanswer", label: "No answer", color: "#EA580C" },
];

function InterviewsTab() {
  const r = usePedro("interviews");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const rows: Any[] = r.data?.rows ?? [];
  const list = rows.filter((x) => (tab === "all" || x.result === tab) && (!q || [x.name, x.role, x.software].some((v) => String(v ?? "").toLowerCase().includes(q.toLowerCase()))));
  const eng = (s: string) => { const n = parseFloat(s) || 0; return { n, c: n <= 5 ? "#DC2626" : n <= 7 ? "#D97706" : "#16A34A" }; };
  return (
    <>
      <PedroHeader kicker="Pedro · Recruitment" title="Initial interviews" line="Pedro Interviewer's first calls with applicants, and who he'd shortlist."
        right={<><Search value={q} onChange={setQ} placeholder="Search name, role, software…" /><RefreshBtn busy={r.loading} onClick={r.reload} /></>} />
      <Stats items={[
        { label: "Applicants", value: rows.length || "–" },
        { label: "Shortlist", value: rows.filter((x) => x.result === "shortlist").length, color: "#16A34A" },
        { label: "Maybe", value: rows.filter((x) => x.result === "maybe").length, color: "#D97706" },
        { label: "Not a fit", value: rows.filter((x) => x.result === "notfit").length, color: "#DC2626" },
        { label: "Waiting", value: rows.filter((x) => x.result === "waiting").length },
        { label: "No answer", value: rows.filter((x) => x.result === "noanswer").length, color: "#EA580C" },
      ]} />
      {r.error && !r.data ? <Problem text={r.error} /> : (
        <>
          <Pills items={IV_TABS.map((t) => ({ ...t, count: t.key === "all" ? rows.length : rows.filter((x) => x.result === t.key).length }))} active={tab} onPick={setTab} />
          {r.loading && !r.data ? <Loading /> : (
            <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
              <div className="grid grid-cols-[2.2fr_1.1fr_1.2fr_.6fr_.8fr_.8fr_1fr] gap-3 border-b border-line bg-fill px-4 py-2.5 text-[11px] font-bold uppercase tracking-[.06em] text-ink-faint">
                <span>Applicant</span><span>Pedro's pick</span><span>English</span><span>Years</span><span>4-yr rule</span><span>Start</span><span>Last call</span>
              </div>
              {list.map((x, i) => {
                const l = IV_LOOK[x.result] ?? IV_LOOK.other, e = eng(x.english), isOpen = open === x.id;
                return (
                  <motion.div key={x.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 15) * 0.015 }} className="border-b border-line last:border-0">
                    <button onClick={() => setOpen(isOpen ? null : x.id)} className={cn("grid w-full grid-cols-[2.2fr_1.1fr_1.2fr_.6fr_.8fr_.8fr_1fr] items-center gap-3 px-4 py-3 text-left text-[13px] transition-colors hover:bg-fill/60", isOpen && "bg-brand-50/50")}>
                      <span><span className="block font-bold text-ink">{x.name}</span><span className="text-[12px] text-ink-muted">{x.role}</span></span>
                      <span><Chip text={l[0]} fg={l[1]} bg={l[2]} /></span>
                      <span className="flex items-center gap-2"><span className="h-1.5 w-16 overflow-hidden rounded-full bg-fill-strong"><span className="block h-full rounded-full" style={{ width: `${e.n * 10}%`, background: e.c }} /></span><span className="font-semibold" style={{ color: e.c }}>{x.english || "–"}/10</span></span>
                      <span className="text-ink">{x.years || "–"}</span>
                      <span className="font-semibold" style={{ color: /^y/i.test(x.meets) ? "#15803D" : "#B91C1C" }}>{x.meets ? (/^y/i.test(x.meets) ? "Met" : "Not met") : "–"}</span>
                      <span className="text-ink">{x.start || "–"}</span>
                      <span className="text-ink-muted">{x.noPhone ? "No phone" : x.lastCall ? fmtDate(x.lastCall.at) : "Not called"}</span>
                    </button>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} transition={SPRING} className="overflow-hidden px-4 pb-4">
                        {x.summary && <Box title="Pedro's summary">{x.summary}</Box>}
                        <KV rows={[["Software", x.software], ["Setup", x.setup], ["Work type", x.work], ["Last salary", x.last], ["Expected", x.expected], ["Benefits OK", x.benefits], ["Other applications", x.other], ["Planned absences", x.absences], ["Role experience", x.roleExp], ["Motivation", x.motivation]]} />
                        <Calls action="interview_calls" params={{ contact: x.id }} ai={["Pedro Interviewer"]} />
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
              {!list.length && <p className="p-6 text-center text-[13.5px] text-ink-faint">No applicants here.</p>}
            </div>
          )}
        </>
      )}
    </>
  );
}

/* ───────────────────────────── Win-back ───────────────────────────── */

const WB_LOOK: Record<string, [string, string, string]> = {
  booked: ["VA call booked", "#15803D", "#E8F5EC"], callback: ["Callback", "#1D4ED8", "#EAF0FF"], dean: ["Dean to call", "#7C3AED", "#F1EAFE"],
  paul: ["Paul to call", "#C2410C", "#FFEDD5"], noanswer: ["No answer yet", "#C2410C", "#FFF0E6"], no: ["Not now", "#44526A", "#F0F2F6"], queued: ["Queued", "#5F6C82", "#F0F2F6"],
};
const WB_TABS = [
  { key: "all", label: "All", color: "#1D4ED8", f: () => true },
  { key: "queued", label: "Queued", color: "#64748B", f: (r: Any) => r.group === "queued" },
  { key: "called", label: "Called", color: "#0F766E", f: (r: Any) => r.calls > 0 },
  { key: "answered", label: "Answered", color: "#2563EB", f: (r: Any) => r.calls > 0 && !["noanswer", "queued"].includes(r.group) },
  { key: "booked", label: "Booked", color: "#16A34A", f: (r: Any) => r.group === "booked" },
  { key: "callback", label: "Callbacks", color: "#3B82F6", f: (r: Any) => r.group === "callback" },
  { key: "dean", label: "Dean to call", color: "#7C3AED", f: (r: Any) => r.group === "dean" },
  { key: "paul", label: "Paul to call", color: "#EA580C", f: (r: Any) => r.group === "paul" },
  { key: "noanswer", label: "No answer yet", color: "#F59E0B", f: (r: Any) => r.group === "noanswer" },
  { key: "no", label: "Not now", color: "#5F6C82", f: (r: Any) => r.group === "no" },
];

function WinbackTab() {
  const [kind, setKind] = useState("va");
  const r = usePedro("winback", { kind });
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const rows: Any[] = r.data?.rows ?? [];
  const tabs = WB_TABS.filter((t) => !(kind === "ai" && t.key === "dean"));
  const t = tabs.find((x) => x.key === tab) ?? tabs[0];
  const list = rows
    .filter(t.f)
    .filter((x) => !q || [x.name, x.business, x.role].some((v) => String(v ?? "").toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (t.key === "all" || t.key === "queued" ? 0 : String(b.last).localeCompare(String(a.last))));
  const called = rows.filter((x) => x.calls > 0).length, answered = rows.filter(WB_TABS[3].f).length;
  const look = (x: Any) => { const l = WB_LOOK[x.group] ?? WB_LOOK.queued; return x.group === "booked" && kind === "ai" ? (["Demo booked", l[1], l[2]] as const) : l; };
  return (
    <>
      <PedroHeader kicker="Pedro · Win-back" title="Win-back" line="Peter calling old leads to win them back."
        right={<><Switch items={[{ key: "va", label: "VA leads", color: "#EA580C" }, { key: "ai", label: "AI receptionist", color: "#1D4ED8" }]} active={kind} onPick={(k) => { setKind(k); setTab("all"); }} /><Search value={q} onChange={setQ} placeholder="Search name, business, role…" /><RefreshBtn busy={r.loading} onClick={r.reload} /></>} />
      <Stats items={[
        { label: "In Win-back", value: rows.length || "–" },
        { label: "Called", value: r.data?.totalCalls ?? "–", cap: `${r.data?.callsToday ?? 0} today` },
        { label: "Answered", value: pct(answered, called), color: "#2563EB" },
        { label: kind === "ai" ? "Demos booked" : "VA calls booked", value: rows.filter((x) => x.group === "booked").length, color: "#16A34A" },
        { label: "Callbacks", value: rows.filter((x) => x.group === "callback").length, color: "#3B82F6" },
        { label: "Queued", value: rows.filter((x) => x.group === "queued").length, color: "#64748B" },
      ]} />
      {r.error && !r.data ? <Problem text={r.error} /> : (
        <>
          <Pills items={tabs.map((x) => ({ ...x, count: rows.filter(x.f).length }))} active={t.key} onPick={setTab} />
          {r.loading && !r.data ? <Loading /> : (
            <ListDetail
              items={list}
              idOf={(x) => x.id}
              card={(x) => {
                const l = look(x);
                return (
                  <>
                    <div className="flex items-center justify-between gap-2"><p className="truncate text-[14.5px] font-bold text-ink">{x.name}</p><Chip text={l[0]} fg={l[1]} bg={l[2]} /></div>
                    <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">{[x.country, x.brand, x.role, x.when && `asked ${x.when}`].filter(Boolean).join(" · ")}</p>
                    <p className="text-[12px] text-ink-faint">{x.calls ? `Called ${fmtDate(x.last)} · ${x.calls} call${x.calls > 1 ? "s" : ""}` : `Lead from ${x.added} · not called yet`}</p>
                  </>
                );
              }}
              detail={(x) => {
                const l = look(x);
                return (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div><h2 className="text-[20px] font-bold text-ink">{x.name}</h2><p className="text-[13px] text-ink-muted">{[x.business, x.country, x.added && `lead from ${x.added}`].filter(Boolean).join(" · ")}</p></div>
                    </div>
                    <Banner text={`Peter · ${x.calls} call${x.calls === 1 ? "" : "s"} · ${l[0]}`} color={l[1]} sub={x.outcome || undefined} />
                    {x.role && <Box title="What they asked about">{x.role}{x.when ? ` · ${x.when}` : ""}</Box>}
                    {x.note && <Box title="Note">{x.note}</Box>}
                    <WinLead contact={x.id} kind={kind} />
                  </>
                );
              }}
            />
          )}
        </>
      )}
    </>
  );
}

function WinLead({ contact, kind }: { contact: string; kind: string }) {
  const r = usePedro("winback_lead", { contact, kind }, 0);
  return (
    <>
      {r.data?.background && <Box title="What we know">{r.data.background}</Box>}
      {r.data?.summary && <Box title="Latest call summary">{r.data.summary}</Box>}
      <Calls action="winback_lead" params={{ contact, kind }} ai={["Peter"]} />
    </>
  );
}

/* ───────────────────────────── Office ───────────────────────────── */

const WORKERS: Record<string, [string, string, string]> = {
  peter: ["Peter", "VA sales caller", "🎙️"], peterai: ["Peter AI", "AI receptionist caller", "🤖"], pedro: ["Pedro", "Team assistant", "🧑‍💼"],
  report: ["Reporter", "Paul's reports", "📊"], scribe: ["Scribe", "Meeting notes", "📝"], sync: ["LeadSync", "GHL ↔ sheet check", "🔄"],
  mail: ["Mail", "Email drafts", "✉️"], typist: ["Typist", "Dictation", "⌨️"], courtesy: ["Courtesy", "Client & VA check-ins", "☎️"],
  hire: ["Interviewer", "Applicant calls", "🧑‍🎓"], finder: ["Finder", "Top 5 CV picks", "🔎"], spotter: ["Spotter", "Outreach finder", "🛰️"],
  writer: ["Writer", "Guidelines & docs", "✍️"], ghl: ["Gigi", "GHL watcher", "🛡️"],
};
const ST: Record<string, [string, string]> = { call: ["On a call", "#16A34A"], work: ["Working", "#2563EB"], walk: ["Moving", "#7C3AED"], idle: ["Waiting", "#D97706"], off: ["Off", "#94A3B8"] };

function OfficeTab() {
  const r = usePedro("office");
  const people: [string, Any][] = Object.entries(r.data?.people ?? {});
  const busy = people.filter(([, w]) => w.st === "call" || w.st === "work").length;
  return (
    <>
      <PedroHeader kicker="Pedro · AI office" title="Office" line="Every AI worker on the team and what they're doing right now." right={<RefreshBtn busy={r.loading} onClick={r.reload} />} />
      {r.error && !r.data ? <Problem text={r.error} /> : r.loading && !r.data ? <Loading label="Opening the office…" /> : (
        <>
          <Stats items={[
            { label: "AI workers", value: people.length },
            { label: "Busy now", value: busy, color: "#2563EB" },
            { label: "On a call", value: people.filter(([, w]) => w.st === "call").length, color: "#16A34A" },
            { label: "Problems", value: (r.data?.errors ?? []).length, color: (r.data?.errors ?? []).length ? "#DC2626" : "#16A34A" },
            { label: "Updated", value: r.data?.at ? new Date(r.data.at).toLocaleTimeString("en-IE", { hour: "numeric", minute: "2-digit" }) : "–" },
          ]} />
          {(r.data?.errors ?? []).map((e: string) => <Problem key={e} text={e} />)}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {people.map(([k, w], i) => {
                const [nm, role, icon] = WORKERS[k] ?? [k, "", "🤖"];
                const [stl, stc] = ST[w.st] ?? ST.off;
                return (
                  <motion.div key={k} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...SPRING, delay: i * 0.03 }}
                    className="rounded-[16px] border border-line bg-surface p-4">
                    <div className="flex items-center gap-3">
                      <span className="relative grid h-11 w-11 place-items-center rounded-[12px] bg-brand-50 text-[22px]">
                        {icon}
                        <span className={cn("absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white", (w.st === "call" || w.st === "work") && "animate-pulse")} style={{ background: stc }} />
                      </span>
                      <div className="min-w-0"><p className="font-bold text-ink">{nm}</p><p className="truncate text-[12px] text-ink-faint">{role}</p></div>
                      <span className="ml-auto"><Chip text={stl} fg={stc} /></span>
                    </div>
                    <p className="mt-3 min-h-[38px] text-[13px] text-ink-muted">{w.now || w.task || "–"}</p>
                    {w.kpis?.length > 0 && (
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {w.kpis.slice(0, 3).map(([v, l]: [string, string]) => (
                          <div key={l} className="rounded-[10px] bg-fill px-2 py-1.5 text-center"><p className="text-[15px] font-bold text-ink">{v}</p><p className="truncate text-[10.5px] text-ink-faint">{l}</p></div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
            <div className="rounded-[16px] border border-line bg-surface p-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[.07em] text-ink-faint">Latest</p>
              {(r.data?.feed ?? []).map((f: Any, i: number) => (
                <motion.div key={i} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...SPRING, delay: i * 0.04 }} className="border-b border-line py-2 last:border-0">
                  <p className="text-[13px] text-ink"><span className="font-bold">{f.who}</span> {f.x}</p>
                  <p className="text-[11.5px] text-ink-faint">{fmtDate(f.t)}</p>
                </motion.div>
              ))}
              {!(r.data?.feed ?? []).length && <p className="text-[13px] text-ink-faint">Quiet right now.</p>}
            </div>
          </div>
        </>
      )}
    </>
  );
}

/* ───────────────────────────── Guidelines & Top 5 ───────────────────────────── */

function GuidesTab() {
  const r = usePedro("guides");
  const [tab, setTab] = useState("guides");
  const g: Any[] = (r.data?.guides ?? []).filter((x: Any) => !x.test);
  const pick = (x: Any) =>
    x.picks === "ready" ? ([`${x.top} picks ready`, "#15803D"] as const) : x.picks === "pending" ? (["Pedro is picking…", "#2563EB"] as const) : x.picks === "failed" ? (["Couldn't pick", "#DC2626"] as const) : (["Not picked yet", "#5F6C82"] as const);
  return (
    <>
      <PedroHeader kicker="Pedro · Recruitment" title="Guidelines & Top 5" line="Client guidelines Pedro wrote, and his top 5 CV picks for each role." right={<RefreshBtn busy={r.loading} onClick={r.reload} />} />
      <Stats items={[
        { label: "Guidelines", value: g.length || "–" },
        { label: "Added to sheet", value: g.filter((x) => x.added).length, color: "#16A34A" },
        { label: "Waiting to add", value: g.filter((x) => !x.added).length, color: "#EA580C" },
        { label: "Top 5 ready", value: g.filter((x) => x.picks === "ready").length, color: "#15803D" },
        { label: "Picking now", value: g.filter((x) => x.picks === "pending").length, color: "#2563EB" },
      ]} />
      {r.error && !r.data ? <Problem text={r.error} /> : (
        <>
          <Pills items={[{ key: "guides", label: "Guidelines", count: g.length, color: "#1D4ED8" }, { key: "top", label: "Top 5", count: g.filter((x) => x.picks === "ready").length, color: "#16A34A" }]} active={tab} onPick={setTab} />
          {r.loading && !r.data ? <Loading /> : (
            <div className="grid gap-2 md:grid-cols-2">
              {g.map((x, i) => {
                const p = pick(x);
                return (
                  <motion.div key={x.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: Math.min(i, 12) * 0.02 }} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3">
                    <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-brand-50 text-[17px]">{tab === "top" ? "⭐" : "📄"}</span>
                    <div className="min-w-0 flex-1"><p className="truncate font-bold text-ink">{x.client}</p><p className="truncate text-[12.5px] text-ink-muted">{x.role} · {fmtDate(x.start)}</p></div>
                    {tab === "top" ? <Chip text={p[0]} fg={p[1]} /> : <Chip text={x.added ? `Added · row ${x.row ?? "?"}` : "Paste into AG"} fg={x.added ? "#15803D" : "#C2410C"} />}
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}

export const PEDRO_TABS = {
  office: OfficeTab,
  leads: LeadsTab,
  courtesy: CourtesyTab,
  interviews: InterviewsTab,
  winback: WinbackTab,
  guides: GuidesTab,
} as const;
export type PedroTabKey = keyof typeof PEDRO_TABS;

export function PedroTab({ tab }: { tab: PedroTabKey }) {
  const C = PEDRO_TABS[tab];
  return <C />;
}
