import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { PricingPlans } from "@/components/pricing-plans";
import { withBarberCopy } from "@/lib/plans-copy";

export const dynamic = "force-dynamic";
export const metadata = { title: "Planos e preços", description: "Planos do Cliste para barbearias, do autônomo à rede com várias unidades. Cancele quando quiser.", alternates: { canonical: "/planos" } };

async function getPlans() {
  const admin = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { data } = await admin.from("plans").select("*").order("sort_order");
  return withBarberCopy((data || []) as any[]);
}

export default async function PlanosPage() {
  const plans = await getPlans();
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-10 text-center">
          <Link href="/" className="text-sm text-slate-400 hover:text-white">← Voltar</Link>
          <h1 className="mt-4 text-4xl font-bold md:text-5xl">Planos que crescem com o seu negócio</h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-400">
            Do autônomo à rede com várias unidades. Agenda, caixa, comissões e clientes, em reais. Cancele quando quiser.
          </p>
        </div>
        <PricingPlans plans={plans as any} />
        <p className="mt-10 text-center text-xs text-slate-500">
          Preços em BRL. O plano anual equivale a ~2 meses grátis. A API oficial do WhatsApp (Meta) pode cobrar por conversa fora da assinatura.
        </p>
      </div>
    </div>
  );
}
