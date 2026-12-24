import { createClient } from "@supabase/supabase-js";
import { PricingPlans } from "@/components/pricing-plans";
import { withBarberCopy } from "@/lib/plans-copy";

async function getPlans() {
  const admin = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { data } = await admin.from("plans").select("*").order("sort_order");
  return withBarberCopy((data || []) as any[]);
}

// Seção de planos exibida na própria home (id=pricing para a navbar).
export async function PricingSection() {
  const plans = await getPlans();
  return (
    <section id="pricing" className="relative px-4 py-16 md:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
            Planos e Preços
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white md:text-5xl text-balance">
            Planos que crescem com o seu negócio
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-400">
            Do autônomo à rede com várias unidades. Agenda, caixa, comissões e clientes, em reais. Cancele quando quiser.
          </p>
        </div>
        <PricingPlans plans={plans as any} />
        <p className="mt-10 text-center text-xs text-slate-500">
          Preços em BRL. O plano anual equivale a ~2 meses grátis. A API oficial do WhatsApp (Meta) pode cobrar por conversa fora da assinatura.
        </p>
      </div>
    </section>
  );
}
