"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ExternalLink, Crown, CalendarClock, ShieldCheck, Loader2, Receipt } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { brl } from "@/lib/barber";
import { Pricing } from "@/components/ui/pricing";
import { Page, PageHeader, Panel, Skeleton, Chip } from "@/components/dash/ui";
import { MeusDados } from "@/components/meus-dados";

export default function BillingPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }
      const res = await fetch("/api/subscription", { headers: { Authorization: `Bearer ${session.access_token}` } });
      setData(await res.json().catch(() => ({})));
      setLoading(false);
    })();
  }, []);

  const openPortal = async () => {
    setOpening(true);
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/portal", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token}` } });
    const d = await res.json().catch(() => ({}));
    if (d.url) window.location.href = d.url;
    else { toast.error(d.error || "Sem assinatura ativa para gerenciar."); setOpening(false); }
  };

  const sub = data?.subscription, plan = data?.plan, plans = data?.plans || [];
  const isAdmin = !!sub?.is_admin;
  const status = sub?.status || "active";
  const label = status === "trialing" ? "Em teste" : status === "active" ? "Ativo" : status === "past_due" ? "Pagamento pendente" : status === "canceled" ? "Cancelado" : status;
  const color = status === "active" || status === "trialing" ? "#4ade80" : "#fbbf24";
  const monthly = Number(plan?.monthly_price) || 0;
  const renew = status === "trialing" ? sub?.trial_end : sub?.current_period_end;

  return (
    <Page>
      <PageHeader eyebrow="Conta" title="Meu plano" description="Assinatura, próxima cobrança e troca de plano. Upgrade vale na hora; downgrade, na próxima renovação." />
      {loading ? <Skeleton className="h-44 rounded-[22px]" /> : (
        <section className="sx-panel sx-rise overflow-hidden">
          <div className="sx-metal sx-drop m-2 flex flex-wrap items-center justify-between gap-4 rounded-[18px] p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-full bg-black/10"><Crown className="size-6" /></span>
              <div>
                <p className="text-[0.8rem] font-semibold opacity-60">Plano atual</p>
                <p className="text-2xl font-[720] tracking-tight">{plan?.name || "Inicial"}</p>
                <p className="text-sm opacity-70">{isAdmin ? "Incluído na conta de administrador, sem cobrança" : monthly > 0 ? `${brl(monthly)} por mês` : "Gratuito"}</p>
              </div>
            </div>
            {isAdmin ? <Chip color="#0b0f17">Administrador da plataforma</Chip> : sub?.stripe_customer_id && (
              <button onClick={openPortal} disabled={opening} className="sx-btn bg-[#0b0f17] text-[#f1f5f9] hover:bg-black">
                {opening ? <Loader2 className="size-4 animate-spin" /> : <ExternalLink className="size-4" />} Gerenciar pagamento e faturas
              </button>
            )}
          </div>
          <div className="grid divide-y divide-[var(--sx-line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" /> Status</p><div className="mt-2"><Chip color={color} dot>{label}</Chip></div></div>
            <div className="p-5"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarClock className="size-3.5" /> {status === "trialing" ? "Teste termina em" : "Renova em"}</p><p className="mt-1.5 font-[650]">{isAdmin ? "Sem vencimento" : renew ? new Date(renew).toLocaleDateString("pt-BR") : "—"}</p></div>
            <div className="p-5"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Receipt className="size-3.5" /> Ciclo</p><p className="mt-1.5 font-[650]">{isAdmin ? "Cortesia (admin)" : sub?.billing_cycle === "yearly" ? "Anual" : sub?.billing_cycle === "lifetime" ? "Vitalício" : monthly > 0 ? "Mensal" : "—"}</p></div>
          </div>
        </section>
      )}

      <Panel i={2} className="mt-6" title={isAdmin ? "Planos da plataforma" : "Trocar de plano"} meta={isAdmin ? "Visão dos planos que as barbearias assinam. A conta de administrador já tem tudo do Enterprise." : "7 dias de teste nos planos pagos. Reembolso integral em até 7 dias após a cobrança."}>
        {plans.length ? <Pricing plans={plans} currentSlug={sub?.plan_slug || "inicial"} compact /> : !loading && <p className="text-sm text-muted-foreground">Não foi possível carregar os planos agora.</p>}
      </Panel>
      <MeusDados token={async () => (await supabase.auth.getSession()).data.session?.access_token} />
    </Page>
  );
}
