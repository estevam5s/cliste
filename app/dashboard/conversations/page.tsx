"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import toast from "react-hot-toast"
import { MessageCircle, Plus, Search, Phone, Send, CalendarPlus, UserPlus, Bot, Trash2, Inbox } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useBarberData, type Conversation, fmtPhone, waLink, onlyDigits, loadSettings, DEFAULT_SETTINGS, type ShopSettings } from "@/lib/barber"
import { Page, PageHeader, Panel, Modal, Field, SaveButton, Empty, Skeleton, Avatar, Chip, cx, idx, useConfirm } from "@/components/dash/ui"
import { useAppointmentEditor } from "@/components/dash/appointment-form"

const ST: Record<string, { label: string; color: string }> = {
  aberta: { label: "Aberta", color: "#60a5fa" },
  aguardando: { label: "Aguardando cliente", color: "#fbbf24" },
  resolvida: { label: "Resolvida", color: "#4ade80" },
}
const CH: Record<string, { label: string; color: string }> = {
  whatsapp: { label: "WhatsApp", color: "#25d366" },
  instagram: { label: "Instagram", color: "#e1306c" },
  telefone: { label: "Telefone", color: "#e2e8f0" },
}
const QUICK = [
  { t: "Horários livres", m: "Oi {nome}! Tenho horário hoje às 15h, 16h30 e 18h. Qual fica melhor pra você?" },
  { t: "Tabela de preços", m: "Oi {nome}! Corte R$ 45, barba R$ 35 e o combo corte + barba sai R$ 70. Quer agendar?" },
  { t: "Endereço", m: "Estamos em {endereco}. Te espero!" },
  { t: "Pós-atendimento", m: "Valeu pela visita, {nome}! Se curtiu o corte, deixa uma avaliação pra gente no Google. Até a próxima!" },
]

export default function AtendimentoPage() {
  const data = useBarberData()
  const editor = useAppointmentEditor(data)
  const confirm = useConfirm()
  const [items, setItems] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [sel, setSel] = useState<string | null>(null)
  const [filter, setFilter] = useState<"todas" | string>("todas")
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: "", phone: "", channel: "whatsapp", last_message: "" })
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState("")
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS)

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: rows } = await supabase.from("conversations").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(500)
    setItems(rows || []); setLoading(false)
  }, [])
  useEffect(() => { load(); loadSettings().then(setSettings) }, [load])

  const list = items.filter((c) => (filter === "todas" || (c.status || "aberta") === filter) && (!q || c.name.toLowerCase().includes(q.toLowerCase()) || onlyDigits(c.phone).includes(onlyDigits(q) || "§")))
  const cur = items.find((c) => c.id === sel) || list[0] || null
  const counts = useMemo(() => Object.fromEntries(Object.keys(ST).map((k) => [k, items.filter((c) => (c.status || "aberta") === k).length])), [items])
  const isClient = cur ? data.clients.some((c) => onlyDigits(c.phone).slice(-8) === onlyDigits(cur.phone).slice(-8) && onlyDigits(cur.phone).length >= 8) : false

  const update = async (c: Conversation, patch: Partial<Conversation>) => {
    const { error } = await supabase.from("conversations").update(patch).eq("id", c.id)
    if (error) return toast.error("Não foi possível atualizar.")
    setItems((xs) => xs.map((x) => x.id === c.id ? { ...x, ...patch } : x))
  }
  const create = async () => {
    if (!form.name.trim()) return toast.error("Informe o nome do contato.")
    setSaving(true)
    const { data: row, error } = await supabase.from("conversations").insert({ user_id: data.userId, name: form.name.trim(), phone: form.phone || null, channel: form.channel, status: "aberta", last_message: form.last_message || null }).select("*").single()
    setSaving(false)
    if (error) return toast.error("Não foi possível criar a conversa.")
    setItems((xs) => [row, ...xs]); setSel(row.id); setOpen(false); toast.success("Conversa registrada.")
  }
  const send = async (text: string) => {
    if (!cur || !text.trim()) return
    const msg = text.replaceAll("{nome}", cur.name.split(" ")[0]).replaceAll("{endereco}", settings.address || "nosso endereço")
    const url = cur.channel === "instagram" ? null : waLink(cur.phone, msg)
    await update(cur, { last_message: msg, status: "aguardando" })
    setDraft("")
    if (url) window.open(url, "_blank", "noopener")
    else { await navigator.clipboard?.writeText(msg).catch(() => {}); toast.success("Mensagem copiada. Cole no Direct do Instagram.") }
  }
  const saveClient = async () => {
    if (!cur) return
    const { error } = await supabase.from("leads").insert({ user_id: data.userId, name: cur.name, phone: cur.phone, email: cur.email, status: "novo", source: cur.channel || "whatsapp" })
    if (error) return toast.error("Não foi possível salvar o cliente.")
    toast.success("Cliente salvo na base."); data.reload()
  }
  const remove = async () => {
    if (!cur || !(await confirm({ title: "Excluir conversa?", text: cur.name, confirmLabel: "Excluir", danger: true }))) return
    await supabase.from("conversations").delete().eq("id", cur.id)
    setItems((xs) => xs.filter((x) => x.id !== cur.id)); setSel(null)
  }

  return (
    <Page>
      {editor.modal}
      <PageHeader eyebrow="Atendimento" title="Conversas" description="Contatos do WhatsApp e do Instagram num lugar só. Responda com modelos prontos e transforme a conversa em horário."
        actions={<button className="sx-btn sx-btn-accent" onClick={() => { setForm({ name: "", phone: "", channel: "whatsapp", last_message: "" }); setOpen(true) }}><Plus className="size-4" /> Registrar contato</button>} />

      <div className="sx-panel sx-rise mb-5 flex flex-wrap items-center gap-4 p-4" style={idx(1)}>
        <span className={cx("grid size-10 place-items-center rounded-full", settings.ai_enabled ? "bg-[rgba(74,222,128,.14)] text-[var(--sx-in)]" : "bg-[#1a2030] text-muted-foreground")}><Bot className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-[650]">Atendente de IA {settings.ai_enabled ? "ligada" : "desligada"}</p>
          <p className="text-xs text-muted-foreground">Tom {settings.ai_tone === "amigavel" ? "amigável" : settings.ai_tone === "profissional" ? "profissional" : "descontraído"} · responde fora do horário ({settings.open_time} às {settings.close_time}) e oferece horários livres da agenda. Conecte o número oficial em Integrações.</p>
        </div>
        <Link href="/dashboard/integrations" className="sx-btn sx-btn-ghost">Integrações</Link>
        <Link href="/dashboard/settings#ia" className="sx-btn sx-btn-ghost">Ajustar IA</Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <section className="sx-panel sx-rise flex max-h-[680px] flex-col overflow-hidden" style={idx(2)}>
          <div className="space-y-3 p-4">
            <label className="flex h-9 items-center gap-2 rounded-full bg-[#0b0e14] px-3 ring-1 ring-[var(--sx-line)]">
              <Search className="size-4 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar conversa" className="w-full bg-transparent text-sm outline-none" />
            </label>
            <div className="sx-seg w-full">
              <button data-on={filter === "todas"} onClick={() => setFilter("todas")} className="flex-1">Todas {items.length}</button>
              <button data-on={filter === "aberta"} onClick={() => setFilter("aberta")} className="flex-1">Abertas {counts.aberta || 0}</button>
              <button data-on={filter === "aguardando"} onClick={() => setFilter("aguardando")} className="flex-1">Aguard. {counts.aguardando || 0}</button>
            </div>
          </div>
          <ul className="sx-scroll flex-1 overflow-y-auto px-2 pb-2">
            {loading ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="m-2 h-16" />) : list.length === 0 ? (
              <Empty icon={Inbox} title="Caixa vazia" text="Registre os contatos que chegam pelo WhatsApp ou Instagram." />
            ) : list.map((c, i) => {
              const on = cur?.id === c.id, ch = CH[c.channel || "whatsapp"] || CH.whatsapp
              return (
                <li key={c.id}>
                  <button onClick={() => setSel(c.id)} className={cx("sx-rise flex w-full items-center gap-3 rounded-2xl p-3 text-left transition", on ? "bg-[var(--accent)] ring-1 ring-[var(--sx-line-2)]" : "hover:bg-[var(--accent)]")} style={idx(i)}>
                    <div className="relative"><Avatar name={c.name} size={40} /><span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full ring-2 ring-[var(--card)]" style={{ background: ch.color }} /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-[640]">{c.name}</p><span className="shrink-0 text-[0.68rem] text-muted-foreground">{new Date(c.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span></div>
                      <p className="truncate text-xs text-muted-foreground">{c.last_message || "Sem mensagens registradas"}</p>
                    </div>
                    <span className="size-2 shrink-0 rounded-full" style={{ background: ST[c.status || "aberta"]?.color }} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        {cur ? (
          <Panel i={3} className="min-h-[520px]" title={<span className="flex items-center gap-2">{cur.name} <Chip color={(CH[cur.channel || "whatsapp"] || CH.whatsapp).color}>{(CH[cur.channel || "whatsapp"] || CH.whatsapp).label}</Chip></span>}
            meta={`${fmtPhone(cur.phone) || "sem telefone"} · desde ${new Date(cur.created_at).toLocaleString("pt-BR")}`}
            action={<button className="sx-btn sx-btn-ghost size-8 px-0" onClick={remove} aria-label="Excluir"><Trash2 className="size-4 text-[var(--sx-bad)]" /></button>}>
            <div className="flex h-full flex-col">
              <div className="flex flex-wrap gap-2">
                {Object.entries(ST).map(([k, v]) => (
                  <button key={k} onClick={() => update(cur, { status: k })} className="sx-chip h-8 px-3" style={{ ["--c" as any]: v.color, opacity: (cur.status || "aberta") === k ? 1 : 0.45 }}>{v.label}</button>
                ))}
              </div>
              <div className="my-5 flex-1 rounded-2xl bg-[#0a0c11] p-4 ring-1 ring-[var(--sx-line)]">
                <p className="mb-3 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">Última mensagem</p>
                {cur.last_message ? (
                  <div className="sx-pop ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#1e293b] p-3 text-sm leading-relaxed">{cur.last_message}</div>
                ) : <p className="text-sm text-muted-foreground">Nenhuma mensagem registrada ainda.</p>}
                <div className="mt-6 flex flex-wrap gap-2">
                  {QUICK.map((qr) => <button key={qr.t} onClick={() => setDraft(qr.m)} className="sx-btn sx-btn-ghost h-8 text-[0.75rem]">{qr.t}</button>)}
                </div>
              </div>
              <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(draft) }}>
                <textarea rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Responder ${cur.name.split(" ")[0]}… ({nome} vira o primeiro nome)`} className="sx-input flex-1"
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft) } }} />
                <button type="submit" className="sx-btn sx-btn-accent h-11"><Send className="size-4" /> {cur.channel === "instagram" ? "Copiar" : "Enviar"}</button>
              </form>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--sx-line)] pt-4">
                <button className="sx-btn sx-btn-ghost" onClick={() => editor.openNew({ name: cur.name, phone: cur.phone || "" })}><CalendarPlus className="size-4" /> Agendar horário</button>
                {!isClient && <button className="sx-btn sx-btn-ghost" onClick={saveClient}><UserPlus className="size-4" /> Salvar como cliente</button>}
                {waLink(cur.phone) && <a className="sx-btn sx-btn-ghost" href={waLink(cur.phone)!} target="_blank" rel="noopener"><MessageCircle className="size-4 text-[#25d366]" /> Abrir no WhatsApp</a>}
                {cur.phone && <a className="sx-btn sx-btn-ghost" href={`tel:${onlyDigits(cur.phone)}`}><Phone className="size-4" /> Ligar</a>}
              </div>
            </div>
          </Panel>
        ) : (
          <Panel i={3}><Empty icon={MessageCircle} title="Selecione uma conversa" text="Ou registre um novo contato que chegou pelo WhatsApp ou Instagram." /></Panel>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar contato" description="Quem mandou mensagem e por onde."
        footer={<><button className="sx-btn sx-btn-ghost" onClick={() => setOpen(false)}>Cancelar</button><SaveButton saving={saving} onClick={create}>Registrar</SaveButton></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nome" className="col-span-2"><input autoFocus className="sx-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Telefone / @"><input className="sx-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Canal"><select className="sx-input" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>{Object.entries(CH).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
          <Field label="Mensagem recebida" className="col-span-2"><textarea rows={3} className="sx-input" value={form.last_message} onChange={(e) => setForm({ ...form, last_message: e.target.value })} placeholder="Ex.: tem horário amanhã de manhã?" /></Field>
        </div>
      </Modal>
    </Page>
  )
}
