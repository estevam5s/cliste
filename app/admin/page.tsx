"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Loader2, ShieldAlert, Users, CreditCard, Trash2, Plus, Power, AlertTriangle, RefreshCw, CheckCircle2,
  Save, Infinity as InfinityIcon, Globe2, Download, Upload, Copy, Smartphone, Activity, TrendingUp, Hourglass, UserX, Store, Search,
} from "lucide-react";
import { ADMIN_TABS, type AdminTab } from "@/lib/admin-tabs";
import { VisitorGlobe } from "@/components/admin/visitor-globe";
import { supabase } from "@/lib/supabase";
import {
  Page, PageHeader, Panel, Stat, Chip, Empty, Skeleton, Donut, Bars, Meter, Avatar, CountUp, Field, SaveButton, useConfirm, cx, idx,
} from "@/components/dash/ui";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v || 0);
const brl2 = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const dt = (v?: string) => (v ? new Date(v).toLocaleDateString("pt-BR") : "—");


const STATUS: Record<string, { label: string; color: string }> = {
  active: { label: "Ativa", color: "#4ade80" },
  trialing: { label: "Em teste", color: "#60a5fa" },
  past_due: { label: "Pagamento pendente", color: "#fbbf24" },
  canceled: { label: "Cancelada", color: "#f87171" },
  unpaid: { label: "Não paga", color: "#f87171" },
};
const statusOf = (s?: string) => STATUS[s || ""] || { label: s || "Sem assinatura", color: "#64748b" };
const PLAN_COLORS: Record<string, string> = { inicial: "#64748b", starter: "#60a5fa", pro: "#cbd5e1", enterprise: "#4ade80", vitalicio: "#fbbf24" };

function Loading() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>;
}

export default function AdminPage() {
  const confirm = useConfirm();
  const [data, setData] = useState<any>(null);
  const [state, setState] = useState<"loading" | "ok" | "forbidden" | "anon">("loading");
  const [tab, setTab] = useState<AdminTab>("overview");
  const [finance, setFinance] = useState<any>(null);
  const [promos, setPromos] = useState<any[] | null>(null);
  const [logs, setLogs] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [perms, setPerms] = useState<any>(null);
  const [seo, setSeo] = useState<any>(null);
  const [visitors, setVisitors] = useState<any>(null);
  const [keys, setKeys] = useState<any[] | null>(null);
  const [newKey, setNewKey] = useState("");
  const [keyName, setKeyName] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [q, setQ] = useState("");
  const [fForm, setFForm] = useState({ type: "receita", category: "", description: "", amount: "", entry_date: "" });
  const [pForm, setPForm] = useState({ code: "", name: "", discount_type: "percent", discount_value: "", expires_at: "" });
  const [busy, setBusy] = useState(false);

  // A aba vem do hash (#users), usado pelos links do menu lateral.
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as AdminTab;
      setTab(ADMIN_TABS.some((t) => t.id === h) ? h : "overview");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const go = (t: AdminTab) => { window.location.hash = t === "overview" ? "" : t; setTab(t); };

  const token = async () => (await supabase.auth.getSession()).data.session?.access_token;
  const getJson = async (url: string) => {
    const t = await token();
    const r = await fetch(url, { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
    return r.ok ? r.json() : null;
  };

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setState("anon"); return; }
    const res = await fetch("/api/admin", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
    if (!res.ok) { setState("forbidden"); return; }
    setData(await res.json()); setState("ok");
  };
  useEffect(() => { load(); }, []);

  const loadFinance = async () => setFinance(await getJson("/api/admin/finance"));
  const loadPromos = async () => setPromos((await getJson("/api/admin/promotions"))?.promotions || []);
  const loadLogs = async () => setLogs(await getJson("/api/admin/logs"));
  const loadHealth = async () => { setHealth(null); setHealth(await getJson("/api/admin/health")); };
  const loadPerms = async () => setPerms(await getJson("/api/admin/permissions"));
  const loadSeo = async () => setSeo((await getJson("/api/admin/seo"))?.seo || {});
  const loadVisitors = async () => setVisitors(await getJson("/api/admin/visitors"));
  const loadKeys = async () => setKeys((await getJson("/api/admin/keys"))?.keys || []);
  useEffect(() => {
    if (state !== "ok") return;
    if (tab === "finance" && !finance) loadFinance();
    if (tab === "promotions" && !promos) loadPromos();
    if (tab === "logs" && !logs) loadLogs();
    if (tab === "health" && !health) loadHealth();
    if (tab === "permissions" && !perms) loadPerms();
    if (tab === "seo" && !seo) loadSeo();
    if (tab === "visitors" && !visitors) loadVisitors();
    if (tab === "apikeys" && !keys) loadKeys();
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [tab, state]);

  const send = async (url: string, payload: any) => {
    const t = await token();
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` }, body: JSON.stringify(payload) });
    return res.json().catch(() => ({}));
  };
  const act = async (action: string, payload: any) => {
    const d = await send("/api/admin", { action, ...payload });
    if (d.ok) { toast.success("Feito"); load(); } else toast.error(d.error || "Não foi possível concluir");
  };
  const postTo = async (url: string, payload: any, reload: () => void) => {
    setBusy(true);
    const d = await send(url, payload);
    setBusy(false);
    if (d.ok) { toast.success("Feito"); reload(); } else toast.error(d.error || "Não foi possível concluir");
  };

  const downloadBackup = async () => {
    const t = await token();
    const r = await fetch("/api/admin/backup", { headers: { Authorization: `Bearer ${t}` } });
    if (!r.ok) { toast.error("Falha ao exportar"); return; }
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a"); a.href = url; a.download = `cliste-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url); toast.success("Backup exportado");
  };
  const restoreBackup = async (file: File) => {
    let json: any;
    try { json = JSON.parse(await file.text()); } catch { toast.error("Arquivo inválido"); return; }
    if (!(await confirm({ title: "Restaurar backup?", text: "Os registros do arquivo substituem os de mesmo id. Registros que não estão no arquivo continuam.", confirmLabel: "Restaurar", danger: true }))) return;
    setRestoring(true);
    const d = await send("/api/admin/backup", json);
    setRestoring(false);
    if (d.ok) { toast.success("Backup restaurado"); load(); } else toast.error(d.error || "Falha ao restaurar");
  };
  const createKey = async () => {
    const d = await send("/api/admin/keys", { name: keyName || "Integração", scopes: ["read"] });
    if (d.api_key) { setNewKey(d.api_key); setKeyName(""); loadKeys(); } else toast.error(d.error || "Erro");
  };

  // ---------- números derivados ----------
  const view = useMemo(() => {
    if (!data) return null;
    const profiles: any[] = data.profiles || [];
    const subs: any[] = data.subscriptions || [];
    const plans: any[] = data.plans || [];
    const subBy: Record<string, any> = {};
    subs.forEach((s) => { if (!subBy[s.user_id]) subBy[s.user_id] = s; });
    const planOf = (uid: string) => subBy[uid]?.plan_slug || "inicial";
    const byPlan = plans.map((p) => ({ ...p, n: profiles.filter((u) => planOf(u.id) === p.slug).length }));
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
    const signups = months.map((m) => {
      const next = new Date(m.getFullYear(), m.getMonth() + 1, 1);
      const inM = (d?: string) => !!d && new Date(d) >= m && new Date(d) < next;
      return {
        label: m.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
        a: profiles.filter((p) => inM(p.created_at)).length,
        b: subs.filter((s) => s.plan_slug && s.plan_slug !== "inicial" && inM(s.created_at)).length,
        active: m.getMonth() === now.getMonth(),
      };
    });
    const paidSubs = subs.filter((s) => s.plan_slug && s.plan_slug !== "inicial");
    const t = data.totals || {};
    const conversion = t.users ? (t.paying / t.users) * 100 : 0;
    const arpu = t.paying ? t.mrr / t.paying : 0;
    return { profiles, subs, plans, subBy, planOf, byPlan, signups, paidSubs, t, conversion, arpu };
  }, [data]);

  if (state === "loading") return <Page><PageHeader eyebrow="Administração" title="Carregando..." /><Loading /></Page>;
  if (state !== "ok" || !view) return (
    <Page>
      <div className="grid min-h-[60vh] place-items-center">
        <Empty icon={ShieldAlert} title="Acesso restrito ao administrador" text="Esta área é só para a equipe do Cliste."
          action={<Link href={state === "anon" ? "/auth" : "/dashboard"} className="sx-btn sx-btn-accent">{state === "anon" ? "Entrar" : "Voltar ao painel"}</Link>} />
      </div>
    </Page>
  );

  const meta = ADMIN_TABS.find((x) => x.id === tab)!;
  const { t } = view;
  const users = view.profiles.filter((p) => !q || `${p.full_name} ${p.company_name} ${p.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <Page>
      <PageHeader eyebrow="Administração" title={meta.title} description={meta.description}
        actions={<button onClick={() => { load(); toast.success("Dados atualizados"); }} className="sx-btn sx-btn-ghost"><RefreshCw className="size-4" /> Atualizar</button>} />

      <div className="sx-scroll -mx-1 mb-6 flex gap-1 overflow-x-auto px-1 pb-1">
        <div className="sx-seg shrink-0">
          {ADMIN_TABS.map((x) => <button key={x.id} data-on={tab === x.id} onClick={() => go(x.id)}>{x.label}</button>)}
        </div>
      </div>

      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <section className="sx-panel sx-rise overflow-hidden">
              <div className="sx-metal sx-drop relative m-2 overflow-hidden rounded-[18px] p-5 sm:p-6">
                <svg viewBox="-100 -100 200 200" className="pointer-events-none absolute -bottom-40 -left-24 size-[22rem] opacity-[0.09]" fill="none" stroke="currentColor" strokeWidth="0.5" aria-hidden>
                  {Array.from({ length: 28 }, (_, i) => <ellipse key={i} rx="98" ry="36" transform={`rotate(${(i * 180) / 28})`} />)}
                </svg>
                <div className="relative grid gap-5 lg:grid-cols-[1fr_minmax(0,1.05fr)]">
                  <div className="flex flex-col justify-between gap-4">
                    <p className="text-[0.8125rem] font-[650] opacity-70">Receita recorrente mensal (MRR)</p>
                    <p className="sx-figure text-[2.6rem] font-[740] leading-none tracking-[-0.03em] sm:text-[3.4rem]"><CountUp value={t.mrr || 0} format={(n) => brl(n)} /></p>
                    <p className="text-[0.78rem] font-[560] opacity-60">Assinaturas ativas, valor mensal equivalente</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[["ARR", brl(t.arr)], ["Ticket por assinante", brl(view.arpu)], ["Conversão", `${view.conversion.toFixed(1)}%`], ["Barbearias", String(t.users || 0)]].map(([l, v]) => (
                      <div key={l} className="rounded-[14px] border border-black/[0.08] bg-white/45 px-3.5 py-3">
                        <p className="text-[0.74rem] font-[560] opacity-60">{l}</p>
                        <p className="sx-figure mt-1 text-[1.2rem] font-[720] leading-tight">{v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-5 pb-5 pt-3">
                <p className="mb-2 text-[0.75rem] text-muted-foreground">Cadastros e novas assinaturas · últimos 6 meses</p>
                <Bars items={view.signups} height={150} legend={["Cadastros", "Assinaturas pagas"]} />
              </div>
            </section>

            <Panel i={1} title="Barbearias por plano" meta="Plano atual de cada conta">
              {view.profiles.length === 0 ? <Empty icon={Store} title="Nenhuma barbearia ainda" /> : (
                <div className="flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
                  <Donut size={150} parts={view.byPlan.map((p) => ({ label: p.name, value: p.n, color: PLAN_COLORS[p.slug] || "#64748b" }))}
                    center={<div className="text-center"><p className="sx-figure text-2xl font-[720]">{t.users}</p><p className="text-[0.7rem] text-muted-foreground">contas</p></div>} />
                  <div className="w-full flex-1 space-y-3">
                    {view.byPlan.map((p, i) => (
                      <div key={p.slug}>
                        <div className="mb-1 flex items-center justify-between text-[0.8125rem]">
                          <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: PLAN_COLORS[p.slug] || "#64748b" }} />{p.name}</span>
                          <span className="sx-figure font-[650]">{p.n}</span>
                        </div>
                        <Meter value={p.n} max={Math.max(1, t.users)} color={PLAN_COLORS[p.slug] || "#64748b"} i={i} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat i={0} label="Pagantes" value={t.paying} icon={CreditCard} color="#4ade80" hint="assinaturas ativas" />
            <Stat i={1} label="Em teste" value={t.trialing} icon={Hourglass} color="#60a5fa" hint="7 dias grátis" />
            <Stat i={2} label="Cancelados" value={t.canceled} icon={UserX} color="#f87171" hint="churn acumulado" />
            <Stat i={3} label="Barbearias" value={t.users} icon={Users} color="#fbbf24" hint={`${view.signups[5]?.a || 0} neste mês`} />
          </div>

          <Panel i={2} title="Últimas barbearias" meta="Cadastros mais recentes" action={<button onClick={() => go("users")} className="text-[0.8125rem] font-semibold text-[var(--sx-out)] hover:underline">Ver todas</button>}>
            {view.profiles.length === 0 ? <Empty icon={Store} title="Nenhum cadastro ainda" /> : (
              <div className="divide-y divide-[var(--sx-line)]">
                {view.profiles.slice(0, 6).map((p) => {
                  const st = statusOf(view.subBy[p.id]?.status);
                  return (
                    <div key={p.id} className="flex items-center gap-3 py-3">
                      <Avatar name={p.company_name || p.full_name || p.email || "?"} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.875rem] font-[620]">{p.company_name || p.full_name || "Sem nome"}</p>
                        <p className="truncate text-[0.75rem] text-muted-foreground">{p.email}</p>
                      </div>
                      <Chip color={PLAN_COLORS[view.planOf(p.id)]}>{view.planOf(p.id)}</Chip>
                      <span className="hidden sm:inline"><Chip color={st.color} dot>{st.label}</Chip></span>
                      <span className="hidden w-24 text-right text-[0.75rem] text-muted-foreground md:inline">{dt(p.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      )}

      {tab === "users" && (
        <Panel title={`${users.length} de ${view.profiles.length} contas`} action={
          <label className="flex h-9 items-center gap-2 rounded-full bg-[#0b0e14] px-3 text-sm ring-1 ring-[var(--sx-line)]">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar barbearia ou e-mail" className="w-48 bg-transparent outline-none placeholder:text-[#64748b]" />
          </label>} bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="sx-table">
              <thead><tr><th>Barbearia</th><th>Plano</th><th>Status</th><th>Cadastro</th><th /></tr></thead>
              <tbody>
                {users.map((p) => {
                  const s = view.subBy[p.id], st = statusOf(s?.status);
                  return (
                    <tr key={p.id}>
                      <td><div className="flex items-center gap-3"><Avatar name={p.company_name || p.full_name || p.email || "?"} size={32} /><div><p className="font-[600]">{p.company_name || p.full_name || "Sem nome"}</p><p className="text-xs text-muted-foreground">{p.email}</p></div></div></td>
                      <td>
                        <select value={s?.plan_slug || "inicial"} onChange={(e) => act("set_plan", { userId: p.id, plan_slug: e.target.value })} className="sx-input h-8 w-auto py-0 text-xs">
                          {view.plans.map((pl) => <option key={pl.slug} value={pl.slug}>{pl.name}</option>)}
                        </select>
                      </td>
                      <td><Chip color={st.color} dot>{st.label}</Chip></td>
                      <td className="text-muted-foreground">{dt(p.created_at)}</td>
                      <td className="text-right">
                        <button title="Excluir conta" onClick={async () => { if (await confirm({ title: `Excluir ${p.email}?`, text: "A conta e todos os dados da barbearia serão apagados. Não dá para desfazer.", confirmLabel: "Excluir conta", danger: true })) act("delete_user", { userId: p.id }); }}
                          className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-[#f87171]/15 hover:text-[#f87171]"><Trash2 className="size-4" /></button>
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">Nenhuma conta encontrada.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === "subs" && (
        <Panel title={`${view.paidSubs.length} assinaturas pagas`} bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="sx-table">
              <thead><tr><th>Barbearia</th><th>Plano</th><th>Status</th><th>Ciclo</th><th>Renova em</th></tr></thead>
              <tbody>
                {view.paidSubs.map((s, i) => {
                  const prof = view.profiles.find((p) => p.id === s.user_id), st = statusOf(s.status);
                  return (
                    <tr key={i}>
                      <td><p className="font-[600]">{prof?.company_name || prof?.full_name || "—"}</p><p className="text-xs text-muted-foreground">{prof?.email || s.user_id?.slice(0, 8)}</p></td>
                      <td><Chip color={PLAN_COLORS[s.plan_slug]}>{s.plan_slug}</Chip></td>
                      <td><Chip color={st.color} dot>{st.label}</Chip></td>
                      <td className="text-muted-foreground">{s.billing_cycle === "yearly" ? "Anual" : s.billing_cycle === "monthly" ? "Mensal" : s.billing_cycle || "—"}</td>
                      <td className="text-muted-foreground">{dt(s.current_period_end)}</td>
                    </tr>
                  );
                })}
                {view.paidSubs.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">Nenhuma assinatura paga ainda.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === "plans" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {view.byPlan.map((p, i) => (
            <section key={p.slug} className="sx-panel sx-rise sx-hover-lift p-5" style={idx(i)}>
              <div className="flex items-center justify-between"><p className="font-[650]">{p.name}</p><Chip color={PLAN_COLORS[p.slug]}>{p.slug}</Chip></div>
              <p className="sx-figure mt-4 text-3xl font-[720]">{p.monthly_price > 0 ? brl(p.monthly_price) : "Grátis"}<span className="text-sm font-normal text-muted-foreground">{p.monthly_price > 0 ? " /mês" : ""}</span></p>
              <div className="mt-5"><div className="mb-1.5 flex justify-between text-[0.78rem] text-muted-foreground"><span>Barbearias no plano</span><span className="sx-figure font-[650] text-foreground">{p.n}</span></div><Meter value={p.n} max={Math.max(1, t.users)} color={PLAN_COLORS[p.slug]} i={i} /></div>
              <p className="mt-3 text-[0.78rem] text-muted-foreground">Receita mensal: <span className="sx-figure font-[650] text-foreground">{brl(p.n * (Number(p.monthly_price) || 0))}</span></p>
            </section>
          ))}
        </div>
      )}

      {tab === "finance" && (!finance ? <Loading /> : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {[
              { l: "Receita", v: finance.summary.receita, c: "#4ade80" },
              { l: "Despesas", v: finance.summary.despesa, c: "#f87171" },
              { l: "Custos", v: finance.summary.custo, c: "#fbbf24" },
              { l: "Investimentos", v: finance.summary.investimento, c: "#60a5fa" },
              { l: "Lucro líquido", v: finance.summary.lucro, c: finance.summary.lucro >= 0 ? "#4ade80" : "#f87171" },
              { l: "MRR (assinaturas)", v: finance.summary.mrr, c: "#cbd5e1" },
            ].map((x, i) => <Stat key={x.l} i={i} label={x.l} value={<span style={{ color: x.c }}>{brl(x.v)}</span>} />)}
          </div>
          <Panel i={2} title="Lançar movimentação" meta="Servidores, APIs, marketing e outras entradas e saídas">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Field label="Tipo"><select value={fForm.type} onChange={(e) => setFForm({ ...fForm, type: e.target.value })} className="sx-input"><option value="receita">Receita</option><option value="despesa">Despesa</option><option value="custo">Custo</option><option value="investimento">Investimento</option></select></Field>
              <Field label="Categoria"><input placeholder="Servidor, API..." value={fForm.category} onChange={(e) => setFForm({ ...fForm, category: e.target.value })} className="sx-input" /></Field>
              <Field label="Descrição"><input value={fForm.description} onChange={(e) => setFForm({ ...fForm, description: e.target.value })} className="sx-input" /></Field>
              <Field label="Valor (R$)"><input type="number" value={fForm.amount} onChange={(e) => setFForm({ ...fForm, amount: e.target.value })} className="sx-input" /></Field>
              <Field label="Data"><input type="date" value={fForm.entry_date} onChange={(e) => setFForm({ ...fForm, entry_date: e.target.value })} className="sx-input" /></Field>
            </div>
            <SaveButton saving={busy} disabled={!fForm.amount} className="mt-4" onClick={() => postTo("/api/admin/finance", { action: "add", ...fForm }, () => { loadFinance(); setFForm({ ...fForm, category: "", description: "", amount: "" }); })}><Plus className="size-4" /> Lançar</SaveButton>
          </Panel>
          <Panel i={3} title="Movimentações" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="sx-table">
                <thead><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Descrição</th><th className="text-right">Valor</th><th /></tr></thead>
                <tbody>
                  {finance.entries.map((e: any) => (
                    <tr key={e.id}>
                      <td className="text-muted-foreground">{dt(e.entry_date)}</td>
                      <td><Chip color={e.type === "receita" ? "#4ade80" : e.type === "investimento" ? "#60a5fa" : "#f87171"}>{e.type}</Chip></td>
                      <td>{e.category || "—"}</td>
                      <td className="text-muted-foreground">{e.description || "—"}</td>
                      <td className={cx("sx-figure text-right font-[650]", e.type === "receita" ? "sx-text-in" : "sx-text-out")}>{e.type === "receita" ? "+" : "−"}{brl2(e.amount)}</td>
                      <td className="text-right"><button onClick={() => postTo("/api/admin/finance", { action: "delete", id: e.id }, loadFinance)} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[#f87171]/15 hover:text-[#f87171]"><Trash2 className="size-4" /></button></td>
                    </tr>
                  ))}
                  {finance.entries.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Nenhuma movimentação registrada.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ))}

      {tab === "promotions" && (
        <div className="space-y-5">
          <Panel title="Novo cupom" meta="O código é criado no Stripe e funciona automaticamente no checkout.">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Field label="Código"><input placeholder="BEMVINDO" value={pForm.code} onChange={(e) => setPForm({ ...pForm, code: e.target.value.toUpperCase() })} className="sx-input font-mono" /></Field>
              <Field label="Nome interno"><input value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} className="sx-input" /></Field>
              <Field label="Tipo"><select value={pForm.discount_type} onChange={(e) => setPForm({ ...pForm, discount_type: e.target.value })} className="sx-input"><option value="percent">Percentual (%)</option><option value="amount">Valor fixo (R$)</option></select></Field>
              <Field label={pForm.discount_type === "percent" ? "Desconto (%)" : "Desconto (R$)"}><input type="number" value={pForm.discount_value} onChange={(e) => setPForm({ ...pForm, discount_value: e.target.value })} className="sx-input" /></Field>
              <Field label="Expira em"><input type="date" value={pForm.expires_at} onChange={(e) => setPForm({ ...pForm, expires_at: e.target.value })} className="sx-input" /></Field>
            </div>
            <SaveButton saving={busy} disabled={!pForm.code || !pForm.discount_value} className="mt-4" onClick={() => postTo("/api/admin/promotions", { action: "create", ...pForm }, () => { loadPromos(); setPForm({ code: "", name: "", discount_type: "percent", discount_value: "", expires_at: "" }); })}><Plus className="size-4" /> Criar cupom</SaveButton>
          </Panel>
          {!promos ? <Loading /> : promos.length === 0 ? <Panel><Empty icon={CreditCard} title="Nenhum cupom criado ainda" /></Panel> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {promos.map((p: any, i: number) => (
                <section key={p.id} className={cx("sx-panel sx-rise p-5", !p.active && "opacity-60")} style={idx(i)}>
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-mono text-lg font-[700]">{p.code}</p><p className="text-xs text-muted-foreground">{p.name || "Sem nome"}</p></div>
                    <Chip color="#4ade80">{p.discount_type === "percent" ? `${p.discount_value}%` : brl(p.discount_value)}</Chip>
                  </div>
                  <p className="mt-3 text-[0.75rem] text-muted-foreground">{p.expires_at ? `Expira em ${dt(p.expires_at)}` : "Sem expiração"} · {p.active ? "ativo" : "inativo"}</p>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => postTo("/api/admin/promotions", { action: "toggle", id: p.id }, loadPromos)} className="sx-btn sx-btn-ghost h-8 px-3 text-xs"><Power className="size-3.5" /> {p.active ? "Desativar" : "Ativar"}</button>
                    <button onClick={async () => { if (await confirm({ title: `Remover o cupom ${p.code}?`, confirmLabel: "Remover", danger: true })) postTo("/api/admin/promotions", { action: "delete", id: p.id }, loadPromos); }} className="sx-btn sx-btn-danger h-8 px-3 text-xs"><Trash2 className="size-3.5" /> Remover</button>
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "logs" && (!logs ? <Loading /> : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat i={0} label="Eventos" value={logs.counts.total} icon={Activity} />
            <Stat i={1} label="Alertas" value={logs.counts.warn} icon={AlertTriangle} color="#fbbf24" />
            <Stat i={2} label="Erros" value={logs.counts.error} icon={AlertTriangle} color="#f87171" />
          </div>
          {logs.suspicious.length > 0 && (
            <section className="sx-panel border border-[#f87171]/40 p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-[650] text-[#f87171]"><AlertTriangle className="size-4" /> Possível força bruta ou acesso indevido (24h)</h3>
              <div className="flex flex-wrap gap-2">{logs.suspicious.map((s: any) => <Chip key={s.ip} color="#f87171">{s.ip} · {s.tentativas} tentativas</Chip>)}</div>
            </section>
          )}
          <Panel title="Últimos eventos" action={<button onClick={loadLogs} className="sx-btn sx-btn-ghost h-8 px-3 text-xs"><RefreshCw className="size-3.5" /> Atualizar</button>} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="sx-table">
                <thead><tr><th>Quando</th><th>Nível</th><th>Ação</th><th>Por</th><th>Alvo</th><th>IP</th></tr></thead>
                <tbody>
                  {logs.logs.map((l: any) => (
                    <tr key={l.id}>
                      <td className="whitespace-nowrap text-muted-foreground">{new Date(l.created_at).toLocaleString("pt-BR")}</td>
                      <td><Chip color={l.level === "error" ? "#f87171" : l.level === "warn" ? "#fbbf24" : "#64748b"}>{l.level}</Chip></td>
                      <td className="font-[600]">{l.action}</td>
                      <td className="text-muted-foreground">{l.actor_email || "—"}</td>
                      <td className="text-muted-foreground">{l.target || "—"}</td>
                      <td className="font-mono text-xs text-muted-foreground">{l.ip || "—"}</td>
                    </tr>
                  ))}
                  {logs.logs.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Nenhum log ainda.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ))}

      {tab === "health" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {health && <Chip color={health.overall === "operacional" ? "#4ade80" : "#f87171"} dot>{health.overall === "operacional" ? "Tudo operacional" : health.overall}</Chip>}
              {health && <span className="text-xs text-muted-foreground">verificado às {new Date(health.checked_at).toLocaleTimeString("pt-BR")}</span>}
            </div>
            <button onClick={loadHealth} className="sx-btn sx-btn-ghost"><RefreshCw className="size-4" /> Verificar agora</button>
          </div>
          {!health ? <Loading /> : (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {health.services.map((s: any, i: number) => {
                const ok = s.status === "ok", idle = s.status === "idle";
                const c = ok ? "#4ade80" : idle ? "#64748b" : "#f87171";
                return (
                  <section key={s.key} className="sx-panel sx-rise p-5" style={idx(i)}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-[620]">{s.label}</p>
                      <Chip color={c} dot>{ok ? "Operacional" : idle ? "Ocioso" : "Fora do ar"}</Chip>
                    </div>
                    <p className="mt-3 text-[0.78rem] text-muted-foreground">
                      {s.latency != null && `Latência ${s.latency} ms`}
                      {s.last_event_min != null && ` · último evento há ${s.last_event_min} min`}
                      {s.note && ` · ${s.note}`}
                      {s.error && <span className="text-[#f87171]"> · {s.error}</span>}
                    </p>
                    {s.latency != null && <div className="mt-3"><Meter value={Math.min(s.latency, 1500)} max={1500} color={s.latency < 400 ? "#4ade80" : s.latency < 900 ? "#fbbf24" : "#f87171"} /></div>}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "permissions" && (!perms ? <Loading /> : (
        <div className="space-y-5">
          <Panel title="Limites por plano" meta="∞ significa ilimitado" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="sx-table">
                <thead><tr><th>Limite</th>{perms.plans.map((p: any) => <th key={p.slug} className="text-center">{p.name}</th>)}</tr></thead>
                <tbody>
                  {perms.limitKeys.map((k: string) => (
                    <tr key={k}>
                      <td className="font-[600] capitalize">{k}</td>
                      {perms.plans.map((p: any) => {
                        const v = p.limits?.[k];
                        return <td key={p.slug} className="text-center">{v === -1 || v == null ? <InfinityIcon className="mx-auto size-4 text-[var(--sx-in)]" /> : <span className="sx-figure">{v}</span>}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Acesso efetivo por conta" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="sx-table">
                <thead><tr><th>Conta</th><th>Plano</th>{perms.limitKeys.map((k: string) => <th key={k} className="text-center capitalize">{k}</th>)}</tr></thead>
                <tbody>
                  {perms.users.map((u: any) => (
                    <tr key={u.id}>
                      <td><p className="font-[600]">{u.name || "—"}</p><p className="text-xs text-muted-foreground">{u.email}</p></td>
                      <td><Chip color="#cbd5e1">{u.plan_name}</Chip></td>
                      {perms.limitKeys.map((k: string) => { const v = u.limits?.[k]; return <td key={k} className="sx-figure text-center">{v === -1 || v == null ? "∞" : v}</td>; })}
                    </tr>
                  ))}
                  {perms.users.length === 0 && <tr><td colSpan={2 + perms.limitKeys.length} className="py-10 text-center text-muted-foreground">Nenhuma conta ainda.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ))}

      {tab === "seo" && (!seo ? <Loading /> : (
        <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <Panel title="Meta tags e Open Graph">
            <div className="space-y-4">
              {[
                { k: "meta_title", l: "Título nas buscas", ph: "Até 60 caracteres", max: 60 },
                { k: "meta_description", l: "Descrição nas buscas", ph: "Até 155 caracteres", area: true, max: 155 },
                { k: "keywords", l: "Palavras-chave (separadas por vírgula)", ph: "barbearia, agenda, ..." },
                { k: "og_image", l: "Imagem Open Graph (URL)", ph: "https://.../og.png" },
                { k: "twitter_handle", l: "Perfil no X", ph: "@cliste" },
                { k: "canonical_base", l: "URL canônica", ph: "https://seudominio.com" },
              ].map((f) => (
                <Field key={f.k} label={f.l} hint={f.max ? `${(seo[f.k] || "").length}/${f.max}` : undefined}>
                  {f.area
                    ? <textarea rows={3} value={seo[f.k] || ""} onChange={(e) => setSeo({ ...seo, [f.k]: e.target.value })} placeholder={f.ph} className="sx-input" />
                    : <input value={seo[f.k] || ""} onChange={(e) => setSeo({ ...seo, [f.k]: e.target.value })} placeholder={f.ph} className="sx-input" />}
                </Field>
              ))}
            </div>
          </Panel>
          <div className="space-y-5">
            <Panel i={1} title="Prévia no Google">
              <div className="rounded-[14px] bg-white p-4 text-left">
                <p className="truncate text-[0.75rem] text-[#4d5156]">{seo.canonical_base || "cliste-saas.vercel.app"}</p>
                <p className="mt-0.5 truncate text-[1.1rem] text-[#1a0dab]">{seo.meta_title || "Título da página"}</p>
                <p className="mt-0.5 line-clamp-2 text-[0.8125rem] text-[#4d5156]">{seo.meta_description || "Descrição que aparece nos resultados de busca."}</p>
              </div>
            </Panel>
            <Panel i={2} title="Google">
              <div className="space-y-4">
                {[{ k: "ga_id", l: "Google Analytics", ph: "G-XXXXXXXXXX" }, { k: "gtm_id", l: "Google Tag Manager", ph: "GTM-XXXXXXX" }, { k: "gsc_verification", l: "Search Console (verificação)", ph: "código" }].map((f) => (
                  <Field key={f.k} label={f.l}><input value={seo[f.k] || ""} onChange={(e) => setSeo({ ...seo, [f.k]: e.target.value })} placeholder={f.ph} className="sx-input font-mono" /></Field>
                ))}
                <p className="text-xs text-muted-foreground">Gerados automaticamente: <a href="/sitemap.xml" target="_blank" className="text-[var(--sx-out)] hover:underline">sitemap.xml</a> e <a href="/robots.txt" target="_blank" className="text-[var(--sx-out)] hover:underline">robots.txt</a></p>
              </div>
            </Panel>
            <SaveButton saving={busy} onClick={() => postTo("/api/admin/seo", seo, loadSeo)}><Save className="size-4" /> Salvar SEO</SaveButton>
          </div>
        </div>
      ))}

      {tab === "visitors" && (!visitors ? <Loading /> : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat i={0} label="Visitas" value={visitors.total} icon={Activity} />
            <Stat i={1} label="Últimas 24h" value={visitors.last24h} icon={TrendingUp} color="#4ade80" />
            <Stat i={2} label="Países" value={visitors.byCountry.length} icon={Globe2} color="#60a5fa" />
            <Stat i={3} label="Pontos no globo" value={visitors.points.length} icon={Globe2} color="#fbbf24" />
          </div>
          <section className="sx-panel sx-rise overflow-hidden p-2"><VisitorGlobe points={visitors.points} /></section>
          <div className="grid gap-4 lg:grid-cols-3">
            {[{ title: "Por país", icon: Globe2, data: visitors.byCountry }, { title: "Dispositivos", icon: Smartphone, data: visitors.byDevice }, { title: "Navegadores", icon: Activity, data: visitors.byBrowser }].map((col, ci) => {
              const max = Math.max(1, ...col.data.map((x: any) => x.n));
              return (
                <Panel key={col.title} i={ci} title={col.title}>
                  <div className="space-y-3">
                    {col.data.slice(0, 8).map((x: any, i: number) => (
                      <div key={x.name}><div className="mb-1 flex justify-between text-[0.8125rem]"><span>{x.name}</span><span className="sx-figure font-[650]">{x.n}</span></div><Meter value={x.n} max={max} i={i} /></div>
                    ))}
                    {col.data.length === 0 && <p className="text-sm text-muted-foreground">Sem dados ainda.</p>}
                  </div>
                </Panel>
              );
            })}
          </div>
        </div>
      ))}

      {tab === "apikeys" && (
        <div className="space-y-5">
          <Panel title="Nova chave" meta={<>Outros sistemas consultam <code className="text-[var(--sx-out)]">GET /api/v1/stats</code> com o header <code>x-api-key</code>.</>}>
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Nome" className="w-full max-w-xs"><input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Integração BI" className="sx-input" /></Field>
              <button onClick={createKey} className="sx-btn sx-btn-accent"><Plus className="size-4" /> Gerar chave</button>
            </div>
            {newKey && (
              <div className="mt-4 rounded-[14px] border border-[var(--sx-in)]/40 bg-[var(--sx-in)]/10 p-4">
                <p className="text-xs text-[var(--sx-in)]">Copie agora. Esta chave não aparece de novo.</p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 break-all font-mono text-sm">{newKey}</code>
                  <button onClick={() => { navigator.clipboard.writeText(newKey); toast.success("Copiada"); }} className="grid size-8 place-items-center rounded-full hover:bg-[var(--accent)]"><Copy className="size-4" /></button>
                </div>
              </div>
            )}
          </Panel>
          <Panel i={1} title="Chaves criadas" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="sx-table">
                <thead><tr><th>Nome</th><th>Prefixo</th><th>Escopos</th><th>Último uso</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {(keys || []).map((k: any) => (
                    <tr key={k.id}>
                      <td className="font-[600]">{k.name}</td>
                      <td className="font-mono text-xs text-muted-foreground">{k.key_prefix}...</td>
                      <td className="text-muted-foreground">{(k.scopes || []).join(", ")}</td>
                      <td className="text-muted-foreground">{k.last_used_at ? new Date(k.last_used_at).toLocaleString("pt-BR") : "nunca"}</td>
                      <td><Chip color={k.active ? "#4ade80" : "#64748b"} dot>{k.active ? "Ativa" : "Inativa"}</Chip></td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <button title="Ativar ou desativar" onClick={() => postTo("/api/admin/keys", { action: "toggle", id: k.id }, loadKeys)} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--accent)]"><Power className="size-4" /></button>
                          <button title="Remover" onClick={async () => { if (await confirm({ title: `Remover a chave ${k.name}?`, confirmLabel: "Remover", danger: true })) postTo("/api/admin/keys", { action: "delete", id: k.id }, loadKeys); }} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[#f87171]/15 hover:text-[#f87171]"><Trash2 className="size-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {keys && keys.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Nenhuma chave criada ainda.</td></tr>}
                  {!keys && <tr><td colSpan={6} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {tab === "backup" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Exportar backup" meta="Arquivo JSON com contas, assinaturas, finanças, SEO, cupons e configurações.">
            <button onClick={downloadBackup} className="sx-btn sx-btn-accent"><Download className="size-4" /> Baixar backup (.json)</button>
          </Panel>
          <Panel i={1} title="Restaurar backup" meta="Recupera os dados de um arquivo exportado. Registros com o mesmo id são substituídos.">
            <label className="sx-btn sx-btn-ghost cursor-pointer">
              {restoring ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Selecionar arquivo
              <input type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) restoreBackup(f); e.target.value = ""; }} />
            </label>
          </Panel>
        </div>
      )}
    </Page>
  );
}
