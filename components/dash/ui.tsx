"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Loader2, X, type LucideIcon } from "lucide-react";
import { initials, toneOf } from "@/lib/barber";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const tone = (c: string) => ({ "--c": c }) as React.CSSProperties;
export const idx = (i: number) => ({ "--i": i }) as React.CSSProperties;

/* -------------------------------------------------------------- page */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("w-full max-w-[2200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 2xl:px-10", className)}>{children}</div>;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="sx-rise mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[var(--sx-out)]">{eyebrow}</p>}
        <h1 className="text-[1.75rem] font-[680] leading-tight tracking-[-0.025em] text-foreground sm:text-[2rem]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[0.9rem] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, meta, action, children, className, bodyClassName, i = 0 }: {
  title?: React.ReactNode; meta?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string; i?: number;
}) {
  return (
    <section className={cx("sx-panel sx-rise flex flex-col", className)} style={idx(i)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            {title && <h2 className="text-[0.9375rem] font-[650] leading-tight tracking-[-0.01em]">{title}</h2>}
            {meta && <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{meta}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cx("flex-1 p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, icon: Icon, color = "#e2e8f0", i = 0, trend }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon; color?: string; i?: number; trend?: number | null;
}) {
  return (
    <div className="sx-panel sx-rise sx-hover-lift relative overflow-hidden p-5" style={idx(i)}>
      <div className="flex items-center justify-between">
        <p className="text-[0.8125rem] font-medium text-muted-foreground">{label}</p>
        {Icon && (
          <span className="grid size-8 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className="sx-figure mt-3 text-[1.75rem] font-[680] leading-none">{value}</p>
      <div className="mt-2 flex items-center gap-2 text-[0.75rem] text-muted-foreground">
        {trend != null && Number.isFinite(trend) && (
          <span className={cx("sx-figure font-semibold", trend >= 0 ? "sx-text-in" : "sx-text-out")}>
            {trend >= 0 ? "▲" : "▼"} {Math.abs(trend).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
          </span>
        )}
        {hint}
      </div>
      <span className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full opacity-[0.07] blur-xl" style={{ background: color }} />
    </div>
  );
}

export function Avatar({ name, size = 36, color }: { name: string; size?: number; color?: string }) {
  const c = color || toneOf(name);
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-[680]"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `color-mix(in oklab, ${c} 22%, #0b0d12)`, color: `color-mix(in oklab, ${c} 80%, white)`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${c} 35%, transparent)` }}>
      {initials(name)}
    </span>
  );
}

export function Chip({ color, children, dot }: { color?: string; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className="sx-chip" style={color ? tone(color) : undefined}>
      {dot && <span className="sx-dot size-1.5 rounded-full" style={color ? tone(color) : undefined} />}
      {children}
    </span>
  );
}

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="sx-fade flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="sx-metal mb-4 grid size-12 place-items-center rounded-2xl"><Icon className="size-5" /></span>
      <p className="font-[650]">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("sx-skel", className)} />;
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[] }) {
  return (
    <div className="sx-seg" role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} data-on={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx("relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200", checked ? "bg-[var(--sx-in)]" : "bg-[#1e293b]")}
      style={{ boxShadow: "inset 0 0 0 1px rgba(148,163,184,.1)" }}>
      <span className={cx("absolute left-0 top-0.5 size-5 rounded-full bg-[#f1f5f9] shadow transition-transform duration-200", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}

/* -------------------------------------------------------------- modal */
export function Modal({ open, onClose, title, description, children, footer, size = "md" }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; size?: "sm" | "md" | "lg";
}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  React.useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open || !mounted) return null;
  const w = size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-lg";
  return createPortal(
    <div className="cl-dash fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" style={{ background: "rgba(0,0,0,.65)" }} onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={cx("sx-panel sx-pop flex max-h-[92vh] w-full flex-col rounded-b-none sm:rounded-[22px]", w)}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <h2 className="text-[1.05rem] font-[680] tracking-[-0.015em]">{title}</h2>
            {description && <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Fechar" className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-[var(--accent)] hover:text-foreground"><X className="size-4" /></button>
        </div>
        <div className="sx-scroll flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-[var(--sx-line)] px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Confirmação sem window.confirm: const confirm = useConfirm(); if (await confirm({...})) */
type ConfirmOpts = { title: string; text?: string; confirmLabel?: string; danger?: boolean };
const ConfirmCtx = React.createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const ask = React.useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => { state?.resolve(v); setState(null); };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Modal open={!!state} onClose={() => close(false)} title={state?.title || ""} description={state?.text} size="sm"
        footer={<>
          <button className="sx-btn sx-btn-ghost" onClick={() => close(false)}>Cancelar</button>
          <button className={cx("sx-btn", state?.danger ? "sx-btn-danger" : "sx-btn-accent")} onClick={() => close(true)}>{state?.confirmLabel || "Confirmar"}</button>
        </>}>
        <p className="text-sm text-muted-foreground">{state?.danger ? "Essa ação não pode ser desfeita." : "Confirme para continuar."}</p>
      </Modal>
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => React.useContext(ConfirmCtx);

export function SaveButton({ saving, children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { saving?: boolean }) {
  return (
    <button {...rest} disabled={saving || rest.disabled} className={cx("sx-btn sx-btn-accent", className)}>
      {saving && <Loader2 className="size-4 animate-spin" />} {children}
    </button>
  );
}

export function Field({ label, children, className, hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="sx-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.72rem] text-muted-foreground">{hint}</span>}
    </label>
  );
}

/* -------------------------------------------------------------- gráficos (SVG puro) */

/** Linha + área, animada ao entrar. */
export function AreaChart({ data, color = "var(--sx-in)", height = 160, format = (n: number) => String(n), labels }: {
  data: number[]; color?: string; height?: number; format?: (n: number) => string; labels?: string[];
}) {
  const [hover, setHover] = React.useState<number | null>(null);
  const W = 600, H = height, P = 6;
  const max = Math.max(1, ...data), min = 0;
  const x = (i: number) => P + (i * (W - P * 2)) / Math.max(1, data.length - 1);
  const y = (v: number) => H - P - ((v - min) / (max - min || 1)) * (H - P * 2 - 14);
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1)} ${H} L${x(0)} ${H} Z`;
  const gid = React.useId().replace(/:/g, "");
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left) / r.width) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.35" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((t) => <line key={t} x1="0" x2={W} y1={H * t} y2={H * t} stroke="rgba(148,163,184,.06)" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />)}
        <path d={area} fill={`url(#${gid})`} className="sx-fade" />
        <path d={line} fill="none" stroke={color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="sx-line-draw" style={{ ["--len" as any]: 2400 }} />
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="rgba(148,163,184,.25)" vectorEffect="non-scaling-stroke" />}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-[#161b26] px-2.5 py-1.5 text-xs shadow-lg ring-1 ring-[var(--sx-line)]"
          style={{ left: `${(hover / Math.max(1, data.length - 1)) * 100}%` }}>
          {labels?.[hover] && <p className="text-muted-foreground">{labels[hover]}</p>}
          <p className="sx-figure font-semibold">{format(data[hover])}</p>
        </div>
      )}
    </div>
  );
}

/** Barras duplas (ex.: receita × comissões) com rótulos. */
export function Bars({ items, height = 170, format = (n: number) => String(n), colors = ["var(--sx-in)", "var(--sx-out)"], legend }: {
  items: { label: string; a: number; b?: number; active?: boolean }[]; height?: number; format?: (n: number) => string; colors?: [string, string] | string[]; legend?: [string, string];
}) {
  const max = Math.max(1, ...items.flatMap((i) => [i.a, i.b || 0]));
  const [hover, setHover] = React.useState<number | null>(null);
  return (
    <div>
      {legend && (
        <div className="mb-3 flex gap-4 text-xs text-muted-foreground">
          {legend.map((l, k) => <span key={l} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: colors[k] }} />{l}</span>)}
        </div>
      )}
      <div className="flex items-end gap-2" style={{ height }}>
        {items.map((it, i) => (
          <div key={it.label + i} className="relative flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && (
              <div className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#161b26] px-2.5 py-1.5 text-xs shadow-lg ring-1 ring-[var(--sx-line)]">
                <p className="sx-figure font-semibold" style={{ color: colors[0] }}>{format(it.a)}</p>
                {it.b != null && <p className="sx-figure font-semibold" style={{ color: colors[1] }}>{format(it.b)}</p>}
              </div>
            )}
            <div className="flex h-full items-end justify-center gap-1">
              <div className="sx-bar w-full max-w-[18px] rounded-t-md" style={{ ...idx(i), height: `${(it.a / max) * 100}%`, minHeight: it.a ? 3 : 0, background: colors[0], opacity: it.active === false ? 0.55 : 1 }} />
              {it.b != null && <div className="sx-bar w-full max-w-[18px] rounded-t-md" style={{ ...idx(i), height: `${(it.b / max) * 100}%`, minHeight: it.b ? 3 : 0, background: colors[1], opacity: it.active === false ? 0.55 : 1 }} />}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {items.map((it, i) => <span key={i} className={cx("flex-1 truncate text-center text-[0.7rem]", it.active ? "font-semibold text-foreground" : "text-muted-foreground")}>{it.label}</span>)}
      </div>
    </div>
  );
}

/** Anel segmentado (participação por categoria). */
export function Donut({ parts, size = 150, center }: { parts: { label: string; value: number; color: string }[]; size?: number; center?: React.ReactNode }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = 42, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="-rotate-90" style={{ width: size, height: size }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(148,163,184,.06)" strokeWidth="11" />
        {parts.map((p, i) => {
          const len = (p.value / total) * c;
          const el = (
            <circle key={p.label + i} cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="11"
              strokeDasharray={`${Math.max(0, len - (parts.filter((x) => x.value > 0).length > 1 ? 1.2 : 0))} ${c}`} strokeLinecap="butt"
              transform={`rotate(${(acc / c) * 360} 50 50)`}
              className="sx-fade" style={{ animationDelay: `${i * 90}ms` }} />
          );
          acc += len;
          return el;
        })}
      </svg>
      {center && <div className="absolute inset-0 grid place-items-center text-center">{center}</div>}
    </div>
  );
}

/** Barra horizontal de progresso. */
export function Meter({ value, max, color = "var(--sx-in)", i = 0 }: { value: number; max: number; color?: string; i?: number }) {
  const p = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1a2030]">
      <div className="sx-barx h-full rounded-full" style={{ ...idx(i), width: `${p}%`, background: color }} />
    </div>
  );
}

/** Mini linha (sparkline). */
export function Spark({ data, color = "currentColor", w = 120, h = 36 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const max = Math.max(1, ...data), min = Math.min(0, ...data);
  const pts = data.map((v, i) => `${(i * w) / Math.max(1, data.length - 1)},${h - 2 - ((v - min) / (max - min || 1)) * (h - 4)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="sx-line-draw" style={{ ["--len" as any]: 600 }} />
    </svg>
  );
}

/** Número que conta até o valor ao aparecer. */
export function CountUp({ value, format = (n: number) => String(Math.round(n)), duration = 900 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const [v, setV] = React.useState(0);
  const from = React.useRef(0);
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(value); return; }
    const start = performance.now(), a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      setV(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(v)}</>;
}
