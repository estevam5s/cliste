"use client"

import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Scissors, Plus, Pencil, Trash2, Clock3, Search, Wand2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useBarberData, type Service, brl, brl0, startOfMonth, revenueOf, toneOf } from "@/lib/barber"
import { Page, PageHeader, Panel, Modal, Field, SaveButton, Toggle, Chip, Empty, Skeleton, Stat, cx, idx, tone, useConfirm } from "@/components/dash/ui"

const CATS = ["Cabelo", "Barba", "Combo", "Química", "Tratamento", "Acabamento"]
const STARTER: Omit<Service, "id" | "created_at" | "active">[] = [
  { name: "Corte masculino", category: "Cabelo", price: 45, duration_minutes: 40 },
  { name: "Barba completa", category: "Barba", price: 35, duration_minutes: 30 },
  { name: "Corte + barba", category: "Combo", price: 70, duration_minutes: 60 },
  { name: "Degradê navalhado", category: "Cabelo", price: 55, duration_minutes: 45 },
  { name: "Pezinho / acabamento", category: "Acabamento", price: 15, duration_minutes: 15 },
  { name: "Sobrancelha na navalha", category: "Acabamento", price: 15, duration_minutes: 10 },
  { name: "Platinado", category: "Química", price: 150, duration_minutes: 120 },
  { name: "Hidratação capilar", category: "Tratamento", price: 40, duration_minutes: 30 },
]
type Form = { id?: string; name: string; category: string; price: string; duration_minutes: string; active: boolean }
const blank: Form = { name: "", category: "Cabelo", price: "", duration_minutes: "30", active: true }

export default function ServicosPage() {
  const data = useBarberData({ appointmentsSince: startOfMonth(new Date()) })
  const confirm = useConfirm()
  const [cat, setCat] = useState("Todos")
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Form>(blank)
  const [saving, setSaving] = useState(false)

  const usage = useMemo(() => {
    const m = new Map<string, { n: number; total: number }>()
    for (const a of data.appointments) if (a.status === "concluido" && a.meta.service_id) {
      const u = m.get(a.meta.service_id) || { n: 0, total: 0 }; u.n++; u.total += revenueOf(a); m.set(a.meta.service_id, u)
    }
    return m
  }, [data.appointments])

  const cats = ["Todos", ...Array.from(new Set(data.services.map((s) => s.category || "Outros")))]
  const list = data.services.filter((s) => (cat === "Todos" || (s.category || "Outros") === cat) && s.name.toLowerCase().includes(q.toLowerCase()))
  const active = data.services.filter((s) => s.active !== false)
  const avg = active.length ? active.reduce((s, x) => s + x.price, 0) / active.length : 0
  const best = [...data.services].sort((a, b) => (usage.get(b.id)?.total || 0) - (usage.get(a.id)?.total || 0))[0]

  const save = async () => {
    if (!form.name.trim()) return toast.error("Dê um nome ao serviço.")
    if (!(Number(form.price) >= 0)) return toast.error("Preço inválido.")
    setSaving(true)
    const payload = { user_id: data.userId, name: form.name.trim(), category: form.category || null, price: Number(form.price) || 0, duration_minutes: Number(form.duration_minutes) || 30, active: form.active }
    const r = form.id ? await supabase.from("services").update(payload).eq("id", form.id) : await supabase.from("services").insert(payload)
    setSaving(false)
    if (r.error) return toast.error("Não foi possível salvar.")
    toast.success(form.id ? "Serviço atualizado." : "Serviço criado.")
    setOpen(false); data.reload()
  }
  const remove = async (s: Service) => {
    if (!(await confirm({ title: `Excluir “${s.name}”?`, text: "Agendamentos antigos continuam com o nome do serviço.", confirmLabel: "Excluir", danger: true }))) return
    const { error } = await supabase.from("services").delete().eq("id", s.id)
    if (error) return toast.error("Não foi possível excluir.")
    toast.success("Serviço excluído."); data.reload()
  }
  const toggle = async (s: Service, v: boolean) => {
    const { error } = await supabase.from("services").update({ active: v }).eq("id", s.id)
    if (error) return toast.error("Não foi possível atualizar.")
    data.reload()
  }
  const seed = async () => {
    if (!data.userId) return
    const { error } = await supabase.from("services").insert(STARTER.map((s) => ({ ...s, user_id: data.userId, active: true })))
    if (error) return toast.error("Não foi possível criar o catálogo.")
    toast.success("Catálogo de barbearia criado. Ajuste os preços para os seus."); data.reload()
  }

  return (
    <Page>
      <PageHeader eyebrow="Barbearia" title="Serviços" description="Catálogo com preço e duração. Ao agendar, o valor e o tempo da cadeira vêm daqui."
        actions={<button className="sx-btn sx-btn-accent" onClick={() => { setForm(blank); setOpen(true) }}><Plus className="size-4" /> Novo serviço</button>} />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat i={1} label="Serviços ativos" value={active.length} icon={Scissors} color="#cbd5e1" hint={`${data.services.length - active.length} pausados`} />
        <Stat i={2} label="Preço médio" value={brl0(avg)} icon={Clock3} color="#fbbf24" hint="dos serviços ativos" />
        <Stat i={3} label="Campeão do mês" value={<span className="block truncate text-[1.25rem]">{best && usage.get(best.id) ? best.name : "—"}</span>} icon={Wand2} color="#4ade80" hint={best && usage.get(best.id) ? `${brl0(usage.get(best.id)!.total)} faturados` : "sem atendimentos ainda"} />
      </div>

      <div className="sx-rise mb-4 flex flex-wrap items-center gap-2" style={idx(4)}>
        <div className="sx-seg flex-wrap">
          {cats.map((c) => <button key={c} data-on={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <label className="ml-auto flex h-9 items-center gap-2 rounded-full bg-[#0b0e14] px-3 ring-1 ring-[var(--sx-line)]">
          <Search className="size-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar serviço" className="w-40 bg-transparent text-sm outline-none" />
        </label>
      </div>

      {data.loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-[22px]" />)}</div>
        : data.services.length === 0 ? (
          <Panel><Empty icon={Scissors} title="Nenhum serviço cadastrado" text="Comece pelo catálogo padrão de barbearia (8 serviços) e ajuste os preços, ou cadastre um a um."
            action={<div className="flex gap-2"><button className="sx-btn sx-btn-accent" onClick={seed}><Wand2 className="size-4" /> Usar catálogo padrão</button><button className="sx-btn sx-btn-ghost" onClick={() => { setForm(blank); setOpen(true) }}>Cadastrar manualmente</button></div>} /></Panel>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((s, i) => {
              const u = usage.get(s.id), c = toneOf(s.category || s.name)
              return (
                <article key={s.id} className={cx("sx-panel sx-rise sx-hover-lift group relative overflow-hidden p-5", s.active === false && "opacity-60")} style={idx(i)}>
                  <span className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full opacity-10 blur-xl" style={{ background: c }} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Chip color={c} dot>{s.category || "Outros"}</Chip>
                      <h3 className="mt-2.5 truncate text-[1.05rem] font-[680] tracking-[-0.01em]">{s.name}</h3>
                    </div>
                    <Toggle checked={s.active !== false} onChange={(v) => toggle(s, v)} label="Ativo" />
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="sx-figure text-[1.6rem] font-[720] leading-none">{brl(s.price)}</p>
                      <p className="mt-1.5 flex items-center gap-1 text-[0.78rem] text-muted-foreground"><Clock3 className="size-3.5" /> {s.duration_minutes} min</p>
                    </div>
                    <div className="text-right text-[0.75rem] text-muted-foreground">
                      <p><span className="sx-figure font-[650] text-foreground">{u?.n || 0}×</span> no mês</p>
                      <p className="sx-figure">{brl0(u?.total || 0)}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2 border-t border-[var(--sx-line)] pt-3 opacity-80 transition group-hover:opacity-100">
                    <button className="sx-btn sx-btn-ghost h-8 flex-1" onClick={() => { setForm({ id: s.id, name: s.name, category: s.category || "", price: String(s.price), duration_minutes: String(s.duration_minutes), active: s.active !== false }); setOpen(true) }}><Pencil className="size-3.5" /> Editar</button>
                    <button className="sx-btn sx-btn-ghost size-8 px-0" aria-label="Excluir" onClick={() => remove(s)}><Trash2 className="size-3.5 text-[var(--sx-bad)]" /></button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Editar serviço" : "Novo serviço"} description="O preço e a duração preenchem o agendamento automaticamente."
        footer={<><button className="sx-btn sx-btn-ghost" onClick={() => setOpen(false)}>Cancelar</button><SaveButton saving={saving} onClick={save}>Salvar</SaveButton></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nome" className="col-span-2"><input autoFocus className="sx-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Corte degradê" /></Field>
          <Field label="Categoria" className="col-span-2">
            <div className="flex flex-wrap gap-2">
              {CATS.map((c) => <button type="button" key={c} onClick={() => setForm({ ...form, category: c })} className="sx-chip h-8 px-3" style={{ ...tone(toneOf(c)), opacity: form.category === c ? 1 : 0.5 }}>{c}</button>)}
            </div>
          </Field>
          <Field label="Preço (R$)"><input type="number" min={0} step="0.01" className="sx-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
          <Field label="Duração (min)"><input type="number" min={5} step={5} className="sx-input" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} /></Field>
          <div className="col-span-2 flex items-center justify-between rounded-2xl bg-[#0b0e14] p-3 ring-1 ring-[var(--sx-line)]">
            <div><p className="text-sm font-[600]">Disponível para agendar</p><p className="text-xs text-muted-foreground">Desligue para pausar sem perder o histórico.</p></div>
            <Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
          </div>
        </div>
      </Modal>
    </Page>
  )
}
