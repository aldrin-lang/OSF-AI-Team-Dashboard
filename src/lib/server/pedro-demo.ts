import "server-only";

// Made-up sample data in the exact shape Pedro's server returns. Used ONLY when PEDRO_DEMO=1 and Pedro
// isn't connected (local test copy), so the tabs can be seen before the real connection is switched on.
// All names, numbers and businesses are invented.

const FIRST = ["Sam", "Alex", "Jordan", "Casey", "Riley", "Morgan", "Jamie", "Taylor", "Quinn", "Avery", "Drew", "Robin"];
const LAST = ["Walsh", "Byrne", "Murphy", "Kelly", "Doyle", "Brennan", "Clarke", "Foley", "Nolan", "Healy", "Quinn", "Ryan"];
const BIZ = ["Sample Builders Ltd", "Demo Electrical", "Test Roofing Co", "Example Plumbing", "Mock Joinery", "Fake Fit-outs"];
const name = (i: number) => `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
const day = (d: number) => new Date(Date.now() - d * 86400000);
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const nice = (d: Date) => d.toLocaleDateString("en-IE", { month: "short", day: "numeric", year: "numeric" });

function lead(i: number) {
  const d = day(i % 9);
  const st = ["New", "No answer", "Booked", "Follow up", "Not interested", "Callback", "Qualified"][i % 7];
  return {
    tab: i % 3 ? "va" : "ai", sheetTab: "demo", row: 100 + i, contact: `demo${i}`, link: "",
    name: name(i), business: BIZ[i % BIZ.length], type: i % 3 ? "VA" : "AI Receptionist", source: "Fb Ads",
    ad: "DEMO – sample ad", looking: ["QS VA", "Admin VA", "Estimator VA", "Bookkeeper VA"][i % 4], code: "DEMO-1",
    date: nice(d), at: d.getTime(), ymd: ymd(d), country: ["UK", "Ireland", "New Zealand"][i % 3], industry: "Construction",
    sdr: ["Setter A", "Setter B", "Setter C"][i % 3], status: st, quality: i % 4 ? "Good" : "", notes: "", ai: i % 2 ? "Sample AI call notes." : "",
    reeng: "", reengStatus: "", age: `${i % 9} days`, osf: true,
    peter: i % 2 ? `since ${nice(day(3))} · ${1 + (i % 4)} calls · last: no answer · next: tomorrow 9 AM` : undefined,
    paul: i % 5 === 0 ? "Wants a call Tuesday afternoon (sample)" : undefined,
  };
}

const call = (i: number, ai: string, other: string) => ({
  id: `c${i}`, at: day(i).toISOString(), secs: 95 + i * 41, message: "",
  summary: "Sample call summary: the contact answered, asked about pricing and wants a follow-up next week.",
  lines: [
    { who: ai, text: "Hi, this is a quick sample call from the demo." },
    { who: other, text: "Hello, yes I have a minute." },
    { who: ai, text: "Great — is now still a good time to chat about your VA?" },
  ],
});

export function pedroDemo(action: string, p: Record<string, unknown>) {
  switch (action) {
    case "leads_day": {
      const all = Array.from({ length: 14 }, (_, i) => lead(i));
      return { ok: true, day: ymd(day(0)), today: ymd(day(0)), leads: all.slice(0, 4), peter: all.filter((l) => l.peter), paul: all.filter((l) => l.paul), total: 14 };
    }
    case "leads": {
      const leads = Array.from({ length: 24 }, (_, i) => lead(i));
      const counts: Record<string, number> = {};
      leads.forEach((l) => (counts[l.status] = (counts[l.status] ?? 0) + 1));
      return { ok: true, total: leads.length, leads, statuses: Object.entries(counts).map(([s, n]) => ({ s, n })).sort((a, b) => b.n - a.n), today: ymd(day(0)), todayCount: 4 };
    }
    case "lead_calls":
      return { ok: true, ghl: true, calls: [call(1, "Peter", "Client"), call(3, "Peter", "Client")], intake: "Sample intake: runs a small building firm, needs help with quotes and admin, about 20 hours a week." };
    case "confirm_list": {
      const b = (i: number, due: boolean) => ({
        id: `b${i}`, kind: i % 2 ? "VA" : "AI", title: "", startMs: Date.now() + 86400000, ieDay: ymd(day(-1)),
        ph: "Tue 22 Dec, 6:00 PM", ie: "Tue 22 Dec, 10:00 AM", local: i === 1 ? "NZ Tue 22 Dec, 11:00 PM" : "", name: name(i + 3),
        phone: "+353 00 000 0000", business: BIZ[i % BIZ.length], contact: `demo${i}`, link: "", bookedBy: "Peter (AI)", notes: "Sample booking notes.",
        fresh: i === 0, due, result: i === 2 ? { s: "confirmed", by: "Setter A", at: Date.now(), tries: 1 } : i === 3 ? { s: "noanswer", by: "Setter B", at: Date.now(), tries: 2 } : null,
      });
      return { ok: true, today: ymd(day(0)), callFor: [ymd(day(-1))], due: [0, 1, 2, 3].map((i) => b(i, true)), coming: [4, 5].map((i) => b(i, false)), left: 2 };
    }
    case "winback": {
      const groups = ["booked", "callback", "dean", "paul", "no", "noanswer", "queued", "noanswer", "queued", "no"];
      const rows = Array.from({ length: 20 }, (_, i) => {
        const g = groups[i % groups.length];
        return {
          id: `w${i}`, name: name(i + 2), business: BIZ[i % BIZ.length], country: ["UK", "Ireland", "NZ"][i % 3], added: ymd(day(200 + i)),
          role: ["QS VA", "Admin VA", "Bookkeeper VA"][i % 3], when: "last spring", brand: i % 2 ? "PT" : "OSF", outcome: g === "queued" ? "" : "Sample outcome",
          group: g, ivr: false, calls: g === "queued" ? 0 : 1 + (i % 3), last: g === "queued" ? "" : day(i % 4).toISOString(), lastSecs: 60 + i * 10, note: "",
        };
      });
      return { ok: true, ghl: true, kind: p.kind ?? "va", rows, callsToday: 6, totalCalls: 31, at: Date.now() };
    }
    case "winback_lead":
      return { ok: true, ghl: true, background: "Sample: asked about a QS VA last year, never booked.", summary: "Sample: open to a call in January.", note: "", prev: "", calls: [{ ...call(2, "Peter", "Lead"), result: "Callback", agent: "UK" }] };
    case "client_calls": {
      const res = ["concern", "missed", "none", "upcoming", "good", "good", "optout", "good", "upcoming", "none"];
      const rows = Array.from({ length: 18 }, (_, i) => ({
        row: i + 2, client: BIZ[i % BIZ.length], va: name(i + 5), manager: ["Manager A", "Manager B"][i % 2], status: "Active", day: 1 + (i % 28),
        contact: `demo${i}`, result: res[i % res.length], when: `${1 + (i % 18)} Dec`, concern: res[i % res.length] === "concern" ? "Sample concern: wants faster replies." : "",
        note: "", text: "", mgr: "", mgrDone: i % 3 === 0, callOn: ymd(day(-(i % 7))), meet: ymd(day(-(i % 9))),
      }));
      return { ok: true, month: "December", year: 2026, months: ["November", "December"], managerColumn: true, rows, ghl: true, all: true };
    }
    case "client_call":
      return { ok: true, ghl: true, calls: [call(4, "Peter", "Client")] };
    case "va_checkins": {
      const res = ["concern", "follow", "none", "good", "upcoming", "good", "nophone", "good"];
      const rows = Array.from({ length: 16 }, (_, i) => ({
        id: i, key: `va${i}`, name: name(i + 1), phone: "", clients: [BIZ[i % BIZ.length]], managers: ["Manager A"], day: 1 + i, contact: true,
        next: [{ round: "Courtesy call", ymd: ymd(day(-(i % 6))) }], result: res[i % res.length],
        last: { at: day(i % 5).toISOString(), round: "Courtesy call", outcome: "Answered", sClient: "8", sWork: String(5 + (i % 5)), sAm: "9", sAll: "8", cClient: "", cWork: i % 3 ? "" : "Sample: workload is high this month.", cAm: "", cRet: "", action: "", summary: "Sample VA check-in summary.", secs: 180 },
        history: [],
      }));
      return { ok: true, today: ymd(day(0)), rows, all: true, live: true, ghl: true };
    }
    case "va_checkin_calls":
      return { ok: true, ghl: true, calls: [call(5, "Pedro", "VA")] };
    case "interviews": {
      const res = ["shortlist", "maybe", "notfit", "callback", "waiting", "noanswer", "shortlist"];
      const rows = Array.from({ length: 14 }, (_, i) => ({
        id: `a${i}`, name: name(i + 4), phone: "", email: "", added: day(i).toISOString(), role: ["QS VA", "Admin VA", "Estimator VA"][i % 3],
        outcome: "", rec: "", english: String(5 + (i % 5)), meets: i % 3 ? "Yes" : "No", years: String(2 + (i % 6)), start: "January", work: "Full time",
        setup: "Laptop + backup internet", roleExp: "Sample experience", software: "Excel, Buildertrend", last: "₱35,000", expected: "₱40,000", benefits: "Yes",
        other: "No", absences: "None", motivation: "Sample motivation", summary: "Sample: strong English, 4 years in QS, can start in January.", callback: "",
        calls: i % 4, lastCall: i % 4 ? { at: day(i % 3).toISOString(), secs: 420 } : null, noPhone: false, result: res[i % res.length],
      }));
      return { ok: true, ghl: true, rows };
    }
    case "interview_calls":
      return { ok: true, ghl: true, calls: [call(6, "Pedro Interviewer", "Applicant")] };
    case "office": {
      const mk = (st: string, task: string) => ({ st, task, kpis: [["12", "today"], ["3", "booked"], ["98%", "ok"]] });
      return {
        ok: true, at: Date.now(),
        people: { peter: mk("call", "Calling a VA lead (sample)"), peterai: mk("work", "Writing call notes"), pedro: mk("work", "Answering the team"), report: mk("idle", "Paul's report at 5 PM"), sync: mk("work", "Checking GHL vs the sheet"), mail: mk("walk", "Email drafts"), courtesy: mk("off", "Courtesy calls on Monday"), hire: mk("call", "Interviewing an applicant"), ghl: mk("idle", "All workflows OK") },
        feed: [{ t: Date.now() - 60000, who: "Peter", x: "Booked a VA call (sample)" }, { t: Date.now() - 600000, who: "Pedro", x: "Sent the morning to-do lists (sample)" }],
        errors: [], boards: { peter: "", ghl: "" },
      };
    }
    case "guides": {
      const guides = Array.from({ length: 8 }, (_, i) => ({ id: `g${i}`, client: BIZ[i % BIZ.length], role: ["QS VA", "Admin VA", "Estimator VA"][i % 3], start: day(i * 3).toISOString(), row: i % 4 ? 10 + i : null, added: i % 3 !== 0, test: false, eager: "", picks: ["ready", "pending", "failed", ""][i % 4], top: 5 }));
      return { ok: true, guides };
    }
    case "overviews":
      return { ok: true, overviews: [] };
  }
  return { ok: false, error: "unknown" };
}
