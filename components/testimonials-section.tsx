"use client"

import { useEffect, useRef } from "react"
import { TestimonialsColumn } from "@/components/ui/testimonials-column"

export function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const elements = entry.target.querySelectorAll(".fade-in-element")
            elements.forEach((element, index) => {
              setTimeout(() => {
                element.classList.add("animate-fade-in-up")
              }, index * 300)
            })
          }
        })
      },
      { threshold: 0.1 },
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  const testimonials = [
    {
      text: "Passamos de perder 70% das consultas fora do horário para capturar todos os leads. Os agendamentos aumentaram 50% no primeiro mês.",
      name: "Mike Rodriguez",
      role: "Proprietário de Negócio",
    },
    {
      text: "Gastamos muito menos tempo pensando em resposta de leads por causa do engajamento instantâneo que a Cliste nos oferece.",
      name: "Sarah Chen",
      role: "Gerente de Vendas",
    },
    {
      text: "Com a Cliste, nossas taxas de conversão aumentaram 85% e nossa receita de fim de semana cresceu 40%.",
      name: "Michael Torres",
      role: "Gerente Geral",
    },
    {
      text: "A IA lida com perguntas de clientes 24/7, então nunca perdemos uma venda potencial. Nossa equipe pode focar em fechar negócios ao invés de responder perguntas básicas.",
      name: "Jennifer Walsh",
      role: "Diretora de Operações",
    },
    {
      text: "Os scores de satisfação do cliente melhoraram drasticamente desde a implementação da Cliste. Clientes adoram as respostas instantâneas e recomendações personalizadas.",
      name: "David Kim",
      role: "Gerente de Experiência do Cliente",
    },
    {
      text: "Nossa loja teve um aumento de 60% em leads qualificados. O chatbot lida perfeitamente com consultas de produtos enquanto focamos em clientes presenciais.",
      name: "Lisa Thompson",
      role: "Gerente de Loja",
    },
    {
      text: "Consultas de imóveis são tratadas instantaneamente agora. Fechamos 3x mais negócios desde a implementação do assistente de IA da Cliste.",
      name: "James Wilson",
      role: "Corretor de Imóveis",
    },
    {
      text: "Reservas de hotel aumentaram 45% com disponibilidade 24/7. Hóspedes recebem respostas imediatas sobre comodidades e disponibilidade.",
      name: "Maria Garcia",
      role: "Gerente de Hospitalidade",
    },
  ]

  return (
    <section id="testimonials" ref={sectionRef} className="relative pt-16 pb-16 px-4 sm:px-6 lg:px-8">
      {/* Grid Background */}
      <div className="absolute inset-0 opacity-10">
        <div
          className="h-full w-full"
          style={{
            backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
            backgroundSize: "80px 80px",
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Header Section - Keep as user loves it */}
        <div className="text-center mb-16 md:mb-32">
          <div className="fade-in-element opacity-0 translate-y-8 transition-all duration-1000 ease-out inline-flex items-center gap-2 text-white/60 text-sm font-medium tracking-wider uppercase mb-6">
            <div className="w-8 h-px bg-white/30"></div>
            Histórias de Sucesso
            <div className="w-8 h-px bg-white/30"></div>
          </div>
          <h2 className="fade-in-element opacity-0 translate-y-8 transition-all duration-1000 ease-out text-5xl md:text-6xl lg:text-7xl font-light text-white mb-8 tracking-tight text-balance">
            As empresas que <span className="font-medium italic">capacitamos</span>
          </h2>
          <p className="fade-in-element opacity-0 translate-y-8 transition-all duration-1000 ease-out text-xl text-white/70 max-w-2xl mx-auto leading-relaxed">
            Descubra como empresas líderes estão transformando seu engajamento com clientes usando soluções de chat com IA
          </p>
        </div>

        {/* Testimonials Carousel */}
        <div className="fade-in-element opacity-0 translate-y-8 transition-all duration-1000 ease-out relative flex justify-center items-center min-h-[600px] md:min-h-[800px] overflow-hidden">
          <div
            className="flex gap-8 max-w-6xl"
            style={{
              maskImage: "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
            }}
          >
            <TestimonialsColumn testimonials={testimonials.slice(0, 3)} duration={15} className="flex-1" />
            <TestimonialsColumn
              testimonials={testimonials.slice(2, 5)}
              duration={12}
              className="flex-1 hidden md:block"
            />
            <TestimonialsColumn
              testimonials={testimonials.slice(1, 4)}
              duration={18}
              className="flex-1 hidden lg:block"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
