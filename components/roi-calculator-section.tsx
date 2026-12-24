"use client"

import { useState } from "react"
import { ArrowRight } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Card } from "@/components/ui/card"

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
const SEMANAS_POR_MES = 52 / 12

// Só multiplica o que a pessoa informa: não promete ganho nem usa média de mercado.
export function ROICalculatorSection() {
  const [faltas, setFaltas] = useState(4)
  const [preco, setPreco] = useState(50)
  const mes = faltas * preco * SEMANAS_POR_MES

  const campos = [
    { id: "faltas", rotulo: "Horários perdidos por semana", valor: String(faltas), v: faltas, set: setFaltas, min: 1, max: 40, step: 1 },
    { id: "preco", rotulo: "Preço médio do atendimento", valor: reais(preco), v: preco, set: setPreco, min: 20, max: 300, step: 5 },
  ]
  const cartao =
    "p-6 md:p-8 bg-[radial-gradient(35%_128px_at_50%_0%,theme(backgroundColor.white/15%),theme(backgroundColor.white/5%))] border-white/20 backdrop-blur-sm shadow-2xl h-full"

  return (
    <section id="calculadora" className="py-16 md:py-20 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 md:mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6 text-balance">
            Quanto custa a cadeira vazia?
          </h2>
          <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto text-balance">
            Some as faltas e os cancelamentos de uma semana comum e veja quanto deixa de entrar.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-10 items-stretch">
          <Card className={cartao}>
            <div className="space-y-10">
              {campos.map((c) => (
                <div key={c.id}>
                  <div className="mb-4 flex items-baseline justify-between gap-4">
                    <span className="text-sm text-gray-300">{c.rotulo}</span>
                    <span className="text-xl font-semibold text-white tabular-nums">{c.valor}</span>
                  </div>
                  <Slider aria-label={c.rotulo} value={[c.v]} onValueChange={([v]) => c.set(v)} min={c.min} max={c.max} step={c.step} />
                </div>
              ))}
            </div>
          </Card>

          <Card className={`${cartao} flex flex-col justify-center text-center`} aria-live="polite">
            <div className="text-sm text-gray-300">Deixa de entrar por mês</div>
            <div className="my-2 text-4xl md:text-5xl font-bold text-white tabular-nums">{reais(mes)}</div>
            <div className="text-sm text-gray-400">
              {reais(mes * 12)} em um ano, se todas as semanas forem iguais.
            </div>
            <p className="mt-6 border-t border-white/10 pt-6 text-sm leading-relaxed text-gray-300">
              No Cliste, o lembrete do horário sai pronto para o WhatsApp do cliente, e os relatórios mostram quantas faltas aconteceram em cada mês.
            </p>
          </Card>
        </div>

        <div className="text-center mt-12">
          <a
            href="/contato?assunto=acesso"
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-slate-900 rounded-full font-semibold text-base transition-colors hover:bg-slate-200"
          >
            Pedir acesso
            <ArrowRight className="w-5 h-5" />
          </a>
          <p className="text-sm text-gray-400 mt-4">A conta usa só os números que você informou acima.</p>
        </div>
      </div>
    </section>
  )
}
