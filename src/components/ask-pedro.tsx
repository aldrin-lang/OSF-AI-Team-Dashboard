"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ArrowUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SourciAction, SourciCard, SourciChart, SourciDashboard, SourciPipeline, SourciReply, SourciTurn } from "@/lib/sourci-types";

/**
 * Ask Pedro: chat panel on the right of every page (21 Dec 2026).
 * Read-only: Pedro looks things up and shows them, never changes anything.
 */
type Msg = { id: number; role: "user" | "assistant"; text: string; actions?: SourciAction[]; error?: boolean };

const STORE = "ask-pedro-chat-v1";
const SUGGESTIONS = [
  "What needs attention today?",
  "How many new leads this week?",
  "Who hasn't paid yet?",
  "Which clients have no VA manager?",
];

/** **bold** only; everything else is plain text. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <b key={i} className="font-bold text-ink">
            {p.slice(2, -2)}
          </b>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function AskPedro({ firstName }: { firstName: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const pathname = usePathname();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(1);

  // keep the chat while moving between pages (this tab only)
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "null") as { msgs: Msg[]; open: boolean } | null;
      if (saved?.msgs?.length) {
        setMsgs(saved.msgs);
        nextId.current = Math.max(...saved.msgs.map((m) => m.id)) + 1;
      }
      if (saved?.open) setOpen(true);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ msgs: msgs.slice(-30), open }));
    } catch {}
  }, [msgs, open]);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  const send = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const history: SourciTurn[] = msgs.filter((m) => !m.error).slice(-10).map((m) => ({ role: m.role, content: m.text }));
    setMsgs((m) => [...m, { id: nextId.current++, role: "user", text: question }]);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/pedro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: question, path: pathname, history }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<SourciReply>;
      if (!res.ok || data.error) {
        setMsgs((m) => [...m, { id: nextId.current++, role: "assistant", text: data.error || "Pedro couldn't answer just now. Try again in a moment.", error: true }]);
      } else {
        setMsgs((m) => [...m, { id: nextId.current++, role: "assistant", text: data.reply || "Done.", actions: data.actions ?? [] }]);
      }
    } catch {
      setMsgs((m) => [...m, { id: nextId.current++, role: "assistant", text: "No connection. Check the internet and try again.", error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="pedro-panel fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-4 shadow-[0_14px_34px_-14px_rgba(14,23,38,0.45)] transition-transform duration-300 ease-[cubic-bezier(.34,1.36,.64,1)] hover:-translate-y-0.5"
          aria-label="Ask Pedro"
        >
          <img src="/pedro.png" alt="" className="h-10 w-10 rounded-full" />
          <span className="text-sm font-bold text-ink">Ask Pedro</span>
        </button>
      )}

      {open && (
        <section
          className="pedro-panel fixed bottom-4 right-4 top-20 z-50 flex w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-24px_rgba(14,23,38,0.45)]"
          aria-label="Ask Pedro"
        >
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <img src="/pedro.png" alt="" className="h-9 w-9 rounded-full" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm font-bold text-ink">Pedro</p>
              <p className="text-[11.5px] text-ink-faint">Reads the dashboard · can&apos;t change anything</p>
            </div>
            {msgs.length > 0 && (
              <button onClick={() => setMsgs([])} className="rounded-lg px-2 py-1 text-xs font-semibold text-ink-muted hover:bg-fill hover:text-ink">
                New chat
              </button>
            )}
            <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-ink-muted hover:bg-fill hover:text-ink" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {msgs.length === 0 && (
              <div className="pedro-msg">
                <p className="text-[15px] font-bold text-ink">Hi {firstName} 👋</p>
                <p className="mt-1 text-sm text-ink-muted">Ask me anything about leads, clients, VAs, payments or the team&apos;s numbers.</p>
                <div className="mt-4 flex flex-col gap-2">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      style={{ animationDelay: `${80 + i * 50}ms` }}
                      className="pedro-msg group flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 text-left text-sm font-semibold text-ink-muted transition-colors duration-200 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
                    >
                      {s}
                      <ArrowRight className="h-4 w-4 opacity-40 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="pedro-msg flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-sm text-white">{m.text}</p>
                </div>
              ) : (
                <div key={m.id} className="pedro-msg flex gap-2">
                  <img src="/pedro.png" alt="" className="mt-0.5 h-6 w-6 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className={cn("whitespace-pre-wrap rounded-2xl rounded-tl-md px-3.5 py-2 text-sm leading-relaxed", m.error ? "bg-[var(--orange-soft,#fff0e6)] text-accent-600" : "bg-fill text-ink-muted")}>
                      <Rich text={m.text} />
                    </p>
                    {(m.actions ?? []).map((a, i) => (
                      <ActionView key={i} a={a} onGo={() => setOpen(true)} />
                    ))}
                  </div>
                </div>
              ),
            )}

            {busy && (
              <div className="pedro-msg flex items-center gap-2">
                <img src="/pedro.png" alt="" className="h-6 w-6 rounded-full" />
                <span className="flex gap-1 rounded-2xl bg-fill px-3.5 py-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="pedro-dot h-1.5 w-1.5 rounded-full bg-ink-faint" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                </span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
            className="flex items-end gap-2 border-t border-line p-3"
          >
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(text);
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder="Ask Pedro…"
              className="max-h-32 min-h-[42px] flex-1 resize-none rounded-[10px] border border-line px-3 py-2.5 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ink-faint focus:border-brand-400 focus:shadow-[0_0_0_3px_rgba(37,99,235,0.12)]"
            />
            <button
              type="submit"
              disabled={!text.trim() || busy}
              className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[10px] bg-brand-600 text-white transition-[transform,opacity] duration-200 hover:bg-brand-700 disabled:opacity-40"
              aria-label="Send"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// What Pedro puts on screen
// ---------------------------------------------------------------------------
function ActionView({ a, onGo }: { a: SourciAction; onGo: () => void }) {
  switch (a.type) {
    case "dashboard":
      return <DashboardView d={a.dashboard} onGo={onGo} />;
    case "chart":
      return <ChartView c={a.chart} />;
    case "card":
      return <CardView c={a.card} />;
    case "pipeline":
      return <PipelineView p={a.pipeline} />;
    case "navigate":
      return <GoLink href={a.href} label={`Open ${a.label}`} onGo={onGo} />;
    default:
      return null;
  }
}

function GoLink({ href, label, onGo }: { href: string; label: string; onGo: () => void }) {
  const router = useRouter();
  return (
    <button
      onClick={() => {
        onGo();
        router.push(href);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-600 transition-colors hover:bg-brand-100"
    >
      {label} <ArrowRight className="h-3.5 w-3.5" />
    </button>
  );
}

const Box = ({ children }: { children: React.ReactNode }) => <div className="rounded-xl border border-line bg-surface p-3.5">{children}</div>;
const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="text-[10.5px] font-bold uppercase tracking-[.07em] text-ink-faint">{children}</p>;

function Bars({ bars }: { bars: { label: string; value: number }[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div className="mt-2 space-y-1.5">
      {bars.slice(0, 10).map((b, i) => (
        <div key={b.label + i} className="flex items-center gap-2 text-xs">
          <span className="w-24 shrink-0 truncate text-ink-muted" title={b.label}>
            {b.label}
          </span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-fill">
            <span className="bar-grow block h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${(b.value / max) * 100}%`, animationDelay: `${i * 40}ms` }} />
          </span>
          <span className="w-8 shrink-0 text-right font-bold text-ink">{b.value}</span>
        </div>
      ))}
    </div>
  );
}

function DashboardView({ d, onGo }: { d: SourciDashboard; onGo: () => void }) {
  const tone = (t?: string) => (t === "alert" ? "text-accent-600" : t === "good" ? "text-emerald-600" : "text-ink");
  return (
    <Box>
      <Eyebrow>{d.eyebrow}</Eyebrow>
      <p className="mt-0.5 text-sm font-bold text-ink">{d.title}</p>
      {d.stats.length > 0 && (
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {d.stats.slice(0, 6).map((s) => (
            <div key={s.label} className="rounded-lg bg-fill px-2.5 py-2">
              <p className={cn("text-base font-bold", tone(s.tone))}>{s.value}</p>
              <p className="text-[11px] text-ink-faint">{s.label}</p>
            </div>
          ))}
        </div>
      )}
      {d.bars && d.bars.length > 0 && <Bars bars={d.bars} />}
      {d.list && d.list.items.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-bold text-ink-muted">{d.list.title}</p>
          <ul className="divide-y divide-line">
            {d.list.items.slice(0, 8).map((it, i) => {
              const inner = (
                <>
                  <span className={cn("block truncate text-[13px] font-semibold", it.tone === "alert" ? "text-accent-600" : "text-ink")}>{it.title}</span>
                  {it.detail && <span className="block truncate text-[11.5px] text-ink-faint">{it.detail}</span>}
                </>
              );
              return (
                <li key={it.title + i} className="py-1.5">
                  {it.href ? (
                    <Link href={it.href} className="block rounded-md hover:text-brand-600">
                      {inner}
                    </Link>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {d.link && (
        <div className="mt-3">
          <GoLink href={d.link.href} label={d.link.label} onGo={onGo} />
        </div>
      )}
    </Box>
  );
}

function ChartView({ c }: { c: SourciChart }) {
  return (
    <Box>
      <p className="text-sm font-bold text-ink">{c.title}</p>
      {c.subtitle && <p className="text-[11.5px] text-ink-faint">{c.subtitle}</p>}
      <Bars bars={c.bars} />
    </Box>
  );
}

function CardView({ c }: { c: SourciCard }) {
  return (
    <Box>
      {c.eyebrow && <Eyebrow>{c.eyebrow}</Eyebrow>}
      <p className="mt-0.5 text-sm font-bold text-ink">{c.title}</p>
      {c.facts && c.facts.length > 0 && (
        <dl className="mt-2 space-y-1 text-xs">
          {c.facts.map((f) => (
            <div key={f.label} className="flex gap-2">
              <dt className="w-28 shrink-0 text-ink-faint">{f.label}</dt>
              <dd className="font-semibold text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {c.bullets && c.bullets.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-ink-muted">
          {c.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
      {c.headsUp && <p className="mt-2 rounded-lg bg-[var(--orange-soft,#fff0e6)] px-2.5 py-1.5 text-xs font-semibold text-accent-600">Heads-up: {c.headsUp}</p>}
    </Box>
  );
}

function PipelineView({ p }: { p: SourciPipeline }) {
  return (
    <Box>
      <Eyebrow>Pipeline</Eyebrow>
      <p className="mt-0.5 text-sm font-bold text-ink">
        {p.total} {p.label}
      </p>
      <Bars bars={p.stages} />
      {p.attention.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {p.attention.slice(0, 5).map((a, i) => (
            <li key={i} className="rounded-lg bg-[var(--orange-soft,#fff0e6)] px-2.5 py-1.5 text-xs">
              <b className="text-accent-600">{a.title}</b> <span className="text-ink-muted">{a.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}
