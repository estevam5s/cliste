"use client"

import { Fragment, useMemo, useState } from "react"
import { BarChart3, Flame, Repeat, CircleSlash, Clock4 } from "lucide-react"
import { useBarberData, brl0, pct, addDays, startOfDay, revenueOf, sumBy, toneOf, onlyDigits } from "@/lib/barber"
import { Page, PageHeader, Panel, Seg, Stat, Bars, Donut, Meter, Empty, Skeleton, idx } from "@/components/dash/ui"

const WEEK = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]

export default function RelatoriosPage() {
  const [range, setRange] = useState<"30" | "90" | "180">("90")
  const since = useMemo(() => addDays(startOfDay(new Date()), -Number(range)), [range])
  const data = useBarberData({ appointmentsSince: since })

  const r = useMemo(() => {
    const A = data.appointments.filter((a) => a.scheduled_at && new Date(a.scheduled_at) <= new Date())
    const done = A.filter((a) => a.status === "concluido")
    // mapa de calor: dia da semana × hora
    const heat: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0))
    for (const a of A) if (a.status !== "cancelado") { const d = new Date(a.scheduled_at!); heat[(d.getDay() + 6) % 7][d.getHours()]++ }
    const usedHours = Array.from({ length: 24 }, (_, h) => h).filter((h) => heat.some((row) => row[h] > 0))
    const hours = usedHours.length ? Array.from({ length: Math.max(...usedHours) - Math.min(...usedHours) + 1 }, (_, i) => Math.min(...usedHours) + i) : Array.from({ length: 12 }, (_, i) => 9 + i)
    const heatMax = Math.max(1, ...heat.flat())
    let peak = { d: 0, h: 0, n: 0 }
    heat.forEach((row, d) => row.forEach((n, h) => { if (n > peak.n) peak = { d, h, n } }))

    // retorno: clientes (por telefone/nome) com 2+ atendimentos concluídos
    const visits = new Map<string, number>()
    for (const a of done) { const k = onlyDigits(a.phone).slice(-8) || a.name.toLowerCase(); visits.set(k, (visits.get(k) || 0) + 1) }
    const returning = [...visits.values()].filter((n) => n >= 2).length
    const lost = A.filter((a) => a.status === "faltou" || a.status === "cancelado").length

    // por mês: faltas × cancelamentos
    const months = new Map<string, { label: string; faltou: number; cancelado: number; total: number }>()
    for (const a of A) {
      const d = new Date(a.scheduled_at!), k = `${d.getFullYear()}-${d.getMonth()}`
      const m = months.get(k) || { label: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), faltou: 0, cancelado: 0, total: 0 }
      m.total++; if (a.status === "faltou") m.faltou++; if (a.status === "cancelado") m.cancelado++
      months.set(k, m)
    }
    // receita por categoria
    const cat = new Map<string, number>()
    for (const a of done) {
      const s = data.services.find((x) => x.id === a.meta.service_id)
      const k = s?.category || (a.meta.service ? "Outros" : "Sem serviço")
      cat.set(k, (cat.get(k) || 0) + revenueOf(a))
    }
    // origem dos clientes
    const src = new Map<string, number>()
    for (const c of data.clients) src.set(c.source || "não informado", (src.get(c.source || "não informado") || 0) + 1)
    // ocupação por dia da semana (minutos ocupados)
    const occ = WEEK.map((_, d) => sumBy(done.filter((a) => (new Date(a.scheduled_at!).getDay() + 6) % 7 === d), (a) => a.meta.duration || 30) / 60)

    return {
      heat, hours, heatMax, peak, returningRate: visits.size ? (returning / visits.size) * 100 : 0, uniq: visits.size,
      lostRate: A.length ? (lost / A.length) * 100 : 0, lost,
      avgDuration: done.length ? sumBy(done, (a) => a.meta.duration || 30) / done.length : 0,
      months: [...months.values()], cats: [...cat.entries()].sort((a, b) => b[1] - a[1]),
      sources: [...src.entries()].sort((a, b) => b[1] - a[1]), occ, revenue: sumBy(done, revenueOf),
    }
  }, [data.appointments, data.services, data.clients])

  return (
    <Page>
      <PageHeader eyebrow="Relatórios" title="Como a barbearia está rodando" description="Horários de pico, retorno de clientes, faltas e de onde vem o faturamento."
        actions={<Seg value={range} onChange={setRange} options={[{ value: "30", label: "30 dias" }, { value: "90", label: "90 dias" }, { value: "180", label: "6 meses" }]} />} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat i={1} label="Horário de pico" icon={Flame} color="#cbd5e1" value={r.peak.n ? `${WEEK[r.peak.d]} ${r.peak.h}h` : "—"} hint={r.peak.n ? `${r.peak.n} horários no período` : "sem dados"} />
        <Stat i={2} label="Taxa de retorno" icon={Repeat} color="#4ade80" value={pct(r.returningRate)} hint={`de ${r.uniq} clientes atendidos`} />
        <Stat i={3} label="Faltas + cancelamentos" icon={CircleSlash} color="#fbbf24" value={pct(r.lostRate)} hint={`${r.lost} horários perdidos`} />
        <Stat i={4} label="Tempo médio na cadeira" icon={Clock4} color="#60a5fa" value={`${Math.round(r.avgDuration)} min`} hint={`${brl0(r.revenue)} faturados`} />
      </div>

      <Panel i={5} title="Mapa de calor da agenda" meta="Quantidade de horários por dia da semana e hora. Use para escalar a equipe e criar promoções nos horários vazios." className="mb-5">
        {data.loading ? <Skeleton className="h-64" /> : (
          <div className="sx-scroll overflow-x-auto">
            <div className="inline-grid min-w-full gap-1" style={{ gridTemplateColumns: `44px repeat(${r.hours.length}, minmax(30px, 1fr))` }}>
              <span />
              {r.hours.map((h) => <span key={h} className="sx-figure text-center text-[0.68rem] text-muted-foreground">{h}h</span>)}
              {WEEK.map((w, d) => (
                <Fragment key={w}>
                  <span className="self-center text-[0.75rem] font-[600] text-muted-foreground">{w}</span>
                  {r.hours.map((h) => {
                    const n = r.heat[d][h], k = n / r.heatMax
                    return <span key={`${d}-${h}`} title={`${w} ${h}h: ${n} horários`} className="sx-pop h-8 rounded-md transition hover:scale-110"
                      style={{ animationDelay: `${(d * r.hours.length + h) * 6}ms`, background: n ? `color-mix(in oklab, #cbd5e1 ${Math.round(18 + k * 82)}%, #111520)` : "#0e1118" }} />
                  })}
                </Fragment>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-end gap-2 text-[0.7rem] text-muted-foreground">menos {[0.1, 0.35, 0.6, 0.85, 1].map((k) => <span key={k} className="size-3 rounded" style={{ background: `color-mix(in oklab, #cbd5e1 ${Math.round(18 + k * 82)}%, #111520)` }} />)} mais</div>
          </div>
        )}
      </Panel>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel i={6} title="Faltas e cancelamentos por mês" className="xl:col-span-2">
          {r.months.length ? <Bars items={r.months.map((m) => ({ label: m.label, a: m.faltou, b: m.cancelado }))} colors={["#fbbf24", "#f87171"]} legend={["Faltou", "Cancelou"]} height={180} /> : <Empty icon={BarChart3} title="Sem dados no período" />}
        </Panel>
        <Panel i={7} title="Receita por categoria">
          {r.cats.length ? (
            <div className="flex flex-col items-center gap-5">
              <Donut size={150} parts={r.cats.map(([k, v]) => ({ label: k, value: v, color: toneOf(k) }))} center={<p className="sx-figure text-base font-[720]">{brl0(r.revenue)}</p>} />
              <ul className="w-full space-y-2">{r.cats.map(([k, v]) => <li key={k} className="flex items-center gap-2 text-sm"><span className="size-2.5 rounded-full" style={{ background: toneOf(k) }} /><span className="flex-1">{k}</span><span className="sx-figure font-[650]">{brl0(v)}</span></li>)}</ul>
            </div>
          ) : <Empty icon={BarChart3} title="Sem receita no período" />}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel i={8} title="Horas de cadeira por dia da semana" meta="Tempo de atendimento concluído">
          <Bars items={WEEK.map((w, d) => ({ label: w, a: Math.round(r.occ[d] * 10) / 10 }))} colors={["#60a5fa"]} format={(n) => `${n} h`} height={160} />
        </Panel>
        <Panel i={9} title="De onde vêm os clientes" meta="Campo “como conheceu” do cadastro">
          {r.sources.length ? (
            <ul className="space-y-3">{r.sources.map(([k, v], i) => (
              <li key={k}><div className="mb-1 flex justify-between text-sm capitalize"><span>{k}</span><span className="sx-figure text-muted-foreground">{v}</span></div><Meter value={v} max={r.sources[0][1]} color={toneOf(k)} i={i} /></li>
            ))}</ul>
          ) : <Empty icon={BarChart3} title="Nenhum cliente cadastrado" />}
        </Panel>
      </div>
    </Page>
  )
}
