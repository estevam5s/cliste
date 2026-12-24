"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { UsersRound, Plus, Search, Download, MessageCircle, Pencil, Trash2, CalendarPlus, Crown, Moon, UserPlus, Repeat } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useBarberData, type Client, type Appointment, CLIENT_STATUS, STATUS, brl, brl0, onlyDigits, fmtPhone, waLink, timeOf, downloadCsv } from "@/lib/barber"
import { Page, PageHeader, Panel, Modal, Field, SaveButton, Empty, Skeleton, Stat, Avatar, Chip, cx, idx, useConfirm } from "@/components/dash/ui"
import { useAppointmentEditor } from "@/components/dash/appointment-form"

type Seg = "todos" | "vip" | "recorrentes" | "sumidos" | "novos"
type Form = { id?: string; name: string; phone: string; email: string; status: string; source: string; notes: string }
const blank: Form = { name: "", phone: "", email: "", status: "novo", source: "balcão", notes: "" }
const DAY = 86400000

export default function ClientesPage() { return <Suspense fallback={null}><Clientes /></Suspense> }

function Clientes() {
  const params = useSearchParams()
  const data = useBarberData()
  const editor = useAppointmentEditor(data)
  const confirm = useConfirm()
  const [q, setQ] = useState(params.get("q") || "")
  const [seg, setSeg] = useState<Seg>("todos")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Form>(blank)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  useEffect(() => { setQ(params.get("q") || "") }, [params])

  // histórico por cliente: liga pelo client_id do agendamento ou pelos últimos 8 dígitos do telefone
  const rows = useMemo(() => {
    const byPhone = new Map<string, Appointment[]>(), byId = new Map<string, Appointment[]>()
    for (const a of data.appointments) {
      if (a.meta.client_id) byId.set(a.meta.client_id, [...(byId.get(a.meta.client_id) || []), a])
      const d = onlyDigits(a.phone).slice(-8)
      if (d.length === 8) byPhone.set(d, [...(byPhone.get(d) || []), a])
    }
    const now = Date.now()
    return data.clients.map((c) => {
      const d = onlyDigits(c.phone).slice(-8)
      const list = Array.from(new Map([...(byId.get(c.id) || []), ...(d.length === 8 ? byPhone.get(d) || [] : [])].map((a) => [a.id, a])).values())
        .sort((a, b) => (b.scheduled_at || "").localeCompare(a.scheduled_at || ""))
      const done = list.filter((a) => a.status === "concluido")
      const spent = done.reduce((s, a) => s + (Number(a.value) || 0), 0)
      const last = done[0]?.scheduled_at ? new Date(done[0].scheduled_at) : null
      const next = list.find((a) => a.scheduled_at && new Date(a.scheduled_at).getTime() > now && a.status !== "cancelado")
      const gaps = done.slice(0, 6).map((a, i, arr) => i ? (new Date(arr[i - 1].scheduled_at!).getTime() - new Date(a.scheduled_at!).getTime()) / DAY : 0).filter(Boolean)
      const every = gaps.length ? gaps.reduce((s, n) => s + n, 0) / gaps.length : null
      const daysAway = last ? Math.max(0, Math.floor((now - last.getTime()) / DAY)) : null
      return { c, list, visits: done.length, spent, last, next, every, daysAway }
    })
  }, [data.clients, data.appointments])

  const vipCut = useMemo(() => { const s = rows.map((r) => r.spent).filter(Boolean).sort((a, b) => b - a); return s[Math.max(0, Math.floor(s.length * 0.2) - 1)] || Infinity }, [rows])
  const isVip = (r: typeof rows[number]) => r.c.status === "vip" || (rows.length >= 5 && r.visits >= 2 && r.spent > 0 && r.spent >= vipCut)
  const isAway = (r: typeof rows[number]) => r.daysAway != null && r.daysAway > Math.max(45, (r.every || 30) * 1.6) && !r.next
  const segs: Record<Seg, (r: typeof rows[number]) => boolean> = {
    todos: () => true, vip: isVip, recorrentes: (r) => r.visits >= 3, sumidos: isAway,
    novos: (r) => Date.now() - new Date(r.c.created_at).getTime() < 30 * DAY,
  }
  const term = q.trim().toLowerCase(), digits = onlyDigits(q)
  const list = rows.filter((r) => segs[seg](r) && (!term || r.c.name.toLowerCase().includes(term) || (digits.length >= 3 && onlyDigits(r.c.phone).includes(digits)) || (r.c.email || "").toLowerCase().includes(term)))
  const sel = rows.find((r) => r.c.id === detail) || null

  const save = async () => {
    if (!form.name.trim()) return toast.error("Informe o nome.")
    const d = onlyDigits(form.phone)
    if (d.length >= 8 && data.clients.some((c) => c.id !== form.id && onlyDigits(c.phone).endsWith(d.slice(-8)))) return toast.error("Já existe um cliente com esse WhatsApp.")
    setSaving(true)
    const payload = { user_id: data.userId, name: form.name.trim(), phone: form.phone || null, email: form.email || null, status: form.status, source: form.source || null, notes: form.notes || null }
    const r = form.id ? await supabase.from("leads").update(payload).eq("id", form.id) : await supabase.from("leads").insert(payload)
    setSaving(false)
    if (r.error) return toast.error("Não foi possível salvar.")
    toast.success(form.id ? "Cliente atualizado." : "Cliente cadastrado.")
    setOpen(false); data.reload()
  }
  const remove = async (c: Client) => {
    if (!(await confirm({ title: `Excluir ${c.name}?`, text: "Os agendamentos dele continuam na agenda.", confirmLabel: "Excluir", danger: true }))) return
    const { error } = await supabase.from("leads").delete().eq("id", c.id)
    if (error) return toast.error("Não foi possível excluir.")
    toast.success("Cliente excluído."); setDetail(null); data.reload()
  }
  const edit = (c: Client) => { setForm({ id: c.id, name: c.name, phone: c.phone || "", email: c.email || "", status: c.status || "novo", source: c.source || "", notes: c.notes || "" }); setOpen(true) }
  const comeBack = (c: Client) => waLink(c.phone, `Oi ${c.name.split(" ")[0]}, tudo certo? Faz um tempo que você não passa aqui na barbearia. Quer que eu reserve um horário essa semana?`)

  const exportCsv = () => downloadCsv("clientes.csv", [
    ["Nome", "WhatsApp", "E-mail", "Status", "Origem", "Visitas", "Total gasto", "Última visita"],
    ...list.map((r) => [r.c.name, r.c.phone, r.c.email, CLIENT_STATUS[r.c.status || "novo"]?.label || r.c.status, r.c.source, r.visits, r.spent.toFixed(2).replace(".", ","), r.last?.toLocaleDateString("pt-BR") || ""]),
  ])

  const counts = { vip: rows.filter(isVip).length, away: rows.filter(isAway).length, rec: rows.filter((r) => r.visits >= 3).length }
  const ltv = rows.filter((r) => r.visits).length ? rows.reduce((s, r) => s + r.spent, 0) / rows.filter((r) => r.visits).length : 0

  return (
    <Page>
      {editor.modal}
      <PageHeader eyebrow="Relacionamento" title="Clientes" description="Histórico, frequência e valor de cada cliente. Traga de volta quem sumiu com um clique."
        actions={<>
          <button className="sx-btn sx-btn-ghost" onClick={exportCsv}><Download className="size-4" /> CSV</button>
          <button className="sx-btn sx-btn-accent" onClick={() => { setForm(blank); setOpen(true) }}><Plus className="size-4" /> Novo cliente</button>
        </>} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat i={1} label="Clientes na base" value={rows.length} icon={UsersRound} color="#60a5fa" hint={`${rows.filter(segs.novos).length} nos últimos 30 dias`} />
        <Stat i={2} label="Recorrentes (3+ visitas)" value={counts.rec} icon={Repeat} color="#4ade80" hint={rows.length ? `${Math.round((counts.rec / rows.length) * 100)}% da base` : "—"} />
        <Stat i={3} label="Valor médio por cliente" value={brl0(ltv)} icon={Crown} color="#fbbf24" hint={`${counts.vip} VIPs`} />
        <Stat i={4} label="Sumidos" value={counts.away} icon={Moon} color="#cbd5e1" hint="passaram do ritmo de volta" />
      </div>

      <div className="sx-rise mb-4 flex flex-wrap items-center gap-2" style={idx(5)}>
        <div className="sx-seg flex-wrap">
          {([["todos", "Todos"], ["vip", "VIP"], ["recorrentes", "Recorrentes"], ["sumidos", "Sumidos"], ["novos", "Novos"]] as [Seg, string][]).map(([k, l]) => <button key={k} data-on={seg === k} onClick={() => setSeg(k)}>{l}</button>)}
        </div>
        <label className="ml-auto flex h-9 items-center gap-2 rounded-full bg-[#0b0e14] px-3 ring-1 ring-[var(--sx-line)]">
          <Search className="size-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, telefone ou e-mail" className="w-52 bg-transparent text-sm outline-none" />
        </label>
      </div>

      {data.loading ? <Skeleton className="h-96 rounded-[22px]" /> : rows.length === 0 ? (
        <Panel><Empty icon={UserPlus} title="Nenhum cliente ainda" text="Clientes entram aqui quando você agenda com WhatsApp ou cadastra manualmente." action={<button className="sx-btn sx-btn-accent" onClick={() => { setForm(blank); setOpen(true) }}>Cadastrar cliente</button>} /></Panel>
      ) : (
        <section className="sx-panel sx-rise overflow-hidden" style={idx(6)}>
          <div className="sx-scroll overflow-x-auto">
            <table className="sx-table w-full min-w-[820px]">
              <thead><tr><th>Cliente</th><th>Status</th><th>Visitas</th><th>Última visita</th><th>Volta a cada</th><th className="!text-right">Total gasto</th><th className="!text-right">Ações</th></tr></thead>
              <tbody>
                {list.map((r) => {
                  const st = isVip(r) ? CLIENT_STATUS.vip : CLIENT_STATUS[r.c.status || "novo"] || CLIENT_STATUS.novo
                  const away = isAway(r)
                  return (
                    <tr key={r.c.id} className="cursor-pointer" onClick={() => setDetail(r.c.id)}>
                      <td><div className="flex items-center gap-3"><Avatar name={r.c.name} size={34} /><div className="min-w-0"><p className="truncate font-[620]">{r.c.name}</p><p className="text-[0.75rem] text-muted-foreground">{fmtPhone(r.c.phone) || r.c.email || "sem contato"}</p></div></div></td>
                      <td><div className="flex gap-1.5"><Chip color={st.color} dot>{st.label}</Chip>{away && <Chip color="#cbd5e1">Sumido</Chip>}</div></td>
                      <td className="sx-figure">{r.visits}</td>
                      <td className="text-muted-foreground">{r.last ? `${r.last.toLocaleDateString("pt-BR")} · ${r.daysAway ? `há ${r.daysAway}d` : "hoje"}` : "—"}</td>
                      <td className="text-muted-foreground">{r.every ? `${Math.round(r.every)} dias` : "—"}</td>
                      <td className="sx-figure text-right font-[650]">{brl(r.spent)}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          {waLink(r.c.phone) && <a className="sx-btn sx-btn-ghost size-8 px-0" title={away ? "Chamar de volta" : "WhatsApp"} target="_blank" rel="noopener" href={(away ? comeBack(r.c) : waLink(r.c.phone)) || "#"}><MessageCircle className="size-4 text-[#25d366]" /></a>}
                          <button className="sx-btn sx-btn-ghost size-8 px-0" title="Agendar" onClick={() => editor.openNew({ name: r.c.name, phone: r.c.phone || "", email: r.c.email || "" })}><CalendarPlus className="size-4" /></button>
                          <button className="sx-btn sx-btn-ghost size-8 px-0" title="Editar" onClick={() => edit(r.c)}><Pencil className="size-4" /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {list.length === 0 && <Empty icon={Search} title="Nenhum cliente encontrado" text="Tente outro nome, telefone ou segmento." />}
          </div>
        </section>
      )}

      {/* ficha do cliente */}
      <Modal open={!!sel} onClose={() => setDetail(null)} size="lg" title={sel?.c.name || ""} description={sel ? `${fmtPhone(sel.c.phone) || "sem WhatsApp"}${sel.c.email ? ` · ${sel.c.email}` : ""} · cliente desde ${new Date(sel.c.created_at).toLocaleDateString("pt-BR")}` : ""}
        footer={sel && <>
          <button className="sx-btn sx-btn-danger mr-auto" onClick={() => remove(sel.c)}><Trash2 className="size-4" /> Excluir</button>
          <button className="sx-btn sx-btn-ghost" onClick={() => { setDetail(null); edit(sel.c) }}><Pencil className="size-4" /> Editar</button>
          <button className="sx-btn sx-btn-accent" onClick={() => { setDetail(null); editor.openNew({ name: sel.c.name, phone: sel.c.phone || "", email: sel.c.email || "" }) }}><CalendarPlus className="size-4" /> Agendar</button>
        </>}>
        {sel && (
          <div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[["Visitas", String(sel.visits)], ["Total gasto", brl0(sel.spent)], ["Ticket médio", brl0(sel.visits ? sel.spent / sel.visits : 0)], ["Volta a cada", sel.every ? `${Math.round(sel.every)} d` : "—"]].map(([l, v]) => (
                <div key={l} className="sx-raised p-3 text-center"><p className="sx-figure text-lg font-[700]">{v}</p><p className="text-[0.72rem] text-muted-foreground">{l}</p></div>
              ))}
            </div>
            {sel.next && <p className="mt-4 rounded-2xl bg-[rgba(74,222,128,.08)] p-3 text-sm text-[#bbf7d0] ring-1 ring-[rgba(74,222,128,.25)]">Próximo horário: {new Date(sel.next.scheduled_at!).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })} às {timeOf(sel.next.scheduled_at)}{sel.next.meta.service ? ` · ${sel.next.meta.service}` : ""}</p>}
            {sel.c.notes && <p className="mt-4 whitespace-pre-line rounded-2xl bg-[#0b0e14] p-3 text-sm text-muted-foreground ring-1 ring-[var(--sx-line)]">{sel.c.notes}</p>}
            <h3 className="mb-2 mt-5 text-sm font-[650]">Histórico</h3>
            {sel.list.length === 0 ? <p className="text-sm text-muted-foreground">Sem atendimentos ligados a este cliente.</p> : (
              <ol className="space-y-1.5">
                {sel.list.slice(0, 30).map((a) => (
                  <li key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-[var(--accent)]">
                    <span className="h-7 w-1 rounded-full" style={{ background: STATUS[a.status].color }} />
                    <span className="sx-figure w-28 shrink-0 text-muted-foreground">{new Date(a.scheduled_at!).toLocaleDateString("pt-BR")} {timeOf(a.scheduled_at)}</span>
                    <span className={cx("min-w-0 flex-1 truncate", a.status === "cancelado" && "line-through opacity-60")}>{a.meta.service || "Atendimento"}{a.meta.professional ? ` · ${a.meta.professional}` : ""}</span>
                    <span className="sx-figure font-[650]">{brl(a.value)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Editar cliente" : "Novo cliente"}
        footer={<><button className="sx-btn sx-btn-ghost" onClick={() => setOpen(false)}>Cancelar</button><SaveButton saving={saving} onClick={save}>Salvar</SaveButton></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nome" className="col-span-2"><input autoFocus className="sx-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="WhatsApp"><input className="sx-input" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(11) 98765-4321" /></Field>
          <Field label="E-mail"><input type="email" className="sx-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Status"><select className="sx-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{Object.entries(CLIENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
          <Field label="Como conheceu"><select className="sx-input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{["balcão", "indicação", "instagram", "whatsapp", "google", "agenda", "passou na frente"].map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Anotações" className="col-span-2"><textarea rows={3} className="sx-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Corte preferido, máquina 1 na lateral, gosta de café..." /></Field>
        </div>
      </Modal>
    </Page>
  )
}
