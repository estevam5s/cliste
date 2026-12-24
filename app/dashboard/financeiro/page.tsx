"use client"

import { useMemo, useState } from "react"
import { Wallet, Percent, Landmark, Receipt, Download, AlertCircle, Check } from "lucide-react"
import {
  useBarberData, type Appointment, type PayMethod, PAY, brl, brl0, addDays, startOfDay, startOfMonth, startOfWeek, inRange, revenueOf, sumBy, timeOf, isoDay, downloadCsv,
} from "@/lib/barber"
import { Page, PageHeader, Panel, Seg, Stat, Donut, AreaChart, Empty, Skeleton, Chip, cx, idx } from "@/components/dash/ui"
import { setStatus } from "@/components/dash/appointment-form"

type Period = "hoje" | "semana" | "mes" | "anterior"
const PAY_COLORS: Record<PayMethod, string> = { pix: "#4ade80", dinheiro: "#fbbf24", credito: "#60a5fa", debito: "#cbd5e1" }

export default function FinanceiroPage() {
  const since = useMemo(() => { const d = startOfMonth(new Date()); d.setMonth(d.getMonth() - 1); return d }, [])
  const data = useBarberData({ appointmentsSince: since })
  const [period, setPeriod] = useState<Period>("mes")

  const [from, to] = useMemo(() => {
    const today = startOfDay(new Date()), tomorrow = addDays(today, 1)
    if (period === "hoje") return [today, tomorrow]
    if (period === "semana") return [startOfWeek(today), tomorrow]
    if (period === "mes") return [startOfMonth(today), tomorrow]
    return [startOfMonth(addDays(startOfMonth(today), -1)), startOfMonth(today)]
  }, [period])

  const f = useMemo(() => {
    const inP = data.appointments.filter((a) => inRange(a.scheduled_at, from, to))
    const done = inP.filter((a) => a.status === "concluido").sort((a, b) => (b.scheduled_at || "").localeCompare(a.scheduled_at || ""))
    const revenue = sumBy(done, revenueOf)
    const commissionOf = (a: Appointment) => revenueOf(a) * ((data.professionals.find((p) => p.id === a.meta.professional_id)?.commission_pct || 0) / 100)
    const commissions = sumBy(done, commissionOf)
    const byPay = (Object.keys(PAY) as PayMethod[]).map((k) => ({ k, value: sumBy(done.filter((a) => (a.meta.payment || "pix") === k), revenueOf) }))
    const days: Date[] = []
    for (let d = new Date(from); d < to; d = addDays(d, 1)) days.push(new Date(d))
    const byDay = days.map((d) => {
      const list = done.filter((a) => isoDay(new Date(a.scheduled_at!)) === isoDay(d))
      return { d, n: list.length, total: sumBy(list, revenueOf), commission: sumBy(list, commissionOf), pay: Object.fromEntries((Object.keys(PAY) as PayMethod[]).map((k) => [k, sumBy(list.filter((a) => (a.meta.payment || "pix") === k), revenueOf)])) as Record<PayMethod, number> }
    })
    const open = data.appointments.filter((a) => (a.status === "agendado" || a.status === "confirmado") && a.scheduled_at && new Date(a.scheduled_at) < new Date() && new Date(a.scheduled_at) >= addDays(startOfDay(new Date()), -14))
    return { done, revenue, commissions, net: revenue - commissions, ticket: done.length ? revenue / done.length : 0, byPay, byDay, open }
  }, [data.appointments, data.professionals, from, to])

  const exportCsv = () => downloadCsv(`caixa-${isoDay(from)}.csv`, [
    ["Data", "Atendimentos", "Pix", "Dinheiro", "Crédito", "Débito", "Total", "Comissões", "Líquido"],
    ...f.byDay.filter((d) => d.n).map((d) => [d.d.toLocaleDateString("pt-BR"), d.n, ...(["pix", "dinheiro", "credito", "debito"] as PayMethod[]).map((k) => d.pay[k].toFixed(2).replace(".", ",")), d.total.toFixed(2).replace(".", ","), d.commission.toFixed(2).replace(".", ","), (d.total - d.commission).toFixed(2).replace(".", ",")]),
  ])

  return (
    <Page>
      <PageHeader eyebrow="Financeiro" title="Caixa da barbearia" description="Entradas por forma de pagamento, comissões da equipe e o que sobra para a casa. Calculado dos atendimentos concluídos."
        actions={<>
          <Seg value={period} onChange={setPeriod} options={[{ value: "hoje", label: "Hoje" }, { value: "semana", label: "Semana" }, { value: "mes", label: "Mês" }, { value: "anterior", label: "Mês passado" }]} />
          <button className="sx-btn sx-btn-ghost" onClick={exportCsv}><Download className="size-4" /> Exportar</button>
        </>} />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat i={1} label="Entradas" value={brl0(f.revenue)} icon={Wallet} color="#4ade80" hint={`${f.done.length} atendimentos`} />
        <Stat i={2} label="Comissões" value={brl0(f.commissions)} icon={Percent} color="#cbd5e1" hint="a pagar para a equipe" />
        <Stat i={3} label="Fica na casa" value={brl0(f.net)} icon={Landmark} color="#e2e8f0" hint={f.revenue ? `${Math.round((f.net / f.revenue) * 100)}% das entradas` : "—"} />
        <Stat i={4} label="Ticket médio" value={brl0(f.ticket)} icon={Receipt} color="#fbbf24" hint="por atendimento" />
      </div>

      {f.open.length > 0 && (
        <Panel i={5} className="mb-5" title={`${f.open.length} atendimento${f.open.length > 1 ? "s" : ""} sem fechamento`} meta="Horários que já passaram e ainda estão como agendados. Feche para entrar no caixa.">
          <div className="grid gap-2 md:grid-cols-2">
            {f.open.slice(0, 8).map((a) => (
              <div key={a.id} className="sx-raised flex items-center gap-3 p-3">
                <AlertCircle className="size-4 shrink-0 text-[var(--sx-extra)]" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-[620]">{a.name} · {brl(a.value)}</p><p className="text-xs text-muted-foreground">{new Date(a.scheduled_at!).toLocaleDateString("pt-BR")} {timeOf(a.scheduled_at)} · {a.meta.service || "atendimento"}</p></div>
                <div className="flex gap-1">
                  {(["pix", "dinheiro", "credito"] as PayMethod[]).map((p) => <button key={p} className="sx-btn sx-btn-ghost h-7 px-2.5 text-[0.7rem]" onClick={() => setStatus(a, "concluido", data, p)}>{PAY[p]}</button>)}
                  <button className="sx-btn sx-btn-ghost h-7 px-2.5 text-[0.7rem]" onClick={() => setStatus(a, "faltou", data)}>Faltou</button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_1.6fr]">
        <Panel i={6} title="Por forma de pagamento" meta="Participação nas entradas">
          {data.loading ? <Skeleton className="h-52" /> : (
            <div className="flex flex-col items-center gap-6 sm:flex-row xl:flex-col 2xl:flex-row">
              <Donut size={170} parts={f.byPay.map((p) => ({ label: PAY[p.k], value: p.value, color: PAY_COLORS[p.k] }))}
                center={<div><p className="text-[0.7rem] text-muted-foreground">Total</p><p className="sx-figure text-lg font-[720]">{brl0(f.revenue)}</p></div>} />
              <ul className="w-full flex-1 space-y-2.5">
                {f.byPay.map((p) => (
                  <li key={p.k} className="flex items-center gap-3 text-sm">
                    <span className="size-2.5 rounded-full" style={{ background: PAY_COLORS[p.k] }} />
                    <span className="flex-1">{PAY[p.k]}</span>
                    <span className="sx-figure text-muted-foreground">{f.revenue ? Math.round((p.value / f.revenue) * 100) : 0}%</span>
                    <span className="sx-figure w-24 text-right font-[650]">{brl(p.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
        <Panel i={7} title="Entradas por dia" meta={`${from.toLocaleDateString("pt-BR")} a ${addDays(to, -1).toLocaleDateString("pt-BR")}`}>
          {data.loading ? <Skeleton className="h-52" /> : f.byDay.length > 1
            ? <AreaChart data={f.byDay.map((d) => d.total)} height={200} format={brl} labels={f.byDay.map((d) => d.d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }))} />
            : <div className="grid h-[200px] place-items-center text-center"><div><p className="sx-figure text-4xl font-[720]">{brl(f.revenue)}</p><p className="mt-1 text-sm text-muted-foreground">entradas de hoje</p></div></div>}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel i={8} title="Fechamento por dia" meta="Conferência do caixa" bodyClassName="p-0">
          <div className="sx-scroll max-h-[420px] overflow-auto">
            <table className="sx-table w-full min-w-[520px]">
              <thead><tr><th>Dia</th><th>Atend.</th><th className="!text-right">Entradas</th><th className="!text-right">Comissões</th><th className="!text-right">Líquido</th></tr></thead>
              <tbody>
                {[...f.byDay].reverse().filter((d) => d.n).map((d) => (
                  <tr key={d.d.toISOString()}>
                    <td className="capitalize">{d.d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}</td>
                    <td className="sx-figure">{d.n}</td>
                    <td className="sx-figure text-right">{brl(d.total)}</td>
                    <td className="sx-figure sx-text-out text-right">−{brl(d.commission)}</td>
                    <td className="sx-figure text-right font-[700]">{brl(d.total - d.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!f.byDay.some((d) => d.n) && <Empty icon={Wallet} title="Sem entradas no período" text="Conclua os atendimentos na agenda informando a forma de pagamento." />}
          </div>
        </Panel>
        <Panel i={9} title="Últimas entradas" meta="Atendimentos concluídos" bodyClassName="p-0">
          <ul className="sx-scroll max-h-[420px] divide-y divide-[var(--sx-line)] overflow-auto">
            {f.done.slice(0, 60).map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="grid size-8 place-items-center rounded-full bg-[rgba(74,222,128,.12)]"><Check className="size-4 text-[var(--sx-in)]" /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-[600]">{a.name}</p><p className="truncate text-xs text-muted-foreground">{new Date(a.scheduled_at!).toLocaleDateString("pt-BR")} {timeOf(a.scheduled_at)} · {a.meta.service || "atendimento"}{a.meta.professional ? ` · ${a.meta.professional}` : ""}</p></div>
                <Chip color={PAY_COLORS[a.meta.payment || "pix"]}>{PAY[a.meta.payment || "pix"]}</Chip>
                <span className={cx("sx-figure sx-text-in w-24 text-right font-[700]")}>+{brl(a.value)}</span>
              </li>
            ))}
            {f.done.length === 0 && <li><Empty icon={Receipt} title="Nada por aqui ainda" /></li>}
          </ul>
        </Panel>
      </div>
      <p className="sx-rise mt-6 text-center text-xs text-muted-foreground" style={idx(10)}>Atendimentos sem forma de pagamento informada entram como Pix.</p>
    </Page>
  )
}
