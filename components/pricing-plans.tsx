"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { pedirAceite } from "@/lib/aceite";

type Plan = {
  slug: string; name: string; description: string; billing_type: string;
  monthly_price: number; yearly_price: number; lifetime_price: number;
  highlight: boolean; cta: string; features: string[];
};

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v || 0);

export function PricingPlans({ plans, theme = "dark", currentSlug }: { plans: Plan[]; theme?: "dark" | "light"; currentSlug?: string }) {
  const router = useRouter();
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState<string | null>(null);
  const light = theme === "light";

  const t = light ? {
    card: "border-gray-200 bg-white", cardHi: "border-indigo-500 bg-indigo-50/60 shadow-lg shadow-indigo-500/10",
    title: "text-gray-900", desc: "text-gray-500", price: "text-gray-900", per: "text-gray-500",
    btn: "bg-gray-100 text-gray-900 hover:bg-gray-200", btnHi: "bg-indigo-600 text-white hover:bg-indigo-700",
    feat: "text-gray-600", toggleOff: "text-gray-500 hover:text-gray-900", toggleOn: "bg-indigo-600 text-white",
    badge: "bg-indigo-100 text-indigo-700",
  } : {
    card: "border-white/10 bg-white/5", cardHi: "border-green-500/60 bg-green-500/5 shadow-lg shadow-green-500/10",
    title: "text-white", desc: "text-slate-400", price: "text-white", per: "text-slate-400",
    btn: "bg-white/10 text-white hover:bg-white/20", btnHi: "bg-green-500 text-black hover:bg-green-400",
    feat: "text-slate-300", toggleOff: "text-slate-400 hover:text-white", toggleOn: "bg-green-500 text-black",
    badge: "bg-green-500/20 text-green-400",
  };

  const choose = async (plan: Plan) => {
    if (plan.slug === currentSlug) return;
    if (plan.billing_type === "free") { router.push("/contato?assunto=acesso"); return; }
    if (plan.slug === "enterprise") { router.push("/contato?assunto=enterprise"); return; }
    setLoading(plan.slug);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push(`/auth?next=/planos`); return; }
      if (!(await pedirAceite(plan.billing_type === "lifetime" ? "unico" : cycle === "yearly" ? "anual" : "mensal"))) return;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ plan_slug: plan.slug, cycle, aceite: true }),
      });
      const d = await res.json();
      if (d.url) window.location.href = d.url;
      else alert(d.error || "Não foi possível iniciar o checkout.");
    } finally { setLoading(null); }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-center gap-3">
        <button onClick={() => setCycle("monthly")} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${cycle === "monthly" ? t.toggleOn : t.toggleOff}`}>Mensal</button>
        <button onClick={() => setCycle("yearly")} className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition ${cycle === "yearly" ? t.toggleOn : t.toggleOff}`}>
          Anual <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.badge}`}>−20%</span>
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const price = p.billing_type === "free" ? 0 : cycle === "yearly" ? Math.round((p.yearly_price || 0) / 12) : p.monthly_price;
          const isCurrent = p.slug === currentSlug;
          return (
            <div key={p.slug} className={`relative flex flex-col rounded-2xl border p-6 backdrop-blur-xl transition ${p.highlight ? t.cardHi : t.card}`}>
              {p.highlight && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-green-500 px-3 py-0.5 text-[11px] font-bold text-black">MAIS POPULAR</span>}
              <h3 className={`text-lg font-bold ${t.title}`}>{p.name}</h3>
              <p className={`mt-1 min-h-[40px] text-sm ${t.desc}`}>{p.description}</p>
              <div className="mt-4 flex items-end gap-1">
                <span className={`text-3xl font-bold ${t.price}`}>{p.billing_type === "free" ? "Grátis" : brl(price)}</span>
                {p.billing_type !== "free" && <span className={`mb-1 text-sm ${t.per}`}>/mês</span>}
              </div>
              {cycle === "yearly" && p.billing_type !== "free" && <p className="mt-0.5 text-[11px] text-green-500">{brl(p.yearly_price)} cobrados no ano</p>}
              <button onClick={() => choose(p)} disabled={loading === p.slug || isCurrent}
                className={`mt-5 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition disabled:opacity-60 ${isCurrent ? (light ? "bg-gray-100 text-gray-400" : "bg-white/5 text-slate-500") : p.highlight ? t.btnHi : t.btn}`}>
                {loading === p.slug ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {isCurrent ? "Plano atual" : p.cta || "Escolher"}
              </button>
              <ul className="mt-5 flex flex-1 flex-col gap-2">
                {(p.features || []).map((f, i) => (
                  <li key={i} className={`flex items-start gap-2 text-[13px] ${t.feat}`}>
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-500" /> <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
