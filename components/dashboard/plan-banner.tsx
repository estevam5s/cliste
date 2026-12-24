"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, AlertTriangle, ArrowUpRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { usePlan, isUnlimited, atLimit } from "@/lib/use-plan";

// Banner de plano + uso (gating): mostra o plano atual, o uso de leads/agendamentos
// vs os limites do plano e um CTA de upgrade quando perto/no limite.
export function PlanBanner() {
  const plan = usePlan();
  const [usage, setUsage] = useState<{ leads: number; agendamentos: number }>({ leads: 0, agendamentos: 0 });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const since = new Date(); since.setDate(1); since.setHours(0, 0, 0, 0);
      const [{ count: leads }, { count: ag }] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since.toISOString()),
        supabase.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since.toISOString()),
      ]);
      setUsage({ leads: leads || 0, agendamentos: ag || 0 });
    })();
  }, []);

  if (plan.loading) return null;

  const leadLimit = plan.limits.leads;
  const agLimit = plan.limits.agendamentos;
  const overLead = atLimit(usage.leads, leadLimit);
  const overAg = atLimit(usage.agendamentos, agLimit);
  const warn = overLead || overAg;
  const isFree = plan.slug === "inicial";

  const Bar = ({ label, used, limit }: { label: string; used: number; limit?: number }) => {
    const unlimited = isUnlimited(limit);
    const pct = unlimited ? 0 : Math.min(100, (used / (limit as number)) * 100);
    return (
      <div className="min-w-[140px] flex-1">
        <div className="flex justify-between text-[11px] text-muted-foreground"><span>{label}</span><span>{used}{unlimited ? "" : `/${limit}`}{unlimited ? " · ilimitado" : ""}</span></div>
        {!unlimited && (
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2030]">
            <div className="sx-barx h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? "var(--sx-bad)" : pct >= 80 ? "var(--sx-extra)" : "var(--sx-in)" }} />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="sx-panel sx-rise mb-5 p-4" style={warn ? { boxShadow: "inset 0 0 0 1px rgba(246,214,83,.35)" } : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="sx-metal grid size-9 place-items-center rounded-full">
            {warn ? <AlertTriangle className="h-4 w-4" /> : <Crown className="h-4 w-4" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">Plano {plan.name}{plan.status === "trialing" ? " · em teste" : ""}</p>
            <p className="text-xs text-muted-foreground">{warn ? "Você atingiu um limite do seu plano." : "Uso do mês atual da barbearia."}</p>
          </div>
        </div>
        <div className="flex flex-1 flex-wrap items-end gap-4">
          <Bar label="Clientes novos" used={usage.leads} limit={leadLimit} />
          <Bar label="Agendamentos" used={usage.agendamentos} limit={agLimit} />
        </div>
        {(isFree || warn) && (
          <Link href="/dashboard/billing" className="sx-btn sx-btn-accent">
            Fazer upgrade <ArrowUpRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
