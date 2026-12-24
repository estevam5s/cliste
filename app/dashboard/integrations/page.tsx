"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import toast from "react-hot-toast"
import { MessageCircle, Instagram, CalendarDays, FileSpreadsheet, Webhook, Copy, Download, CheckCircle2, Link2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useBarberData, waLink, onlyDigits, addDays, startOfDay, inRange } from "@/lib/barber"
import { Page, PageHeader, Panel, Field, SaveButton, Chip, idx } from "@/components/dash/ui"

type Integ = { whatsapp?: string; instagram?: string; meta_requested?: boolean }

export default function IntegracoesPage() {
  const data = useBarberData({ appointmentsSince: startOfDay(new Date()) })
  const [cfg, setCfg] = useState<Integ>({})
  const [saving, setSaving] = useState(false)
  useEffect(() => { supabase.auth.getUser().then(({ data: { user } }) => setCfg(((user?.user_metadata as any)?.integrations) || {})) }, [])

  const persist = async (next: Integ, msg: string) => {
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ data: { integrations: next } })
    setSaving(false)
    if (error) return toast.error("Não foi possível salvar.")
    setCfg(next); toast.success(msg)
  }
  const bookingLink = waLink(cfg.whatsapp, "Olá! Quero agendar um horário na barbearia.")
  const copy = async (t: string) => { await navigator.clipboard.writeText(t); toast.success("Copiado.") }

  // exporta os próximos 60 dias em .ics (abre no Google Agenda, Apple e Outlook)
  const exportIcs = () => {
    const now = startOfDay(new Date()), end = addDays(now, 60)
    const list = data.appointments.filter((a) => inRange(a.scheduled_at, now, end) && a.status !== "cancelado")
    if (!list.length) return toast("Nenhum horário nos próximos 60 dias.")
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
    const esc = (s: string) => s.replace(/[,;\\]/g, (m) => `\\${m}`).replace(/\n/g, "\\n")
    const ev = list.map((a) => {
      const s = new Date(a.scheduled_at!), e = new Date(s.getTime() + (a.meta.duration || 30) * 60000)
      return ["BEGIN:VEVENT", `UID:${a.id}@cliste`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`,
        `SUMMARY:${esc(`${a.meta.service || "Atendimento"} · ${a.name}`)}`, `DESCRIPTION:${esc([a.meta.professional && `Barbeiro: ${a.meta.professional}`, a.phone && `WhatsApp: ${a.phone}`, a.note].filter(Boolean).join("\n"))}`, "END:VEVENT"].join("\r\n")
    })
    const blob = new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cliste//Agenda//PT-BR", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "agenda-cliste.ics"; a.click()
    toast.success(`${list.length} horários exportados.`)
  }

  const cards = [
    {
      icon: MessageCircle, color: "#25d366", title: "WhatsApp da barbearia", status: onlyDigits(cfg.whatsapp).length >= 10 ? "Conectado" : "Configurar",
      text: "Número usado nos botões de confirmação, lembrete e reativação de clientes.",
      body: (
        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); persist({ ...cfg, whatsapp: (e.currentTarget.elements.namedItem("wa") as HTMLInputElement).value }, "WhatsApp salvo.") }}>
          <Field label="Número com DDD" className="flex-1"><input name="wa" defaultValue={cfg.whatsapp || ""} key={cfg.whatsapp} className="sx-input" inputMode="tel" placeholder="(11) 98765-4321" /></Field>
          <SaveButton saving={saving} type="submit" className="h-10">Salvar</SaveButton>
        </form>
      ),
    },
    {
      icon: Instagram, color: "#e1306c", title: "Link de agendamento para a bio", status: bookingLink ? "Pronto" : "Precisa do WhatsApp",
      text: "Cole na bio do Instagram e no Google Meu Negócio. O cliente cai direto na conversa com a mensagem pronta.",
      body: bookingLink ? (
        <div className="flex items-center gap-2 rounded-xl bg-[#0a0c11] p-2 pl-3 ring-1 ring-[var(--sx-line)]">
          <Link2 className="size-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{bookingLink}</span>
          <button className="sx-btn sx-btn-ghost h-8" onClick={() => copy(bookingLink)}><Copy className="size-3.5" /> Copiar</button>
        </div>
      ) : <p className="text-sm text-muted-foreground">Salve o WhatsApp acima para gerar o link.</p>,
    },
    {
      icon: CalendarDays, color: "#60a5fa", title: "Google Agenda, Apple e Outlook", status: "Disponível",
      text: "Exporte os horários dos próximos 60 dias em .ics e importe no calendário do celular de cada barbeiro.",
      body: <button className="sx-btn sx-btn-ghost" onClick={exportIcs}><Download className="size-4" /> Baixar agenda (.ics)</button>,
    },
    {
      icon: FileSpreadsheet, color: "#4ade80", title: "Planilhas e contador", status: "Disponível",
      text: "Agenda, clientes, comissões e fechamento de caixa saem em CSV pronto para Excel e Google Planilhas.",
      body: <div className="flex flex-wrap gap-2"><Link className="sx-btn sx-btn-ghost" href="/dashboard/financeiro">Caixa</Link><Link className="sx-btn sx-btn-ghost" href="/dashboard/profissionais">Comissões</Link><Link className="sx-btn sx-btn-ghost" href="/dashboard/leads">Clientes</Link></div>,
    },
    {
      icon: MessageCircle, color: "#cbd5e1", title: "WhatsApp oficial (API da Meta) + IA", status: cfg.meta_requested ? "Solicitado" : "Plano Starter ou superior",
      text: "Número oficial verificado com atendente de IA respondendo 24h e lembretes automáticos. A ativação é feita pela nossa equipe junto com você.",
      body: cfg.meta_requested ? <p className="flex items-center gap-2 text-sm text-[var(--sx-in)]"><CheckCircle2 className="size-4" /> Pedido enviado. Vamos entrar em contato pelo WhatsApp cadastrado.</p>
        : <button className="sx-btn sx-btn-accent" disabled={!onlyDigits(cfg.whatsapp)} onClick={() => persist({ ...cfg, meta_requested: true }, "Pedido de ativação registrado.")}>Solicitar ativação</button>,
    },
    {
      icon: Webhook, color: "#e2e8f0", title: "API e webhooks", status: "Plano Pro",
      text: "Integração com sistemas próprios, ERPs e automações (n8n, Make). Chaves de API são emitidas pelo suporte no plano Pro.",
      body: <Link href="/dashboard/billing" className="sx-btn sx-btn-ghost">Ver planos</Link>,
    },
  ]

  return (
    <Page>
      <PageHeader eyebrow="Conta" title="Integrações" description="Conecte o WhatsApp da barbearia, gere o link da bio e leve a agenda para o calendário do celular." />
      <div className="grid gap-5 lg:grid-cols-2">
        {cards.map((c, i) => (
          <Panel key={c.title} i={i} title={<span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${c.color} 16%, transparent)`, color: c.color }}><c.icon className="size-4" /></span>{c.title}</span>}
            action={<Chip color={/Conectado|Pronto|Disponível|Solicitado/.test(c.status) ? "#4ade80" : "#94a3b8"} dot>{c.status}</Chip>}>
            <p className="mb-4 text-sm text-muted-foreground">{c.text}</p>
            {c.body}
          </Panel>
        ))}
      </div>
      <p className="sx-rise mt-6 text-center text-xs text-muted-foreground" style={idx(7)}>A cobrança da Meta por conversa no WhatsApp oficial é separada da assinatura do Cliste.</p>
    </Page>
  )
}
