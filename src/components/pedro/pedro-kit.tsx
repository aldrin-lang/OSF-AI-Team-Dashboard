"use client";

// Pedro's look, shared by every Pedro tab in the dashboard: header, stat tiles, gliding sub-tab pills,
// chips, list + detail, call logs. Everything here only READS Pedro.

import { useCallback, useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RefreshCw, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const SPRING = { type: "spring" as const, stiffness: 420, damping: 28, mass: 0.8 };

export type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Load one Pedro list. Quietly refreshes every `every` ms (Pedro's tabs refresh every minute). */
export function usePedro(action: string, params: Any = {}, every = 60_000) {
  const key = JSON.stringify(params);
  const [state, setState] = useState<{ data: Any | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setState((s) => ({ ...s, loading: true }));
      try {
        const r = await fetch(`/api/pedro-data?action=${action}&p=${encodeURIComponent(key)}`, { cache: "no-store" });
        const j = (await r.json()) as Any;
        setState({ data: j.ok ? j : null, error: j.ok ? null : String(j.error || "Pedro couldn't load this"), loading: false });
      } catch {
        setState((s) => ({ ...s, error: "Couldn't reach Pedro", loading: false }));
      }
    },
    [action, key],
  );
  useEffect(() => {
    load();
    if (!every) return;
    const t = setInterval(() => load(true), every);
    return () => clearInterval(t);
  }, [load, every]);
  return { ...state, reload: () => load() };
}

export function PedroHeader({ kicker, title, line, right }: { kicker: string; title: string; line?: string; right?: React.ReactNode }) {
  return (
    <div className="pedro-rise mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[.08em] text-accent-500">{kicker}</p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight text-ink">{title}</h1>
        {line && <p className="mt-1 text-[14px] text-ink-muted">{line}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function RefreshBtn({ onClick, busy }: { onClick: () => void; busy?: boolean }) {
  return (
    <button onClick={onClick} className="grid h-9 w-9 place-items-center rounded-[10px] border border-line bg-surface text-ink-muted transition hover:text-brand-600 active:scale-95" title="Refresh">
      <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
    </button>
  );
}

export function Stats({ items }: { items: { label: string; value: React.ReactNode; cap?: string; color?: string }[] }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: i * 0.03 }}
          className="rounded-[14px] border border-line bg-surface px-4 py-3"
        >
          <p className="text-[12px] font-semibold text-ink-muted">{s.label}</p>
          <p className="mt-0.5 text-[24px] font-bold leading-tight" style={{ color: s.color ?? "var(--color-ink)" }}>{s.value}</p>
          {s.cap && <p className="text-[11.5px] text-ink-faint">{s.cap}</p>}
        </motion.div>
      ))}
    </div>
  );
}

export type Pill = { key: string; label: string; count?: number; color: string };

/** Pedro's coloured sub-tabs: the filled pill glides to the one you pick and takes its colour. */
export function Pills({ items, active, onPick, size = "md" }: { items: Pill[]; active: string; onPick: (k: string) => void; size?: "md" | "sm" }) {
  const id = useId();
  return (
    <div className="mb-4 flex flex-wrap gap-1.5">
      {items.map((p) => {
        const on = p.key === active;
        return (
          <button
            key={p.key}
            onClick={() => onPick(p.key)}
            className={cn(
              "relative rounded-full font-semibold transition-colors duration-300",
              size === "md" ? "h-9 px-4 text-[13px]" : "h-8 px-3 text-[12.5px]",
              on ? "text-white" : "bg-fill text-ink-muted hover:text-ink",
            )}
          >
            {on && (
              <motion.span
                layoutId={`pill-${id}`}
                transition={SPRING}
                className="absolute inset-0 rounded-full"
                style={{ background: p.color, boxShadow: `0 8px 18px -10px ${p.color}` }}
              />
            )}
            <span className="relative z-10">
              {p.label}
              {p.count !== undefined && <span className={cn("ml-1", on ? "text-white/80" : "text-ink-faint")}>· {p.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Chip({ text, fg, bg }: { text: string; fg: string; bg?: string }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-bold" style={{ color: fg, background: bg ?? `${fg}14` }}>
      {text}
    </span>
  );
}

export function Loading({ label = "Pedro is reading the sheets…" }: { label?: string }) {
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-ink-faint">{label}</p>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="bone h-[68px] rounded-[14px]" />
      ))}
    </div>
  );
}

export function Problem({ text }: { text: string }) {
  return <div className="rounded-[14px] border border-[#fed7aa] bg-[#fff7ed] px-4 py-3 text-[13.5px] text-[#9a3412]">{text}</div>;
}

/** Left: list of cards. Right: the picked record. Detail slides in. */
export function ListDetail<T>({
  items,
  idOf,
  card,
  detail,
  empty = "Nothing here.",
  header,
}: {
  items: T[];
  idOf: (x: T) => string;
  card: (x: T) => React.ReactNode;
  detail: (x: T) => React.ReactNode;
  empty?: string;
  header?: (x: T, i: number) => React.ReactNode;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const [limit, setLimit] = useState(100); // long lists (Win-back has 1,000+) show 100 at a time
  const current = items.find((x) => idOf(x) === pick) ?? items[0];
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="max-h-[calc(100vh-300px)] min-h-[300px] space-y-2 overflow-y-auto pr-1">
        {!items.length && <p className="rounded-[14px] border border-dashed border-line p-6 text-center text-[13.5px] text-ink-faint">{empty}</p>}
        {items.slice(0, limit).map((x, i) => {
          const on = current && idOf(x) === idOf(current);
          return (
            <div key={idOf(x)}>
              {header?.(x, i)}
              <motion.button
                                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: Math.min(i, 12) * 0.015 }}
                onClick={() => setPick(idOf(x))}
                className={cn(
                  "block w-full rounded-[14px] border bg-surface px-4 py-3 text-left transition-[border-color,box-shadow] duration-300",
                  on ? "border-brand-400 shadow-[0_0_0_3px_rgba(59,130,246,.14)]" : "border-line hover:border-brand-200",
                )}
              >
                {card(x)}
              </motion.button>
            </div>
          );
        })}
        {items.length > limit && (
          <button onClick={() => setLimit((n) => n + 100)} className="w-full rounded-[12px] bg-fill py-2.5 text-[13px] font-semibold text-brand-600 transition hover:bg-brand-50">
            Show more · {items.length - limit} left
          </button>
        )}
      </div>
      <div className="min-h-[300px]">
        <AnimatePresence mode="wait">
          {current && (
            <motion.div
              key={idOf(current)}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={SPRING}
              className="rounded-[16px] border border-line bg-surface p-5"
            >
              {detail(current)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function Box({ title, children, tone }: { title: string; children: React.ReactNode; tone?: string }) {
  return (
    <div className="mt-3 rounded-[12px] bg-fill px-4 py-3" style={tone ? { background: `${tone}10` } : undefined}>
      <p className="mb-1 text-[11px] font-bold uppercase tracking-[.07em]" style={{ color: tone ?? "var(--color-ink-faint)" }}>{title}</p>
      <div className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">{children}</div>
    </div>
  );
}

export function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  const shown = rows.filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (!shown.length) return null;
  return (
    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13.5px]">
      {shown.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-semibold text-ink-faint">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Banner({ text, color, sub }: { text: string; color: string; sub?: string }) {
  return (
    <div className="mt-3 rounded-[12px] px-4 py-2.5" style={{ background: `${color}12`, color }}>
      <p className="text-[13px] font-bold">{text}</p>
      {sub && <p className="mt-0.5 text-[13px] text-ink">{sub}</p>}
    </div>
  );
}

export function GhlLink({ href }: { href?: string }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-[10px] border border-line px-3 text-[13px] font-semibold text-brand-600 transition hover:bg-brand-50">
      Open in GHL ↗
    </a>
  );
}

const mmss = (s: number) => `${Math.floor((s || 0) / 60)}:${String(Math.round(s || 0) % 60).padStart(2, "0")}`;
export const fmtDate = (iso?: string | number) => {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(+d) ? String(iso) : d.toLocaleString("en-IE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

/** Pedro's call log for one record: summary + transcript (AI speaker blue, the other person orange). No audio here. */
export function Calls({ action, params, ai }: { action: string; params: Any; ai: string[] }) {
  const { data, error, loading } = usePedro(action, params, 0);
  const [open, setOpen] = useState<string | null>(null);
  if (loading) return <div className="bone mt-4 h-20 rounded-[12px]" />;
  if (error) return <p className="mt-4 text-[13px] text-ink-faint">{error}</p>;
  const calls: Any[] = data?.calls ?? [];
  return (
    <div className="mt-4">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[.07em] text-ink-faint">Calls</p>
      {data?.intake && <Box title="AI intake summary">{data.intake}</Box>}
      {data?.ghl === false && <p className="text-[13px] text-ink-faint">Transcripts switch on once the GHL key is added.</p>}
      {!calls.length && data?.ghl !== false && <p className="text-[13px] text-ink-faint">No calls yet.</p>}
      <div className="space-y-2">
        {calls.map((c, i) => {
          const isOpen = open === null ? i === 0 : open === c.id;
          return (
            <div key={c.id ?? i} className="rounded-[12px] border border-line px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-muted">
                <span className="font-semibold text-ink">{fmtDate(c.at)}</span>
                <span>· {mmss(c.secs)} long</span>
                {c.agent && <span>· {c.agent}</span>}
                {c.result && <Chip text={c.result} fg="#1D4ED8" />}
                <button onClick={() => setOpen(isOpen ? "none" : c.id)} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-600">
                  Transcript <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", isOpen && "rotate-180")} />
                </button>
              </div>
              {c.summary && <p className="mt-1.5 text-[13.5px] text-ink">{c.summary}</p>}
              <AnimatePresence initial={false}>
                {isOpen && (c.lines?.length ?? 0) > 0 && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
                    <div className="mt-2 max-h-72 space-y-1 overflow-y-auto border-t border-line pt-2 text-[13px]">
                      {c.lines.map((l: Any, j: number) => (
                        <p key={j}>
                          <span className="font-bold" style={{ color: ai.includes(l.who) ? "#1D4ED8" : "#C2410C" }}>{l.who || "…"}: </span>
                          <span className="text-ink">{l.text}</span>
                        </p>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-9 w-56 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-ink outline-none transition focus:border-brand-400 focus:shadow-[0_0_0_3px_rgba(59,130,246,.15)]"
    />
  );
}

export function Switch({ items, active, onPick }: { items: { key: string; label: string; color: string }[]; active: string; onPick: (k: string) => void }) {
  const id = useId();
  return (
    <div className="inline-flex rounded-[11px] bg-fill p-1">
      {items.map((s) => (
        <button key={s.key} onClick={() => onPick(s.key)} className={cn("relative h-8 rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors duration-300", s.key === active ? "text-white" : "text-ink-muted")}>
          {s.key === active && <motion.span layoutId={`sw-${id}`} transition={SPRING} className="absolute inset-0 rounded-[9px]" style={{ background: s.color }} />}
          <span className="relative z-10">{s.label}</span>
        </button>
      ))}
    </div>
  );
}
