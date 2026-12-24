"use client"

import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Contact, Plus, Pencil, Trash2, Percent, Wallet, Users, MessageCircle, Download } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useBarberData, type Professional, brl, brl0, startOfMonth, addDays, inRange, revenueOf, sumBy, waLink, fmtPhone, downloadCsv } from "@/lib/barber"
import { Page, PageHeader, Panel, Modal, Field, SaveButton, Toggle, Empty, Skeleton, Stat, Avatar, Meter, Seg, cx, idx, useConfirm } from "@/components/dash/ui"

type Form = { id?: string; name: string; role: string; phone: string; commission_pct: string; active: boolean }
const blank: Form = { name: "", role: "Barbeiro", phone: "", commission_pct: "40", active: true }

export default function BarbeirosPage() {
  const since = useMemo(() => { const d = startOfMonth(new Date()); d.setMonth(d.getMonth() - 1); return d }, [])
  const data = useBarberData({ appointmentsSince: since })
  const confirm = useConfirm()
  const [period, setPeriod] = useState<"mes" | "anterior">("mes")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Form>(blank)
  const [saving, setSaving] = useState(false)

  const [from, to] = useMemo(() => {
    const m = startOfMonth(new Date())
    return period === "mes" ? [m, addDays(new Date(), 1)] : [startOfMonth(addDays(m, -1)), m]
  }, [period])

  const stats = useMemo(() => {
    const map = new Map<string, { n: number; total: number; lost: number; clients: Set<string>; minutes: number }>()
    for (const a of data.appointments) {
      if (!a.meta.professional_id || !inRange(a.scheduled_at, from, to)) continue
      const s = map.get(a.meta.professional_id) || { n: 0, total: 0, lost: 0, clients: new Set(), minutes: 0 }
      if (a.status === "concluido") { s.n++; s.total += revenueOf(a); s.clients.add(a.phone || a.name); s.minutes += a.meta.duration || 30 }
      if (a.status === "faltou" || a.status === "cancelado") s.lost++
      map.set(a.meta.professional_id, s)
    }
    return map
  }, [data.appointments, from, to])

  const team = data.professionals.map((p) => {
    const s = stats.get(p.id)
    const total = s?.total || 0
    return { p, n: s?.n || 0, total, commission: total * ((p.commission_pct || 0) / 100), clients: s?.clients.size || 0, lost: s?.lost || 0, hours: (s?.minutes || 0) / 60 }
  }).sort((a, b) => b.total - a.total)
  const top = team[0]?.total || 1
  const totalCommission = sumBy(team, (t) => t.commission)
  const totalRevenue = sumBy(team, (t) => t.total)

  const save = async () => {
    if (!form.name.trim()) return toast.error("Informe o nome.")
    const pctN = Number(form.commission_pct)
    if (!(pctN >= 0 && pctN <= 100)) return toast.error("Comissão entre 0 e 100%.")
    setSaving(true)
    const payload = { user_id: data.userId, name: form.name.trim(), role: form.role || null, phone: form.phone || null, commission_pct: pctN, active: form.active }
    const r = form.id ? await supabase.from("professionals").update(payload).eq("id", form.id) : await supabase.from("professionals").insert(payload)
    setSaving(false)
    if (r.error) return toast.error("Não foi possível salvar.")
    toast.success(form.id ? "Barbeiro atualizado." : "Barbeiro adicionado à equipe.")
    setOpen(false); data.reload()
  }
  const remove = async (p: Professional) => {
    if (!(await confirm({ title: `Remover ${p.name}?`, text: "O histórico de atendimentos continua no relatório com o nome dele.", confirmLabel: "Remover", danger: true }))) return
    const { error } = await supabase.from("professionals").delete().eq("id", p.id)
    if (error) return toast.error("Não foi possível remover.")
    toast.success("Barbeiro removido."); data.reload()
  }
  const toggle = async (p: Professional, v: boolean) => { await supabase.from("professionals").update({ active: v }).eq("id", p.id); data.reload() }

  const exportCsv = () => downloadCsv(`comissoes-${period}.csv`, [
    ["Barbeiro", "Atendimentos", "Faturamento", "Comissão %", "Comissão a pagar"],
    ...team.map((t) => [t.p.name, t.n, t.total.toFixed(2).replace(".", ","), t.p.commission_pct ?? 0, t.commission.toFixed(2).replace(".", ",")]),
  ])

  return (
    <Page>
      <PageHeader eyebrow="Equipe" title="Barbeiros" description="Produção, comissão a pagar e ocupação de cada cadeira, a partir dos atendimentos concluídos."
        actions={<>
          <Seg value={period} onChange={setPeriod} options={[{ value: "mes", label: "Este mês" }, { value: "anterior", label: "Mês passado" }]} />
          <button className="sx-btn sx-btn-ghost" onClick={exportCsv}><Download className="size-4" /> Comissões</button>
          <button className="sx-btn sx-btn-accent" onClick={() => { setForm(blank); setOpen(true) }}><Plus className="size-4" /> Adicionar</button>
        </>} />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat i={1} label="Barbeiros ativos" value={data.professionals.filter((p) => p.active !== false).length} icon={Users} color="#60a5fa" hint={`${data.professionals.length} na equipe`} />
        <Stat i={2} label="Produção da equipe" value={brl0(totalRevenue)} icon={Wallet} color="#4ade80" hint={period === "mes" ? "neste mês" : "no mês passado"} />
        <Stat i={3} label="Comissões a pagar" value={brl0(totalCommission)} icon={Percent} color="#cbd5e1" hint={totalRevenue ? `${((totalCommission / totalRevenue) * 100).toFixed(0)}% da produção` : "—"} />
      </div>

      {data.loading ? <Skeleton className="h-72 rounded-[22px]" /> : team.length === 0 ? (
        <Panel><Empty icon={Contact} title="Sua equipe está vazia" text="Adicione os barbeiros com a comissão de cada um. Na agenda, cada um ganha a própria coluna."
          action={<button className="sx-btn sx-btn-accent" onClick={() => { setForm(blank); setOpen(true) }}><Plus className="size-4" /> Adicionar barbeiro</button>} /></Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {team.map((t, i) => {
            const wa = waLink(t.p.phone)
            return (
              <article key={t.p.id} className={cx("sx-panel sx-rise p-5", t.p.active === false && "opacity-60")} style={idx(i)}>
                <div className="flex items-start gap-4">
                  <Avatar name={t.p.name} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-[1.05rem] font-[680]">{t.p.name}</h3>
                      {i === 0 && t.total > 0 && <span className="sx-chip" style={{ ["--c" as any]: "#fbbf24" }}>Destaque</span>}
                    </div>
                    <p className="text-[0.8rem] text-muted-foreground">{t.p.role || "Barbeiro"} · {t.p.commission_pct ?? 0}% de comissão{t.p.phone ? ` · ${fmtPhone(t.p.phone)}` : ""}</p>
                  </div>
                  <Toggle checked={t.p.active !== false} onChange={(v) => toggle(t.p, v)} label="Ativo" />
                </div>
                <div className="mt-5 grid grid-cols-4 gap-3 text-center">
                  {[["Atend.", String(t.n)], ["Produção", brl0(t.total)], ["Comissão", brl0(t.commission)], ["Clientes", String(t.clients)]].map(([l, v]) => (
                    <div key={l} className="sx-raised px-2 py-3"><p className="sx-figure text-[1rem] font-[700]">{v}</p><p className="mt-0.5 text-[0.7rem] text-muted-foreground">{l}</p></div>
                  ))}
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-[0.75rem] text-muted-foreground"><span>Participação na produção</span><span>{t.hours.toFixed(1)} h de cadeira · {t.lost} faltas/cancel.</span></div>
                  <Meter value={t.total} max={top} color="var(--sx-out)" i={i} />
                </div>
                <div className="mt-4 flex gap-2">
                  <button className="sx-btn sx-btn-ghost h-8 flex-1" onClick={() => { setForm({ id: t.p.id, name: t.p.name, role: t.p.role || "", phone: t.p.phone || "", commission_pct: String(t.p.commission_pct ?? 0), active: t.p.active !== false }); setOpen(true) }}><Pencil className="size-3.5" /> Editar</button>
                  {wa && <a href={wa} target="_blank" rel="noopener" className="sx-btn sx-btn-ghost h-8"><MessageCircle className="size-3.5 text-[#25d366]" /> Conversar</a>}
                  <button className="sx-btn sx-btn-ghost size-8 px-0" aria-label="Remover" onClick={() => remove(t.p)}><Trash2 className="size-3.5 text-[var(--sx-bad)]" /></button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Editar barbeiro" : "Adicionar barbeiro"} description="A comissão é aplicada sobre os atendimentos concluídos."
        footer={<><button className="sx-btn sx-btn-ghost" onClick={() => setOpen(false)}>Cancelar</button><SaveButton saving={saving} onClick={save}>Salvar</SaveButton></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nome" className="col-span-2"><input autoFocus className="sx-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome do barbeiro" /></Field>
          <Field label="Função"><select className="sx-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{["Barbeiro", "Barbeiro sênior", "Aprendiz", "Visagista", "Recepção"].map((r) => <option key={r}>{r}</option>)}</select></Field>
          <Field label="Comissão (%)"><input type="number" min={0} max={100} className="sx-input" value={form.commission_pct} onChange={(e) => setForm({ ...form, commission_pct: e.target.value })} /></Field>
          <Field label="WhatsApp" className="col-span-2"><input className="sx-input" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(11) 98765-4321" /></Field>
          <div className="col-span-2 flex items-center justify-between rounded-2xl bg-[#0b0e14] p-3 ring-1 ring-[var(--sx-line)]">
            <div><p className="text-sm font-[600]">Atendendo</p><p className="text-xs text-muted-foreground">Desligado, some da agenda e dos novos agendamentos.</p></div>
            <Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
          </div>
          {form.commission_pct && <p className="col-span-2 text-xs text-muted-foreground">Exemplo: num corte de {brl(50)}, a comissão é de {brl(50 * (Number(form.commission_pct) || 0) / 100)}.</p>}
        </div>
      </Modal>
    </Page>
  )
}
