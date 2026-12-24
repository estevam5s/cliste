"use client"

import { useEffect, useRef, useState } from "react"

// As miniaturas usam nomes e valores de exemplo; o aviso aparece no fim da seção.
const caixa = "bg-slate-50 rounded-lg p-4 h-36 overflow-hidden"

const AgendaDemo = () => (
  <div className={caixa}>
    <div className="grid h-full grid-cols-3 gap-2 text-[11px]">
      {[
        { nome: "Diego", horas: ["10h Corte", "", "11h Barba"] },
        { nome: "Lucas", horas: ["", "10h30 Combo", "11h30 Corte"] },
        { nome: "Rafa", horas: ["10h Barba", "10h30 Corte", ""] },
      ].map((b) => (
        <div key={b.nome} className="flex min-w-0 flex-col gap-1.5">
          <span className="font-semibold text-slate-700">{b.nome}</span>
          {b.horas.map((h, i) => (
            <span
              key={i}
              className={`truncate rounded px-2 py-1 ${h ? "bg-slate-900 text-white" : "border border-dashed border-slate-300 text-slate-500"}`}
            >
              {h || "livre"}
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
)

const ComissaoDemo = () => (
  <div className={`${caixa} flex flex-col justify-center gap-3 text-xs`}>
    {[
      { nome: "Diego", pct: "50%", valor: "R$ 420", w: "84%" },
      { nome: "Lucas", pct: "45%", valor: "R$ 315", w: "63%" },
      { nome: "Rafa", pct: "40%", valor: "R$ 240", w: "48%" },
    ].map((b) => (
      <div key={b.nome}>
        <div className="mb-1 flex justify-between text-slate-700">
          <span>{b.nome}, {b.pct}</span>
          <span className="font-semibold">{b.valor}</span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-slate-800" style={{ width: b.w }} />
        </div>
      </div>
    ))}
  </div>
)

const CaixaDemo = () => (
  <div className={`${caixa} flex flex-col justify-center gap-2 text-xs`}>
    {[
      ["Pix", "R$ 380"],
      ["Crédito", "R$ 220"],
      ["Débito", "R$ 145"],
      ["Dinheiro", "R$ 90"],
    ].map(([forma, valor]) => (
      <div key={forma} className="flex justify-between border-b border-slate-200 pb-1.5 text-slate-700 last:border-0">
        <span>{forma}</span>
        <span className="font-semibold tabular-nums">{valor}</span>
      </div>
    ))}
  </div>
)

const ClientesDemo = () => (
  <div className={`${caixa} flex flex-col justify-center gap-2 text-xs`}>
    {[
      ["Marcos", "volta a cada 21 dias", "VIP"],
      ["André", "3 cortes no histórico", "Recorrente"],
      ["Paulo", "último corte há 70 dias", "Sumido"],
    ].map(([nome, texto, selo]) => (
      <div key={nome} className="flex items-center justify-between gap-3 rounded bg-white px-3 py-1.5">
        <span className="min-w-0 truncate text-slate-600">
          <b className="font-semibold text-slate-800">{nome}</b> {texto}
        </span>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{selo}</span>
      </div>
    ))}
  </div>
)

const PicoDemo = () => {
  const linhas = [
    [1, 1, 2, 1],
    [1, 2, 2, 1],
    [2, 2, 3, 2],
    [2, 3, 4, 3],
    [3, 4, 4, 4],
  ]
  const tom = ["", "bg-slate-200", "bg-slate-300", "bg-slate-500", "bg-slate-800"]
  return (
    <div className={`${caixa} flex gap-3 text-[11px] text-slate-600`}>
      <div className="flex flex-col justify-between py-0.5">
        {["Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid flex-1 grid-rows-5 gap-1">
        {linhas.map((l, i) => (
          <div key={i} className="grid grid-cols-4 gap-1">
            {l.map((n, j) => <span key={j} className={`rounded-sm ${tom[n]}`} />)}
          </div>
        ))}
      </div>
    </div>
  )
}

const ExportarDemo = () => (
  <div className={`${caixa} flex flex-col justify-center gap-2 text-xs text-slate-700`}>
    {[
      ["Agenda dos próximos 60 dias", ".ics"],
      ["Fechamento de caixa", ".csv"],
      ["Comissões do mês", ".csv"],
    ].map(([nome, tipo]) => (
      <div key={nome} className="flex justify-between rounded bg-white px-3 py-1.5">
        <span>{nome}</span>
        <span className="font-mono text-slate-500">{tipo}</span>
      </div>
    ))}
  </div>
)

const features = [
  {
    title: "Agenda por barbeiro",
    description:
      "Uma coluna para cada cadeira. Escolha o serviço e o preço e a duração entram sozinhos. O sistema avisa quando o barbeiro já está ocupado.",
    demo: AgendaDemo,
    size: "large",
  },
  {
    title: "Comissão calculada",
    description: "Cada barbeiro tem o seu percentual. Ao concluir o atendimento, a comissão já entra na conta dele.",
    demo: ComissaoDemo,
    size: "medium",
  },
  {
    title: "Caixa do dia",
    description: "Entradas separadas por Pix, dinheiro, crédito e débito, com o fechamento de cada dia.",
    demo: CaixaDemo,
    size: "medium",
  },
  {
    title: "Ficha do cliente",
    description:
      "Histórico de cortes, total gasto e de quantos em quantos dias ele volta. Quem sumiu aparece numa lista, com a mensagem de volta pronta.",
    demo: ClientesDemo,
    size: "large",
  },
  {
    title: "Horários de pico",
    description: "Um mapa por dia e hora mostra quando a casa enche, junto com faltas e taxa de retorno.",
    demo: PicoDemo,
    size: "medium",
  },
  {
    title: "Leve para onde quiser",
    description: "Baixe a agenda para o Google, a Apple ou o Outlook e os números em planilha para o contador.",
    demo: ExportarDemo,
    size: "medium",
  },
]

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsVisible(true), {
      threshold: 0.1,
      rootMargin: "0px 0px -100px 0px",
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="features" ref={sectionRef} className="relative z-10">
      <div className="bg-white rounded-t-[3rem] pt-16 sm:pt-24 pb-16 sm:pb-24 px-4 relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative">
          <div
            className={`text-center mb-12 sm:mb-20 transition-all duration-1000 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
          >
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 text-balance mb-4 sm:mb-6">
              Do primeiro horário ao fechamento do caixa
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-slate-600 max-w-3xl mx-auto font-light leading-relaxed">
              Todo número do painel sai da agenda da sua própria barbearia. Marcou, atendeu e recebeu: o resto o sistema calcula.
            </p>
          </div>

          <div
            className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 transition-all duration-1000 delay-300 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12"
            }`}
          >
            {features.map((feature) => (
              <div key={feature.title} className={feature.size === "large" ? "md:col-span-2" : ""}>
                <div className="bg-white rounded-2xl p-6 sm:p-8 h-full shadow-lg border border-slate-200">
                  <div className="mb-6">
                    <feature.demo />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">{feature.title}</h3>
                  <p className="text-slate-600 text-sm sm:text-base leading-relaxed">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-slate-500">Nomes e valores das miniaturas são de exemplo.</p>
        </div>
      </div>
    </section>
  )
}
