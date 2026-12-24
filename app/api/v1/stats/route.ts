import { NextResponse } from "next/server";
import { admin } from "@/lib/billing-server";
import { validateApiKey } from "@/lib/apikeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// API administrativa pública (autenticada por API Key) para integração com outros sistemas.
// Uso: GET /api/v1/stats  com header  x-api-key: clk_live_...
export async function GET(req: Request) {
  const key = await validateApiKey(req, "read");
  if (!key) return NextResponse.json({ error: "API key inválida ou sem permissão" }, { status: 401 });

  const [{ data: subs }, { data: plans }, { count: users }, { count: visitors }] = await Promise.all([
    admin.from("subscriptions").select("plan_slug,status"),
    admin.from("plans").select("slug,monthly_price"),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("visitors").select("id", { count: "exact", head: true }),
  ]);

  const priceBy: Record<string, number> = {};
  (plans || []).forEach((p: any) => (priceBy[p.slug] = Number(p.monthly_price) || 0));
  let mrr = 0, paying = 0, trialing = 0, canceled = 0;
  (subs || []).forEach((s: any) => {
    if (["active", "trialing"].includes(s.status) && priceBy[s.plan_slug]) { mrr += priceBy[s.plan_slug]; paying++; }
    if (s.status === "trialing") trialing++;
    if (s.status === "canceled") canceled++;
  });

  return NextResponse.json({
    product: "cliste",
    generated_at: new Date().toISOString(),
    metrics: {
      users: users || 0, paying, trialing, canceled,
      mrr, arr: mrr * 12,
      arpu: paying ? Math.round((mrr / paying) * 100) / 100 : 0,
      visitors_total: visitors || 0,
    },
  });
}
