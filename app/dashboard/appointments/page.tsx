"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight, CalendarPlus, CalendarDays, Download, Check, X, UserX, CalendarX2 } from "lucide-react"
import {
  useBarberData, type Appointment, type ApptStatus, STATUS, PAY, brl, brl0, isoDay, addDays, startOfDay, startOfWeek, inRange, timeOf, dayLabel,
  loadSettings, DEFAULT_SETTINGS, type ShopSettings, sumBy, downloadCsv, toneOf, fmtPhone,
} from "@/lib/barber"
import { Page, PageHeader, Panel, Seg, Chip, Empty, Skeleton, Avatar, cx, idx } from "@/components/dash/ui"
import { useAppointmentEditor, setStatus, WhatsAppButton } from "@/components/dash/appointment-form"

type View = "dia" | "semana" | "lista"
const HOUR_PX = 72

export default function AgendaPage() {
  return <Suspense fallback={null}><Agenda /></Suspense>
}

function Agenda() {
  const router = useRouter()
  const params = useSearchParams()
  const data = useBarberData({ appointmentsSince: addDays(startOfDay(new Date()), -120) })
  const editor = useAppointmentEditor(data)
  const [view, setView] = useState<View>("dia")
  const [day, setDay] = useState(() => startOfDay(new Date()))
  const [pro, setPro] = useState<string>("todos")
  const [status, setStatusFilter] = useState<"todos" | ApptStatus>("todos")
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS)

  useEffect(() => { loadSettings().then(setSettings) }, [])
  useEffect(() => {
    if (params.get("novo") === "1" && !data.loading) { editor.openNew(); router.replace("/dashboard/appointments") }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, data.loading])

  const filtered = useMemo(() => data.appointments.filter((a) =>
    (pro === "todos" || (pro === "sem" ? !a.meta.professional_id : a.meta.professional_id === pro)) &&
    (status === "todos" || a.status === status)), [data.appointments, pro, status])

  const range = view === "semana" ? [startOfWeek(day), addDays(startOfWeek(day), 7)] : view === "lista" ? [startOfWeek(day), addDays(startOfWeek(day), 7)] : [day, addDays(day, 1)]
  const inView = filtered.filter((a) => inRange(a.scheduled_at, range[0], range[1])).sort((a, b) => (a.scheduled_at || "").localeCompare(b.scheduled_at || ""))
  const step = view === "dia" ? 1 : 7
  const title = view === "dia" ? dayLabel(day) : `${range[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} a ${addDays(range[1], -1).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}`

  const totals = {
    n: inView.filter((a) => a.status !== "cancelado").length,
    done: inView.filter((a) => a.status === "concluido").length,
    value: sumBy(inView.filter((a) => a.status !== "cancelado" && a.status !== "faltou"), (a) => Number(a.value) || 0),
  }

  const exportCsv = () => downloadCsv(`agenda-${isoDay(range[0])}.csv`, [
    ["Data", "Hora", "Cliente", "Telefone", "Serviço", "Barbeiro", "Status", "Pagamento", "Valor"],
    ...inView.map((a) => [new Date(a.scheduled_at!).toLocaleDateString("pt-BR"), timeOf(a.scheduled_at), a.name, a.phone, a.meta.service, a.meta.professional, STATUS[a.status].label, a.meta.payment ? PAY[a.meta.payment] : "", (Number(a.value) || 0).toFixed(2).replace(".", ",")]),
  ])

  return (
    <Page>
      {editor.modal}
      <PageHeader eyebrow="Agenda" title={title.charAt(0).toUpperCase() + title.slice(1)}
        description={`${totals.n} horários · ${totals.done} concluídos · ${brl(totals.value)} previstos`}
        actions={<>
          <button className="sx-btn sx-btn-ghost" onClick={exportCsv}><Download className="size-4" /> CSV</button>
          <button className="sx-btn sx-btn-accent" onClick={() => editor.openNew({ at: view === "dia" && isoDay(day) !== isoDay(new Date()) ? new Date(day.getTime() + 9 * 3600000) : undefined })}><CalendarPlus className="size-4" /> Novo</button>
        </>} />

      <div className="sx-rise mb-5 flex flex-wrap items-center gap-2" style={idx(1)}>
        <div className="flex items-center gap-1">
          <button className="sx-btn sx-btn-ghost size-9 px-0" aria-label="Anterior" onClick={() => setDay(addDays(day, -step))}><ChevronLeft className="size-4" /></button>
          <button className="sx-btn sx-btn-ghost" onClick={() => setDay(startOfDay(new Date()))}>Hoje</button>
          <button className="sx-btn sx-btn-ghost size-9 px-0" aria-label="Próximo" onClick={() => setDay(addDays(day, step))}><ChevronRight className="size-4" /></button>
          <input type="date" className="sx-input ml-1 h-9 w-[150px] rounded-full" value={isoDay(day)} onChange={(e) => e.target.value && setDay(new Date(`${e.target.value}T00:00:00`))} aria-label="Ir para a data" />
        </div>
        <Seg value={view} onChange={setView} options={[{ value: "dia", label: "Dia" }, { value: "semana", label: "Semana" }, { value: "lista", label: "Lista" }]} />
        <div className="ml-auto flex flex-wrap gap-2">
          <select className="sx-input h-9 w-auto rounded-full" value={pro} onChange={(e) => setPro(e.target.value)} aria-label="Filtrar barbeiro">
            <option value="todos">Todos os barbeiros</option>
            {data.professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option value="sem">Sem barbeiro</option>
          </select>
          <select className="sx-input h-9 w-auto rounded-full" value={status} onChange={(e) => setStatusFilter(e.target.value as any)} aria-label="Filtrar status">
            <option value="todos">Todos os status</option>
            {(Object.keys(STATUS) as ApptStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
          </select>
        </div>
      </div>

      {data.loading ? <Skeleton className="h-[560px] rounded-[22px]" />
        : view === "dia" ? <DayView day={day} list={inView} data={data} settings={settings} pro={pro} onNew={editor.openNew} onEdit={editor.openEdit} />
        : view === "semana" ? <WeekView start={range[0]} list={inView} onEdit={editor.openEdit} onNew={(d) => editor.openNew({ at: new Date(d.getTime() + 9 * 3600000) })} onPick={(d) => { setDay(d); setView("dia") }} />
        : <ListView list={inView} data={data} onEdit={editor.openEdit} />}
    </Page>
  )
}

/* ----------------------------------------------------------------- dia */
function DayView({ day, list, data, settings, pro, onNew, onEdit }: {
  day: Date; list: Appointment[]; data: ReturnType<typeof useBarberData>; settings: ShopSettings; pro: string;
  onNew: (p?: any) => void; onEdit: (a: Appointment) => void
}) {
  const [oh, om] = settings.open_time.split(":").map(Number)
  const [ch] = settings.close_time.split(":").map(Number)
  const first = Math.min(oh, ...list.map((a) => new Date(a.scheduled_at!).getHours()))
  const last = Math.max(ch, ...list.map((a) => new Date(a.scheduled_at!).getHours() + 1))
  const hours = Array.from({ length: Math.max(1, last - first) }, (_, i) => first + i)
  const pros = data.professionals.filter((p) => (pro === "todos" || p.id === pro) && (p.active !== false || list.some((a) => a.meta.professional_id === p.id)))
  const cols = [...pros.map((p) => ({ id: p.id, name: p.name })), ...(list.some((a) => !a.meta.professional_id) || pros.length === 0 ? [{ id: "", name: pros.length ? "Sem barbeiro" : "Agenda" }] : [])]
  const now = new Date()
  const nowTop = isoDay(now) === isoDay(day) ? ((now.getHours() - first) * 60 + now.getMinutes()) * (HOUR_PX / 60) : null
  void om

  if (!list.length && !pros.length && !data.services.length) {
    return <Panel><Empty icon={CalendarDays} title="Agenda vazia" text="Cadastre serviços e barbeiros para montar a agenda por cadeira. Você já pode criar agendamentos." action={<button className="sx-btn sx-btn-accent" onClick={() => onNew()}>Criar agendamento</button>} /></Panel>
  }

  return (
    <section className="sx-panel sx-rise overflow-hidden" style={idx(2)}>
      <div className="sx-scroll overflow-x-auto">
        <div style={{ minWidth: 72 + cols.length * 190 }}>
          <div className="sticky top-0 z-10 flex border-b border-[var(--sx-line)] bg-[var(--card)]">
            <div className="w-[72px] shrink-0" />
            {cols.map((c) => {
              const mine = list.filter((a) => (a.meta.professional_id || "") === c.id && a.status !== "cancelado")
              return (
                <div key={c.id || "none"} className="flex flex-1 items-center gap-2.5 border-l border-[var(--sx-line)] px-3 py-3">
                  <Avatar name={c.name} size={30} />
                  <div className="min-w-0"><p className="truncate text-[0.85rem] font-[650]">{c.name}</p><p className="text-[0.7rem] text-muted-foreground">{mine.length} horários · {brl0(sumBy(mine, (a) => Number(a.value) || 0))}</p></div>
                </div>
              )
            })}
          </div>
          <div className="relative flex">
            <div className="w-[72px] shrink-0">
              {hours.map((h) => <div key={h} className="sx-figure relative border-b border-[var(--sx-line)] pr-3 text-right text-[0.72rem] text-muted-foreground" style={{ height: HOUR_PX }}><span className="relative -top-2">{String(h).padStart(2, "0")}:00</span></div>)}
            </div>
            {cols.map((c) => (
              <div key={c.id || "none"} className="relative flex-1 border-l border-[var(--sx-line)]">
                {hours.map((h) => (
                  <div key={h} className="border-b border-[var(--sx-line)]" style={{ height: HOUR_PX }}>
                    {[0, 30].map((m) => (
                      <button key={m} aria-label={`Agendar às ${h}:${m || "00"}`} className="block h-1/2 w-full transition hover:bg-[rgba(255,255,255,.07)]"
                        onClick={() => { const d = new Date(day); d.setHours(h, m, 0, 0); onNew({ at: d, professional_id: c.id }) }} />
                    ))}
                  </div>
                ))}
                {list.filter((a) => (a.meta.professional_id || "") === c.id).map((a, i) => {
                  const d = new Date(a.scheduled_at!)
                  const top = ((d.getHours() - first) * 60 + d.getMinutes()) * (HOUR_PX / 60)
                  const h = Math.max(34, (a.meta.duration || 30) * (HOUR_PX / 60) - 4)
                  const st = STATUS[a.status]
                  return (
                    <button key={a.id} onClick={() => onEdit(a)} className="sx-pop absolute left-1.5 right-1.5 overflow-hidden rounded-xl px-2.5 py-1.5 text-left transition hover:z-10 hover:scale-[1.015]"
                      style={{ top: top + 2, height: h, animationDelay: `${i * 40}ms`, background: `color-mix(in oklab, ${st.color} 16%, #0e1118)`, boxShadow: `inset 3px 0 0 ${st.color}, inset 0 0 0 1px color-mix(in oklab, ${st.color} 30%, transparent)`, opacity: a.status === "cancelado" ? 0.5 : 1 }}>
                      <p className="truncate text-[0.78rem] font-[680]">{timeOf(a.scheduled_at)} · {a.name}</p>
                      {h > 44 && <p className="truncate text-[0.7rem] text-muted-foreground">{a.meta.service || st.label}{a.value ? ` · ${brl0(a.value)}` : ""}</p>}
                    </button>
                  )
                })}
              </div>
            ))}
            {nowTop != null && nowTop > 0 && nowTop < hours.length * HOUR_PX && (
              <div className="pointer-events-none absolute left-[64px] right-0 z-20 flex items-center" style={{ top: nowTop }}>
                <span className="size-2.5 rounded-full bg-[var(--sx-out)]" /><span className="h-px flex-1 bg-[var(--sx-out)]" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- semana */
function WeekView({ start, list, onEdit, onNew, onPick }: { start: Date; list: Appointment[]; onEdit: (a: Appointment) => void; onNew: (d: Date) => void; onPick: (d: Date) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const today = isoDay(new Date())
  return (
    <div className="grid gap-3 md:grid-cols-7">
      {days.map((d, i) => {
        const mine = list.filter((a) => isoDay(new Date(a.scheduled_at!)) === isoDay(d))
        const on = isoDay(d) === today
        return (
          <div key={i} className={cx("sx-panel sx-rise flex min-h-[260px] flex-col p-3", on && "ring-1 ring-[var(--sx-out)]")} style={idx(i)}>
            <button onClick={() => onPick(d)} className="mb-2 flex items-baseline justify-between text-left">
              <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground">{d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</span>
              <span className={cx("sx-figure text-xl font-[720]", on && "text-[var(--sx-out)]")}>{d.getDate()}</span>
            </button>
            <div className="flex-1 space-y-1.5">
              {mine.map((a) => (
                <button key={a.id} onClick={() => onEdit(a)} className="block w-full rounded-xl px-2 py-1.5 text-left text-[0.75rem] transition hover:brightness-125"
                  style={{ background: `color-mix(in oklab, ${STATUS[a.status].color} 14%, #0e1118)`, boxShadow: `inset 2px 0 0 ${STATUS[a.status].color}` }}>
                  <span className="sx-figure font-[700]">{timeOf(a.scheduled_at)}</span> <span className="truncate">{a.name.split(" ")[0]}</span>
                  {a.meta.service && <span className="block truncate text-muted-foreground">{a.meta.service}</span>}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-[0.7rem] text-muted-foreground">
              <span>{mine.length} · {brl0(sumBy(mine.filter((a) => a.status !== "cancelado"), (a) => Number(a.value) || 0))}</span>
              <button onClick={() => onNew(d)} className="rounded-full px-2 py-0.5 font-semibold text-[var(--sx-out)] hover:bg-[var(--accent)]">+ Agendar</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ----------------------------------------------------------------- lista */
function ListView({ list, data, onEdit }: { list: Appointment[]; data: ReturnType<typeof useBarberData>; onEdit: (a: Appointment) => void }) {
  if (!list.length) return <Panel><Empty icon={CalendarX2} title="Nada nesta semana" text="Mude a semana ou os filtros para ver outros horários." /></Panel>
  return (
    <section className="sx-panel sx-rise overflow-hidden" style={idx(2)}>
      <div className="sx-scroll overflow-x-auto">
        <table className="sx-table w-full min-w-[860px]">
          <thead><tr><th>Quando</th><th>Cliente</th><th>Serviço</th><th>Barbeiro</th><th>Status</th><th className="!text-right">Valor</th><th className="!text-right">Ações</th></tr></thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id} className="cursor-pointer" onClick={() => onEdit(a)}>
                <td className="sx-figure whitespace-nowrap"><span className="font-[650]">{timeOf(a.scheduled_at)}</span> <span className="text-muted-foreground">{new Date(a.scheduled_at!).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}</span></td>
                <td><p className="font-[600]">{a.name}</p><p className="text-[0.75rem] text-muted-foreground">{fmtPhone(a.phone)}</p></td>
                <td>{a.meta.service ? <Chip color={toneOf(a.meta.service)} dot>{a.meta.service}</Chip> : <span className="text-muted-foreground">—</span>}</td>
                <td className="text-muted-foreground">{a.meta.professional || "—"}</td>
                <td><Chip color={STATUS[a.status].color} dot>{STATUS[a.status].label}{a.meta.payment && a.status === "concluido" ? ` · ${PAY[a.meta.payment]}` : ""}</Chip></td>
                <td className="sx-figure text-right font-[650]">{brl(a.value)}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-1">
                    <WhatsAppButton a={a} compact kind="confirm" />
                    {a.status !== "concluido" && <button title="Concluir (Pix)" className="sx-btn sx-btn-ghost size-8 px-0" onClick={() => setStatus(a, "concluido", data, a.meta.payment || "pix")}><Check className="size-4 text-[var(--sx-in)]" /></button>}
                    {a.status !== "faltou" && a.status !== "concluido" && <button title="Marcar falta" className="sx-btn sx-btn-ghost size-8 px-0" onClick={() => setStatus(a, "faltou", data)}><UserX className="size-4 text-[var(--sx-extra)]" /></button>}
                    {a.status !== "cancelado" && a.status !== "concluido" && <button title="Cancelar" className="sx-btn sx-btn-ghost size-8 px-0" onClick={() => setStatus(a, "cancelado", data)}><X className="size-4 text-[var(--sx-bad)]" /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
