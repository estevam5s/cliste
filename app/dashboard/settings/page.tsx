"use client"

import { useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Store, Clock, Bot, MessageSquareText, CreditCard, Bell, KeyRound, LogOut } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { type ShopSettings, DEFAULT_SETTINGS, loadSettings, saveSettings, PAY, type PayMethod, fillTemplate, type Appointment } from "@/lib/barber"
import { Page, PageHeader, Panel, Field, SaveButton, Toggle, Seg, Skeleton, cx } from "@/components/dash/ui"

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
const SECTIONS = [
  { id: "barbearia", label: "Barbearia", icon: Store },
  { id: "horario", label: "Horário", icon: Clock },
  { id: "ia", label: "Atendente de IA", icon: Bot },
  { id: "mensagens", label: "Mensagens", icon: MessageSquareText },
  { id: "pagamentos", label: "Pagamentos", icon: CreditCard },
  { id: "notificacoes", label: "Notificações", icon: Bell },
  { id: "conta", label: "Conta e segurança", icon: KeyRound },
]

export default function SettingsPage() {
  const [s, setS] = useState<ShopSettings>(DEFAULT_SETTINGS)
  const [profile, setProfile] = useState({ full_name: "", email: "" })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState({ a: "", b: "" })
  const [pwSaving, setPwSaving] = useState(false)

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      const st = await loadSettings()
      const { data: p } = user ? await supabase.from("profiles").select("full_name, company_name").eq("id", user.id).maybeSingle() : { data: null }
      setS({ ...st, shop_name: st.shop_name || p?.company_name || "" })
      setProfile({ full_name: p?.full_name || (user?.user_metadata as any)?.full_name || "", email: user?.email || "" })
      setLoading(false)
    })()
  }, [])

  const set = (patch: Partial<ShopSettings>) => setS((x) => ({ ...x, ...patch }))
  const save = async () => {
    if (s.open_time >= s.close_time) return toast.error("O horário de fechamento precisa ser depois da abertura.")
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const [r1, r2] = await Promise.all([
      saveSettings(s),
      user ? supabase.from("profiles").update({ full_name: profile.full_name || null, company_name: s.shop_name || null, business_type: "barbershop" }).eq("id", user.id) : Promise.resolve({ error: null }),
    ])
    setSaving(false)
    if (r1.error || (r2 as any).error) return toast.error("Não foi possível salvar tudo. Tente de novo.")
    toast.success("Configurações salvas.")
  }
  const changePassword = async () => {
    if (pw.a.length < 8 || !/[A-Za-z]/.test(pw.a) || !/\d/.test(pw.a)) return toast.error("Use 8+ caracteres com letras e números.")
    if (pw.a !== pw.b) return toast.error("As senhas não conferem.")
    setPwSaving(true)
    const { error } = await supabase.auth.updateUser({ password: pw.a })
    setPwSaving(false)
    if (error) return toast.error(error.message.includes("different") ? "A nova senha precisa ser diferente da atual." : "Não foi possível trocar a senha.")
    setPw({ a: "", b: "" }); toast.success("Senha alterada.")
  }
  const signOutAll = async () => {
    await supabase.auth.signOut({ scope: "global" })
    window.location.href = "/auth"
  }

  const sample = useMemo(() => ({
    id: "x", name: "Rafael Souza", email: null, phone: null, status: "confirmado", scheduled_at: new Date(new Date().setHours(16, 30, 0, 0)).toISOString(), value: 70, notes: null, created_at: "", note: "",
    meta: { service: "Corte + barba", professional: "Diego" },
  }) as Appointment, [])

  if (loading) return <Page><Skeleton className="h-[600px] rounded-[22px]" /></Page>

  return (
    <Page>
      <PageHeader eyebrow="Conta" title="Configurações" description="Dados da barbearia, horário de funcionamento, atendente de IA e mensagens automáticas."
        actions={<SaveButton saving={saving} onClick={save}>Salvar alterações</SaveButton>} />

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="sx-rise hidden lg:block">
          <ul className="sticky top-24 space-y-0.5">
            {SECTIONS.map((x) => <li key={x.id}><a href={`#${x.id}`} className="flex h-9 items-center gap-2.5 rounded-full px-3 text-sm text-muted-foreground transition hover:bg-[var(--accent)] hover:text-foreground"><x.icon className="size-4" /> {x.label}</a></li>)}
          </ul>
        </nav>

        <div className="space-y-5">
          <Panel i={0} title={<span id="barbearia" className="scroll-mt-24">Barbearia</span>} meta="Aparece nas mensagens para os clientes.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome da barbearia"><input className="sx-input" value={s.shop_name} onChange={(e) => set({ shop_name: e.target.value })} placeholder="Barbearia do Zé" /></Field>
              <Field label="Seu nome"><input className="sx-input" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} /></Field>
              <Field label="Telefone"><input className="sx-input" inputMode="tel" value={s.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="(11) 3333-4444" /></Field>
              <Field label="Instagram"><input className="sx-input" value={s.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder="@suabarbearia" /></Field>
              <Field label="Endereço" className="sm:col-span-2"><input className="sx-input" value={s.address} onChange={(e) => set({ address: e.target.value })} placeholder="Rua, número, bairro, cidade" /></Field>
            </div>
          </Panel>

          <Panel i={1} title={<span id="horario" className="scroll-mt-24">Horário de funcionamento</span>} meta="Define a grade da agenda e quando a IA avisa que está fechado.">
            <div className="mb-4 flex flex-wrap gap-2">
              {DAYS.map((d, i) => {
                const on = s.open_days.includes(i)
                return <button key={d} type="button" onClick={() => set({ open_days: on ? s.open_days.filter((x) => x !== i) : [...s.open_days, i].sort() })} className={cx("sx-btn h-9 w-14", on ? "sx-metal" : "sx-btn-ghost text-muted-foreground")}>{d}</button>
              })}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Abre às"><input type="time" className="sx-input" value={s.open_time} onChange={(e) => set({ open_time: e.target.value })} /></Field>
              <Field label="Fecha às"><input type="time" className="sx-input" value={s.close_time} onChange={(e) => set({ close_time: e.target.value })} /></Field>
              <Field label="Intervalo da agenda"><select className="sx-input" value={s.slot_minutes} onChange={(e) => set({ slot_minutes: Number(e.target.value) })}>{[15, 20, 30, 40, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}</select></Field>
            </div>
          </Panel>

          <Panel i={2} title={<span id="ia" className="scroll-mt-24">Atendente de IA no WhatsApp</span>} meta="Responde dúvidas, informa preços e oferece horários livres quando você está ocupado.">
            <div className="mb-4 flex items-center justify-between rounded-2xl bg-[#0b0e14] p-3 ring-1 ring-[var(--sx-line)]">
              <div><p className="text-sm font-[600]">Atendente ligada</p><p className="text-xs text-muted-foreground">Funciona depois que o WhatsApp oficial é ativado em Integrações.</p></div>
              <Toggle checked={s.ai_enabled} onChange={(v) => set({ ai_enabled: v })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tom de voz"><Seg value={s.ai_tone} onChange={(v) => set({ ai_tone: v })} options={[{ value: "amigavel", label: "Amigável" }, { value: "profissional", label: "Profissional" }, { value: "descontraido", label: "Descontraído" }]} /></Field>
              <Field label="Idioma"><Seg value={s.ai_language} onChange={(v) => set({ ai_language: v })} options={[{ value: "pt-BR", label: "Português" }, { value: "en", label: "Inglês" }, { value: "es", label: "Espanhol" }]} /></Field>
            </div>
          </Panel>

          <Panel i={3} title={<span id="mensagens" className="scroll-mt-24">Mensagens de confirmação e lembrete</span>} meta="Variáveis: {cliente} {barbearia} {servico} {barbeiro} {data} {hora}">
            <div className="grid gap-5 xl:grid-cols-2">
              {([["confirm_message", "Confirmação"], ["reminder_message", "Lembrete"]] as const).map(([k, l]) => (
                <div key={k}>
                  <Field label={l}><textarea rows={4} className="sx-input" value={s[k]} onChange={(e) => set({ [k]: e.target.value } as any)} /></Field>
                  <div className="mt-2 rounded-2xl rounded-tl-md bg-[#0f2a1c] p-3 text-[0.8rem] leading-relaxed text-[#d1fae5] ring-1 ring-[rgba(74,222,128,.18)]">{fillTemplate(s[k], sample, s.shop_name || "sua barbearia")}</div>
                </div>
              ))}
            </div>
            <Field label="Enviar lembrete quantas horas antes" className="mt-4 max-w-xs"><select className="sx-input" value={s.reminder_hours} onChange={(e) => set({ reminder_hours: Number(e.target.value) })}>{[1, 2, 3, 6, 12, 24].map((h) => <option key={h} value={h}>{h} {h === 1 ? "hora" : "horas"}</option>)}</select></Field>
          </Panel>

          <Panel i={4} title={<span id="pagamentos" className="scroll-mt-24">Formas de pagamento aceitas</span>}>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PAY) as PayMethod[]).map((p) => {
                const on = s.payments.includes(p)
                return <button key={p} type="button" onClick={() => set({ payments: on ? s.payments.filter((x) => x !== p) : [...s.payments, p] })} className={cx("sx-btn", on ? "sx-metal" : "sx-btn-ghost text-muted-foreground")}>{PAY[p]}</button>
              })}
            </div>
          </Panel>

          <Panel i={5} title={<span id="notificacoes" className="scroll-mt-24">Notificações por e-mail</span>}>
            <ul className="divide-y divide-[var(--sx-line)]">
              {([["notify_new_booking", "Novo agendamento", "Quando um cliente marca um horário."], ["notify_cancel", "Cancelamento", "Quando um cliente desmarca."], ["notify_daily_summary", "Resumo do dia", "Às 20h, com faturamento e horários de amanhã."]] as const).map(([k, t, d]) => (
                <li key={k} className="flex items-center justify-between gap-4 py-3"><div><p className="text-sm font-[600]">{t}</p><p className="text-xs text-muted-foreground">{d}</p></div><Toggle checked={s[k]} onChange={(v) => set({ [k]: v } as any)} /></li>
              ))}
            </ul>
          </Panel>

          <Panel i={6} title={<span id="conta" className="scroll-mt-24">Conta e segurança</span>} meta={profile.email}>
            <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label="Nova senha"><input type="password" autoComplete="new-password" className="sx-input" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></Field>
              <Field label="Repita a senha"><input type="password" autoComplete="new-password" className="sx-input" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></Field>
              <SaveButton saving={pwSaving} onClick={changePassword} className="h-10">Trocar senha</SaveButton>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sx-line)] pt-4">
              <p className="text-sm text-muted-foreground">Perdeu um aparelho? Encerre a sessão em todos os dispositivos.</p>
              <button className="sx-btn sx-btn-danger" onClick={signOutAll}><LogOut className="size-4" /> Sair de todos os dispositivos</button>
            </div>
          </Panel>
          <div className="flex justify-end"><SaveButton saving={saving} onClick={save}>Salvar alterações</SaveButton></div>
        </div>
      </div>
    </Page>
  )
}
