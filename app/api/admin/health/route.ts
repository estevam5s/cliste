import { NextResponse } from "next/server";
import { admin, stripe, requireAdmin } from "@/lib/billing-server";
import { logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function timed(fn: () => Promise<any>) {
  const t0 = Date.now();
  try { await fn(); return { status: "ok" as const, latency: Date.now() - t0 }; }
  catch (e: any) { return { status: "down" as const, latency: Date.now() - t0, error: e.message }; }
}

// Monitoramento em tempo real: saúde de Supabase, Stripe, Auth, webhooks.
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/health", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }

  const [db, auth, stripeChk] = await Promise.all([
    timed(async () => { const r = await admin.from("plans").select("slug").limit(1); if (r.error) throw new Error(r.error.message); }),
    timed(async () => { const r = await admin.auth.admin.listUsers({ page: 1, perPage: 1 }); if ((r as any).error) throw new Error((r as any).error.message); }),
    timed(async () => { await stripe.balance.retrieve(); }),
  ]);

  // Frescor dos webhooks: último evento de pagamento processado
  let webhook: any = { status: "idle", latency: 0 };
  try {
    const { data } = await admin.from("payment_events").select("created_at").order("created_at", { ascending: false }).limit(1);
    if (data && data[0]) {
      const ageMin = Math.round((Date.now() - new Date(data[0].created_at).getTime()) / 60000);
      webhook = { status: "ok", last_event_min: ageMin };
    } else {
      webhook = { status: "idle", note: "nenhum evento ainda" };
    }
  } catch (e: any) { webhook = { status: "down", error: e.message }; }

  const services = [
    { key: "database", label: "Banco de dados (Supabase)", ...db },
    { key: "auth", label: "Autenticação (Supabase Auth)", ...auth },
    { key: "stripe", label: "Pagamentos (Stripe)", ...stripeChk },
    { key: "webhook", label: "Webhooks (Stripe→App)", ...webhook },
  ];
  const allOk = services.every((s) => s.status === "ok" || s.status === "idle");
  return NextResponse.json({ overall: allOk ? "operacional" : "degradado", checked_at: new Date().toISOString(), services });
}
