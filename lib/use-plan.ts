"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type PlanInfo = {
  slug: string;
  name: string;
  status: string;
  limits: Record<string, number>;
  loading: boolean;
};

// Hook: plano atual do usuário + limites. Usado para o gating no dashboard.
export function usePlan(): PlanInfo {
  const [info, setInfo] = useState<PlanInfo>({ slug: "inicial", name: "Inicial", status: "active", limits: {}, loading: true });

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setInfo((i) => ({ ...i, loading: false })); return; }
      try {
        const res = await fetch("/api/subscription", { headers: { Authorization: `Bearer ${session.access_token}` } });
        const d = await res.json();
        const plan = d.plan || {};
        setInfo({
          slug: d.subscription?.plan_slug || "inicial",
          name: plan.name || "Inicial",
          status: d.subscription?.status || "active",
          limits: plan.limits || {},
          loading: false,
        });
      } catch { setInfo((i) => ({ ...i, loading: false })); }
    })();
  }, []);

  return info;
}

// -1 = ilimitado
export const isUnlimited = (limit?: number) => limit === undefined || limit === null || limit === -1;
export const atLimit = (used: number, limit?: number) => !isUnlimited(limit) && used >= (limit as number);
