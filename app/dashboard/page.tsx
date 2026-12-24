"use client"

import { useMemo } from "react"
import Link from "next/link"
import {
  CalendarCheck2, Receipt, UserPlus, CircleSlash, Check, Scissors, Contact, CalendarPlus, Clock3, ArrowUpRight, Sparkles, CircleCheck, Circle,
} from "lucide-react"
import {
  useBarberData, brl, brl0, pct, isoDay, addDays, startOfDay, startOfMonth, revenueOf, sumBy, inRange, timeOf, STATUS, toneOf,
} from "@/lib/barber"
import { Page, PageHeader, Panel, Stat, AreaChart, Bars, Meter, Avatar, Chip, Empty, Skeleton, CountUp, cx, idx } from "@/components/dash/ui"
import { useAppointmentEditor, setStatus, WhatsAppButton } from "@/components/dash/appointment-form"
import { PlanBanner } from "@/components/dashboard/plan-banner"

const SINCE = (() => { const d = startOfMonth(new Date()); d.setMonth(d.getMonth() - 5); return d })()

export default function OverviewPage() {
  const data = useBarberData({ appointmentsSince: SINCE })
  const editor = useAppointmentEditor(data)
  const { appointments: A, services, professionals, clients, loading } = data

  const m = useMemo(() => {
    const now = new Date(), today = startOfDay(now), tomorrow = addDays(today, 1)
    const mStart = startOfMonth(now), prevStart = startOfMonth(addDays(mStart, -1))
    const elapsedPrev = new Date(prevStart.getFullYear(), prevStart.getMonth(), Math.min(now.getDate(), 28), now.getHours())
    const month = A.filter((a) => inRange(a.scheduled_at, mStart, addDays(today, 400)))
    const monthDone = month.filter((a) => a.status === "concluido" && new Date(a.scheduled_at!) < tomorrow)
    const revenue = sumBy(monthDone, revenueOf)
    const prevRevenueSamePoint = sumBy(A.filter((a) => inRange(a.scheduled_at, prevStart, elapsedPrev)), revenueOf)
    const todayList = A.filter((a) => inRange(a.scheduled_at, today, tomorrow)).sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!))
    const todayDone = todayList.filter((a) => a.status === "concluido")
    const past = month.filter((a) => new Date(a.scheduled_at!) < now)
    const lost = past.filter((a) => a.status === "cancelado" || a.status === "faltou").length
    const newClients = clients.filter((c) => new Date(c.created_at) >= mStart).length
    const ticket = monthDone.length ? revenue / monthDone.length : 0
    const projected = sumBy(month.filter((a) => new Date(a.scheduled_at!) >= now && a.status !== "cancelado" && a.status !== "faltou"), (a) => Number(a.value) || 0)

    // receita diária dos últimos 30 dias
    const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29))
    const byDay = new Map<string, number>()
    for (const a of A) if (a.status === "concluido" && a.scheduled_at) { const k = isoDay(new Date(a.scheduled_at)); byDay.set(k, (byDay.get(k) || 0) + (Number(a.value) || 0)) }
    const daily = days.map((d) => byDay.get(isoDay(d)) || 0)

    // 6 meses: receita × comissões
    const commissionOf = (a: typeof A[number]) => {
      const p = professionals.find((x) => x.id === a.meta.professional_id)
      return revenueOf(a) * ((p?.commission_pct || 0) / 100)
    }
    const months = Array.from({ length: 6 }, (_, i) => {
      const s = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1), e = new Date(now.getFullYear(), now.getMonth() - 4 + i, 1)
      const list = A.filter((a) => inRange(a.scheduled_at, s, e))
      return { label: s.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), a: sumBy(list, revenueOf), b: sumBy(list, commissionOf), active: i === 5 }
    })

    // top serviços e barbeiros no mês
    const svc = new Map<string, { name: string; n: number; total: number }>()
    const pro = new Map<string, { name: string; n: number; total: number }>()
    for (const a of monthDone) {
      const sk = a.meta.service || "Sem serviço"
      const s = svc.get(sk) || { name: sk, n: 0, total: 0 }; s.n++; s.total += Number(a.value) || 0; svc.set(sk, s)
      if (a.meta.professional) { const p = pro.get(a.meta.professional) || { name: a.meta.professional, n: 0, total: 0 }; p.n++; p.total += Number(a.value) || 0; pro.set(a.meta.professional, p) }
    }
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, i), list = A.filter((a) => inRange(a.scheduled_at, d, addDays(d, 1)) && a.status !== "cancelado")
      return { d, n: list.length, v: sumBy(list, (a) => Number(a.value) || 0) }
    })
    return {
      revenue, trend: prevRevenueSamePoint ? ((revenue - prevRevenueSamePoint) / prevRevenueSamePoint) * 100 : null,
      todayList, todayDone, lostRate: past.length ? (lost / past.length) * 100 : 0, lost, newClients, ticket, projected, daily, days, months,
      topServices: [...svc.values()].sort((a, b) => b.total - a.total).slice(0, 5),
      topPros: [...pro.values()].sort((a, b) => b.total - a.total).slice(0, 5),
      week, monthCount: monthDone.length,
    }
  }, [A, clients, professionals])

  const steps = [
    { done: services.length > 0, label: "Cadastre os serviços e preços", href: "/dashboard/servicos", icon: Scissors },
    { done: professionals.length > 0, label: "Adicione os barbeiros e a comissão", href: "/dashboard/profissionais", icon: Contact },
    { done: A.length > 0, label: "Crie o primeiro agendamento", href: "/dashboard/appointments?novo=1", icon: CalendarPlus },
    { done: clients.length > 0, label: "Monte a base de clientes", href: "/dashboard/leads", icon: UserPlus },
  ]
  const pending = steps.filter((s) => !s.done).length
  const hello = (() => { const h = new Date().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite" })()

  return (
    <Page>
      {editor.modal}
      <PageHeader eyebrow={new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })} title={`${hello}! Este é o movimento da barbearia.`}
        description="Faturamento, cadeira de hoje e desempenho da equipe, calculados a partir da sua agenda."
        actions={<>
          <Link href="/dashboard/financeiro" className="sx-btn sx-btn-ghost">Ver caixa</Link>
          <button className="sx-btn sx-btn-accent" onClick={() => editor.openNew()}><CalendarPlus className="size-4" /> Agendar</button>
        </>} />

      <PlanBanner />

      {!loading && pending > 0 && (
        <Panel className="mb-5" title={`Configure a barbearia · ${4 - pending} de 4`} meta="Leva uns 5 minutos e deixa o painel com números de verdade.">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {steps.map((s, i) => (
              <Link key={s.label} href={s.href} className={cx("sx-raised sx-rise sx-hover-lift flex items-center gap-3 p-3.5 text-[0.85rem]", s.done && "opacity-60")} style={idx(i)}>
                {s.done ? <CircleCheck className="size-5 shrink-0 text-[var(--sx-in)]" /> : <Circle className="size-5 shrink-0 text-muted-foreground" />}
                <span className={cx("font-[560]", s.done && "line-through")}>{s.label}</span>
              </Link>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        {/* Faturamento do mês, a "placa de metal" do Sixpence */}
        <section className="sx-panel sx-rise relative overflow-hidden">
          <div className="sx-metal sx-drop relative m-2 overflow-hidden rounded-[18px] p-5 sm:p-6">
            <svg viewBox="-100 -100 200 200" className="pointer-events-none absolute -bottom-40 -left-24 size-[22rem] opacity-[0.09]" fill="none" stroke="currentColor" strokeWidth="0.5" aria-hidden>
              {Array.from({ length: 28 }, (_, i) => <ellipse key={i} rx="98" ry="36" transform={`rotate(${(i * 180) / 28})`} />)}
            </svg>
            <div className="relative grid items-stretch gap-5 lg:grid-cols-[1fr_minmax(0,1.05fr)]">
              <div className="flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[0.8125rem] font-[650] opacity-70">Faturamento do mês</p>
                  <span className={cx("rounded-full px-2.5 py-1 text-[0.72rem] font-[650]", m.trend == null ? "bg-black/[0.07]" : m.trend >= 0 ? "bg-[#2f4d12]/15 text-[#2f4d12]" : "bg-[#8a2f0b]/15 text-[#8a2f0b]")}>
                    {m.trend == null ? "Primeiro mês com dados" : `${m.trend >= 0 ? "▲" : "▼"} ${Math.abs(m.trend).toFixed(0)}% vs. mês passado`}
                  </span>
                </div>
                <p className="sx-figure text-[2.6rem] font-[740] leading-none tracking-[-0.03em] sm:text-[3.4rem]">
                  {loading ? "R$ ··· " : <CountUp value={m.revenue} format={(n) => brl(n)} />}
                </p>
                <p className="text-[0.78rem] font-[560] opacity-60">Somente atendimentos concluídos no mês atual</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["Atendimentos", String(m.monthCount)],
                  ["Ticket médio", brl0(m.ticket)],
                  ["A receber (agenda)", brl0(m.projected)],
                  ["Novos clientes", String(m.newClients)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-[14px] border border-black/[0.08] bg-white/45 px-3.5 py-3 backdrop-blur-[2px]">
                    <p className="text-[0.74rem] font-[560] opacity-60">{l}</p>
                    <p className="sx-figure mt-1 text-[1.2rem] font-[720] leading-tight">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="px-5 pb-4 pt-3">
            <div className="mb-1 flex items-center justify-between text-[0.75rem] text-muted-foreground">
              <span>Receita diária · últimos 30 dias</span>
              <span className="sx-figure">{brl0(m.daily.reduce((s, n) => s + n, 0))}</span>
            </div>
            {loading ? <Skeleton className="h-[130px]" /> : (
              <AreaChart data={m.daily} height={130} format={brl} labels={m.days.map((d) => d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }))} />
            )}
          </div>
        </section>

        {/* Cadeira de hoje */}
        <Panel i={1} title="Hoje na cadeira" meta={`${m.todayList.length} horários · ${m.todayDone.length} concluídos`}
          action={<Link href="/dashboard/appointments" className="text-[0.8125rem] font-semibold text-[var(--sx-out)] hover:underline">Agenda</Link>}
          bodyClassName="pt-3">
          {loading ? <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
            : m.todayList.length === 0 ? (
              <Empty icon={Clock3} title="Nenhum horário hoje" text="Quando alguém agendar, aparece aqui na ordem do dia." action={<button className="sx-btn sx-btn-accent" onClick={() => editor.openNew()}>Agendar agora</button>} />
            ) : (
              <ol className="sx-scroll max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
                {m.todayList.map((a, i) => {
                  const st = STATUS[a.status], late = a.status === "agendado" || a.status === "confirmado" ? new Date(a.scheduled_at!) < new Date() : false
                  return (
                    <li key={a.id} className="sx-rise group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-[var(--accent)]" style={idx(i)}>
                      <span className="sx-figure w-12 shrink-0 text-[0.85rem] font-[700]">{timeOf(a.scheduled_at)}</span>
                      <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: st.color }} />
                      <button className="min-w-0 flex-1 text-left" onClick={() => editor.openEdit(a)}>
                        <p className="truncate text-[0.875rem] font-[620]">{a.name}</p>
                        <p className="truncate text-[0.75rem] text-muted-foreground">{[a.meta.service, a.meta.professional].filter(Boolean).join(" · ") || st.label}{late && " · atrasado"}</p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <WhatsAppButton a={a} compact kind="reminder" />
                        {a.status !== "concluido" && a.status !== "cancelado" && (
                          <button title="Concluir com Pix" onClick={() => setStatus(a, "concluido", data, a.meta.payment || "pix")} className="sx-btn sx-btn-ghost size-8 px-0"><Check className="size-4 text-[var(--sx-in)]" /></button>
                        )}
                        {a.status === "concluido" && <Chip color={st.color}>{brl0(a.value)}</Chip>}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat i={2} label="Atendimentos hoje" icon={CalendarCheck2} color="#4ade80" value={<CountUp value={m.todayList.filter((a) => a.status !== "cancelado").length} />} hint={`${m.todayDone.length} concluídos`} />
        <Stat i={3} label="Ticket médio do mês" icon={Receipt} color="#fbbf24" value={<CountUp value={m.ticket} format={brl0} />} hint="por atendimento concluído" />
        <Stat i={4} label="Clientes na base" icon={UserPlus} color="#60a5fa" value={<CountUp value={clients.length} />} hint={`+${m.newClients} este mês`} />
        <Stat i={5} label="Faltas e cancelamentos" icon={CircleSlash} color="#cbd5e1" value={pct(m.lostRate)} hint={`${m.lost} no mês`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Panel i={6} className="xl:col-span-2" title="Receita × comissões" meta="Últimos 6 meses, só atendimentos concluídos">
          {loading ? <Skeleton className="h-[200px]" /> : <Bars items={m.months} height={190} format={brl0} legend={["Receita", "Comissões"]} />}
        </Panel>
        <Panel i={7} title="Próximos 7 dias" meta="Horários marcados por dia">
          <div className="space-y-2.5">
            {m.week.map((w, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className={cx("w-16 shrink-0 text-[0.8rem] capitalize", i === 0 ? "font-[700]" : "text-muted-foreground")}>{i === 0 ? "Hoje" : w.d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" })}</span>
                <div className="flex-1"><Meter value={w.n} max={Math.max(...m.week.map((x) => x.n), 1)} color={i === 0 ? "var(--sx-out)" : "var(--sx-saved)"} i={i} /></div>
                <span className="sx-figure w-20 shrink-0 text-right text-[0.8rem]">{w.n} · {brl0(w.v)}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel i={8} title="Serviços que mais faturam" meta="No mês" action={<Link href="/dashboard/servicos" className="text-[0.8125rem] font-semibold text-[var(--sx-out)] hover:underline">Serviços</Link>}>
          {m.topServices.length === 0 ? <Empty icon={Scissors} title="Sem atendimentos concluídos no mês" text="Conclua atendimentos na agenda para ver o ranking." /> : (
            <ul className="space-y-3.5">
              {m.topServices.map((s, i) => (
                <li key={s.name}>
                  <div className="mb-1.5 flex justify-between text-[0.85rem]"><span className="font-[600]">{s.name}</span><span className="sx-figure text-muted-foreground">{s.n}× · <span className="text-foreground">{brl0(s.total)}</span></span></div>
                  <Meter value={s.total} max={m.topServices[0].total} color={toneOf(s.name)} i={i} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel i={9} title="Equipe no mês" meta="Faturamento por barbeiro" action={<Link href="/dashboard/profissionais" className="text-[0.8125rem] font-semibold text-[var(--sx-out)] hover:underline">Barbeiros</Link>}>
          {m.topPros.length === 0 ? <Empty icon={Contact} title="Ainda sem ranking" text="Vincule o barbeiro no agendamento para medir a produção de cada um." /> : (
            <ul className="space-y-2">
              {m.topPros.map((p, i) => (
                <li key={p.name} className="sx-rise flex items-center gap-3 rounded-2xl p-2 transition hover:bg-[var(--accent)]" style={idx(i)}>
                  <span className="sx-figure w-5 text-center text-[0.8rem] font-[700] text-muted-foreground">{i + 1}</span>
                  <Avatar name={p.name} size={34} />
                  <div className="min-w-0 flex-1"><p className="truncate text-[0.875rem] font-[620]">{p.name}</p><p className="text-[0.75rem] text-muted-foreground">{p.n} atendimentos</p></div>
                  <span className="sx-figure text-[0.9rem] font-[700]">{brl0(p.total)}</span>
                  {i === 0 && <Sparkles className="size-4 text-[var(--sx-extra)]" />}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[0.75rem] text-muted-foreground">
        Atalhos: <kbd className="rounded bg-[#1a2030] px-1.5">N</kbd> novo agendamento · <kbd className="rounded bg-[#1a2030] px-1.5">G</kbd>+<kbd className="rounded bg-[#1a2030] px-1.5">A</kbd> agenda · <kbd className="rounded bg-[#1a2030] px-1.5">⌘K</kbd> buscar cliente <ArrowUpRight className="size-3" />
      </p>
    </Page>
  )
}
