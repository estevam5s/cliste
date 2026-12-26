"use client";

// Componente de preços do plano-preco.md (switch mensal/anual com confete, NumberFlow,
// cartões com entrada em mola via framer-motion), adaptado para BRL, 4 planos vindos do
// Supabase e checkout Stripe real.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Star, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import NumberFlow from "@number-flow/react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { withBarberCopy, type DbPlan } from "@/lib/plans-copy";
import { pedirAceite } from "@/lib/aceite";

interface PricingProps {
  plans: DbPlan[];
  title?: string;
  description?: string;
  currentSlug?: string;
  compact?: boolean;
}

const BRAND = "#cbd5e1";

export function Pricing({
  plans: raw,
  title = "Preço justo, sem surpresa",
  description = "Escolha o plano do tamanho da sua barbearia.\nTodos os planos pagos têm 7 dias de teste e podem ser cancelados quando quiser.",
  currentSlug,
  compact = false,
}: PricingProps) {
  const router = useRouter();
  const plans = withBarberCopy(raw);
  const [isMonthly, setIsMonthly] = useState(true);
  const [logged, setLogged] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const switchRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { supabase.auth.getSession().then(({ data }) => setLogged(!!data.session)); }, []);

  const handleToggle = (checked: boolean) => {
    setIsMonthly(!checked);
    if (checked && switchRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const rect = switchRef.current.getBoundingClientRect();
      confetti({
        particleCount: 50, spread: 60,
        origin: { x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight },
        colors: [BRAND, "#f1f5f9", "#4ade80", "#fbbf24"],
        ticks: 200, gravity: 1.2, decay: 0.94, startVelocity: 30, shapes: ["circle"],
      });
    }
  };

  const ctaLabel = (p: DbPlan) => {
    if (p.slug === currentSlug) return "Plano atual";
    if (p.slug === "enterprise") return "Falar com vendas";
    if (p.billing_type === "free") return logged ? "Usar o plano grátis" : "Solicitar acesso";
    return logged ? `Assinar ${p.name}` : `Testar ${p.name} por 7 dias`;
  };

  const choose = async (p: DbPlan) => {
    setError(null);
    if (p.slug === currentSlug) return;
    if (p.slug === "enterprise") return router.push("/contato?assunto=enterprise");
    if (!logged) return router.push(p.billing_type === "free" ? "/contato?assunto=acesso" : `/auth?next=/planos`);
    if (p.billing_type === "free") return router.push("/dashboard");
    setLoading(p.slug);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!(await pedirAceite(p.billing_type === "lifetime" ? "unico" : isMonthly ? "mensal" : "anual"))) return;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ plan_slug: p.slug, cycle: isMonthly ? "monthly" : "yearly", aceite: true }),
      });
      const d = await res.json();
      if (d.url) window.location.href = d.url;
      else setError(d.error || "Não foi possível iniciar o checkout.");
    } catch { setError("Falha de conexão. Tente de novo."); }
    finally { setLoading(null); }
  };

  const n = plans.length;
  return (
    <div className={cn("w-full", compact ? "py-2" : "py-20")}>
      {!compact && (
        <div className="mb-12 space-y-4 text-center">
          <h2 className="text-4xl font-bold tracking-tight text-[#f1f5f9] sm:text-5xl">{title}</h2>
          <p className="whitespace-pre-line text-lg text-[#94a3b8]">{description}</p>
        </div>
      )}

      <div className="mb-10 flex items-center justify-center gap-3">
        <span className={cn("text-sm font-semibold transition", isMonthly ? "text-[#f1f5f9]" : "text-[#64748b]")}>Mensal</span>
        <Label className="relative inline-flex cursor-pointer items-center">
          <Switch ref={switchRef as any} checked={!isMonthly} onCheckedChange={handleToggle} aria-label="Cobrança anual"
            className="relative data-[state=checked]:bg-[#cbd5e1] data-[state=unchecked]:bg-[#334155]" />
        </Label>
        <span className={cn("text-sm font-semibold transition", !isMonthly ? "text-[#f1f5f9]" : "text-[#64748b]")}>
          Anual <span className="ml-1 rounded-full bg-[#cbd5e1]/15 px-2 py-0.5 text-xs text-[#cbd5e1]">economize 20%</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4" style={{ perspective: 1200 }}>
        {plans.map((plan, index) => {
          const edge = index === 0 || index === n - 1;
          const monthly = Number(plan.monthly_price) || 0;
          const yearlyPerMonth = Math.round((Number(plan.yearly_price) || 0) / 12);
          const value = plan.billing_type === "free" ? 0 : isMonthly ? monthly : yearlyPerMonth;
          const current = plan.slug === currentSlug;
          return (
            <motion.div
              key={plan.slug}
              initial={{ y: 50, opacity: 0 }}
              whileInView={isDesktop
                ? { y: plan.highlight ? -20 : 0, opacity: 1, x: index === 0 ? 20 : index === n - 1 ? -20 : 0, scale: edge ? 0.96 : 1, rotateY: index === 0 ? 6 : index === n - 1 ? -6 : 0 }
                : { y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.6, type: "spring", stiffness: 100, damping: 30, delay: 0.15 + index * 0.08, opacity: { duration: 0.5 } }}
              className={cn(
                "relative flex flex-col rounded-2xl p-6 text-center",
                plan.highlight ? "z-10 border-2 border-[#cbd5e1] bg-[#0e1320] shadow-[0_30px_80px_-30px_rgba(255,255,255,.55)]" : "border border-white/10 bg-[#0a0c11]",
                !plan.highlight && "lg:mt-5",
                index === 0 && "origin-right",
                index === n - 1 && "origin-left",
              )}
            >
              {plan.highlight && (
                <div className="absolute right-0 top-0 flex items-center rounded-bl-xl rounded-tr-xl bg-[#cbd5e1] px-2 py-0.5">
                  <Star className="h-4 w-4 fill-current text-[#0b0f17]" />
                  <span className="ml-1 font-sans text-sm font-semibold text-[#0b0f17]">Mais escolhido</span>
                </div>
              )}
              <div className="flex flex-1 flex-col">
                <p className="text-base font-semibold uppercase tracking-wider text-[#94a3b8]">{plan.name}</p>
                <div className="mt-6 flex items-center justify-center gap-x-2">
                  <span className="text-5xl font-bold tracking-tight text-[#f1f5f9]">
                    {plan.billing_type === "free" ? "Grátis" : (
                      <NumberFlow
                        value={value}
                        format={{ style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0 }}
                        locales="pt-BR"
                        transformTiming={{ duration: 500, easing: "ease-out" }}
                        willChange
                        className="tabular-nums"
                      />
                    )}
                  </span>
                  {plan.billing_type !== "free" && <span className="text-sm font-semibold leading-6 tracking-wide text-[#94a3b8]">/ mês</span>}
                </div>
                <p className="mt-1 text-xs leading-5 text-[#64748b]">
                  {plan.billing_type === "free" ? "para sempre, sem cartão" : isMonthly ? "cobrado mensalmente" : `cobrado anualmente · R$ ${Number(plan.yearly_price).toLocaleString("pt-BR")}`}
                </p>

                <ul className="mt-5 flex flex-col gap-2">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className={cn("flex items-start gap-2 text-sm", idx === 0 && feature.endsWith(":") ? "font-semibold text-[#f1f5f9]" : "text-[#cbd5e1]")}>
                      {!(idx === 0 && feature.endsWith(":")) && <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#cbd5e1]" />}
                      <span className="text-left">{feature}</span>
                    </li>
                  ))}
                </ul>

                <hr className="my-5 w-full border-white/10" />

                <button
                  type="button"
                  onClick={() => choose(plan)}
                  disabled={current || loading === plan.slug}
                  className={cn(
                    "group relative mt-auto inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-base font-semibold tracking-tight",
                    "transform-gpu transition-all duration-300 ease-out hover:ring-2 hover:ring-[#cbd5e1] hover:ring-offset-1 hover:ring-offset-[#0a0c11]",
                    plan.highlight ? "bg-[#cbd5e1] text-[#0b0f17] hover:bg-[#e2e8f0]" : "border border-white/15 bg-white/5 text-[#f1f5f9] hover:bg-[#cbd5e1] hover:text-[#0b0f17]",
                    current && "cursor-default opacity-60 hover:ring-0",
                  )}
                >
                  {loading === plan.slug && <Loader2 className="h-4 w-4 animate-spin" />}
                  {ctaLabel(plan)}
                </button>
                <p className="mt-5 text-xs leading-5 text-[#64748b]">{plan.description}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
      {error && <p className="mt-6 text-center text-sm text-[#fca5a5]" role="alert">{error}</p>}
    </div>
  );
}
