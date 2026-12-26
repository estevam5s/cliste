"use client";

// Camada de dados do painel da barbearia. Usa só as tabelas que já existem no
// Supabase (services, professionals, leads, appointments, conversations) com RLS por user_id.
// O vínculo agendamento → serviço/barbeiro/pagamento vai num bloco de metadados no
// fim de `appointments.notes` (invisível na UI), porque a tabela não tem essas colunas.

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type Service = { id: string; name: string; category: string | null; price: number; duration_minutes: number; active: boolean | null; created_at: string };
export type Professional = { id: string; name: string; role: string | null; phone: string | null; commission_pct: number | null; active: boolean | null; created_at: string };
export type Client = { id: string; name: string; email: string | null; phone: string | null; status: string | null; source: string | null; value: number | null; notes: string | null; created_at: string };
export type Conversation = { id: string; name: string; email: string | null; phone: string | null; status: string | null; channel: string | null; value: number | null; last_message: string | null; created_at: string };

export type ApptStatus = "agendado" | "confirmado" | "concluido" | "cancelado" | "faltou";
export type PayMethod = "pix" | "dinheiro" | "credito" | "debito";
export type ApptMeta = { service_id?: string; service?: string; professional_id?: string; professional?: string; duration?: number; payment?: PayMethod; client_id?: string };
export type Appointment = {
  id: string; name: string; email: string | null; phone: string | null; status: ApptStatus; scheduled_at: string | null;
  value: number | null; notes: string | null; created_at: string;
  // derivados
  note: string; meta: ApptMeta;
};

const META_RE = /\n?\[\[cliste:(\{[\s\S]*\})\]\]\s*$/;
export function splitNotes(notes: string | null): { note: string; meta: ApptMeta } {
  if (!notes) return { note: "", meta: {} };
  const m = notes.match(META_RE);
  if (!m) return { note: notes, meta: {} };
  try { return { note: notes.replace(META_RE, "").trim(), meta: JSON.parse(m[1]) }; } catch { return { note: notes, meta: {} }; }
}
export function joinNotes(note: string, meta: ApptMeta): string | null {
  const clean = Object.fromEntries(Object.entries(meta).filter(([, v]) => v !== undefined && v !== "" && v !== null));
  const body = (note || "").trim();
  if (!Object.keys(clean).length) return body || null;
  return `${body}${body ? "\n" : ""}[[cliste:${JSON.stringify(clean)}]]`;
}

/* ------------------------------------------------------------- formatação */
const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brl0Fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const brl = (n: number | null | undefined) => brlFmt.format(Number(n) || 0);
export const brl0 = (n: number | null | undefined) => brl0Fmt.format(Number(n) || 0);
export const pct = (n: number) => `${(Number.isFinite(n) ? n : 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
export const onlyDigits = (s: string | null | undefined) => (s || "").replace(/\D/g, "");
export const waLink = (phone: string | null | undefined, text = "") => {
  let d = onlyDigits(phone);
  if (!d) return null;
  if (d.length <= 11) d = `55${d}`;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};
export const fmtPhone = (s: string | null | undefined) => {
  const d = onlyDigits(s);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return s || "";
};
export const initials = (name: string | null | undefined) =>
  (name || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("") || "?";

export const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const startOfWeek = (d: Date) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
export const timeOf = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "--:--");
export const dateOf = (iso: string | null, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", opts) : "";
export const dayLabel = (d: Date, today = new Date()) => {
  const a = isoDay(d), t = isoDay(today);
  if (a === t) return "Hoje";
  if (a === isoDay(addDays(today, 1))) return "Amanhã";
  if (a === isoDay(addDays(today, -1))) return "Ontem";
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" });
};
/** Valor para <input type="datetime-local"> a partir de ISO, no fuso local. */
export const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${isoDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/* ------------------------------------------------------------- status */
export const STATUS: Record<ApptStatus, { label: string; color: string }> = {
  agendado: { label: "Agendado", color: "#60a5fa" },
  confirmado: { label: "Confirmado", color: "#4ade80" },
  concluido: { label: "Concluído", color: "#e2e8f0" },
  cancelado: { label: "Cancelado", color: "#f87171" },
  faltou: { label: "Faltou", color: "#fbbf24" },
};
export const PAY: Record<PayMethod, string> = { pix: "Pix", dinheiro: "Dinheiro", credito: "Crédito", debito: "Débito" };
export const CLIENT_STATUS: Record<string, { label: string; color: string }> = {
  novo: { label: "Novo", color: "#60a5fa" },
  ativo: { label: "Ativo", color: "#4ade80" },
  vip: { label: "VIP", color: "#fbbf24" },
  inativo: { label: "Inativo", color: "#94a3b8" },
};
export const TONES = ["#cbd5e1", "#4ade80", "#60a5fa", "#fbbf24", "#e2e8f0", "#c084fc"];
export const toneOf = (key: string) => {
  let h = 0;
  for (const ch of key || "") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
};

/* ------------------------------------------------------------- dados */
export type BarberData = {
  userId: string | null;
  services: Service[];
  professionals: Professional[];
  clients: Client[];
  appointments: Appointment[];
  loading: boolean;
  reload: () => Promise<void>;
};

const normAppt = (a: any): Appointment => {
  const { note, meta } = splitNotes(a.notes);
  const status = (["agendado", "confirmado", "concluido", "cancelado", "faltou"].includes(a.status) ? a.status : "agendado") as ApptStatus;
  return { ...a, status, value: a.value == null ? null : Number(a.value), note, meta };
};

/** Carrega tudo de uma vez (as tabelas são pequenas por barbearia) e mantém atualizado. */
export function useBarberData(opts: { appointmentsSince?: Date } = {}): BarberData {
  const [state, setState] = useState<Omit<BarberData, "reload">>({
    userId: null, services: [], professionals: [], clients: [], appointments: [], loading: true,
  });
  const sinceIso = opts.appointmentsSince?.toISOString();

  const reload = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setState((s) => ({ ...s, loading: false })); return; }
    let apptQ = supabase.from("appointments").select("*").eq("user_id", user.id).order("scheduled_at", { ascending: true }).limit(5000);
    if (sinceIso) apptQ = apptQ.gte("scheduled_at", sinceIso);
    const [s, p, c, a] = await Promise.all([
      supabase.from("services").select("*").eq("user_id", user.id).order("name"),
      supabase.from("professionals").select("*").eq("user_id", user.id).order("name"),
      supabase.from("leads").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5000),
      apptQ,
    ]);
    setState({
      userId: user.id,
      services: (s.data || []).map((x: any) => ({ ...x, price: Number(x.price) || 0, duration_minutes: Number(x.duration_minutes) || 30 })),
      professionals: (p.data || []).map((x: any) => ({ ...x, commission_pct: x.commission_pct == null ? null : Number(x.commission_pct) })),
      clients: c.data || [],
      appointments: (a.data || []).map(normAppt),
      loading: false,
    });
  }, [sinceIso]);

  useEffect(() => {
    reload();
    // tempo real: qualquer mudança nas tabelas da barbearia recarrega a tela
    const ch = supabase
      .channel(`cliste-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () => reload())
      .subscribe();
    const onFocus = () => reload();
    window.addEventListener("focus", onFocus);
    return () => { supabase.removeChannel(ch); window.removeEventListener("focus", onFocus); };
  }, [reload]);

  return { ...state, reload };
}

/** Receita realizada de um agendamento (só concluídos contam como dinheiro no caixa). */
export const revenueOf = (a: Appointment) => (a.status === "concluido" ? Number(a.value) || 0 : 0);
export const sumBy = <T,>(list: T[], f: (x: T) => number) => list.reduce((s, x) => s + f(x), 0);
export const inRange = (iso: string | null, from: Date, to: Date) => {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= from.getTime() && t < to.getTime();
};

/** Exporta linhas como CSV (separador ; para abrir certo no Excel pt-BR). */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: any) => {
    const cru = v == null ? "" : String(v);
    // texto que começa com = + - @ viraria fórmula no Excel; número negativo passa
    const s = /^[=+\-@\t\r]/.test(cru) && !/^-?[\d.,]+$/.test(cru) ? `'${cru}` : cru;
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob(["\ufeff" + rows.map((r) => r.map(esc).join(";")).join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------- configurações da barbearia */
export type ShopSettings = {
  shop_name: string; phone: string; address: string; instagram: string;
  open_days: number[]; open_time: string; close_time: string; slot_minutes: number;
  ai_enabled: boolean; ai_tone: "amigavel" | "profissional" | "descontraido"; ai_language: "pt-BR" | "en" | "es";
  reminder_hours: number; confirm_message: string; reminder_message: string;
  payments: PayMethod[];
  notify_new_booking: boolean; notify_cancel: boolean; notify_daily_summary: boolean;
};
export const DEFAULT_SETTINGS: ShopSettings = {
  shop_name: "", phone: "", address: "", instagram: "",
  open_days: [1, 2, 3, 4, 5, 6], open_time: "09:00", close_time: "20:00", slot_minutes: 30,
  ai_enabled: true, ai_tone: "amigavel", ai_language: "pt-BR",
  reminder_hours: 3,
  confirm_message: "Olá {cliente}! Seu horário na {barbearia} está confirmado: {servico} com {barbeiro} em {data} às {hora}. Até lá!",
  reminder_message: "Oi {cliente}, passando para lembrar do seu horário hoje às {hora} na {barbearia}. Se não puder vir, responda aqui para remarcar.",
  payments: ["pix", "dinheiro", "credito", "debito"],
  notify_new_booking: true, notify_cancel: true, notify_daily_summary: false,
};
/** As configurações vivem em auth.users.user_metadata.shop (por usuário, sem tabela extra). */
export async function loadSettings(): Promise<ShopSettings> {
  const { data: { user } } = await supabase.auth.getUser();
  return { ...DEFAULT_SETTINGS, ...((user?.user_metadata as any)?.shop || {}) };
}
export async function saveSettings(s: ShopSettings) {
  return supabase.auth.updateUser({ data: { shop: s } });
}
export function fillTemplate(tpl: string, a: Appointment, shop: string) {
  const d = a.scheduled_at ? new Date(a.scheduled_at) : null;
  return tpl
    .replaceAll("{cliente}", (a.name || "").split(" ")[0])
    .replaceAll("{barbearia}", shop || "barbearia")
    .replaceAll("{servico}", a.meta.service || "seu atendimento")
    .replaceAll("{barbeiro}", a.meta.professional || "nossa equipe")
    .replaceAll("{data}", d ? d.toLocaleDateString("pt-BR") : "")
    .replaceAll("{hora}", d ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "");
}
