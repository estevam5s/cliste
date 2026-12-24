import { NextResponse } from "next/server";
import { admin, getUserFromReq } from "@/lib/billing-server";
import { logAudit, logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADMINS = (process.env.ADMIN_EMAILS || "contato@estevamsouza.com.br,admin@estevamsouza.com.br")
  .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

async function requireAdmin(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) return { error: "unauthorized", status: 401 as const, user: null };
  if (!ADMINS.includes((user.email || "").toLowerCase())) return { error: "forbidden", status: 403 as const, user: null };
  return { error: null, status: 200 as const, user };
}

// Ações de gestão do admin: trocar plano, excluir usuário, emitir alerta (log).
export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (gate.error) { await logUnauthorized(req, "/api/admin", gate.status); return NextResponse.json({ error: gate.error }, { status: gate.status }); }

  const body = await req.json().catch(() => ({}));
  const { action, userId, plan_slug } = body;
  try {
    if (action === "set_plan" && userId && plan_slug) {
      await admin.from("subscriptions").update({ plan_slug }).eq("user_id", userId);
      // garante a linha (caso não exista assinatura ainda)
      const { data: ex } = await admin.from("subscriptions").select("user_id").eq("user_id", userId).maybeSingle();
      if (!ex) await admin.from("subscriptions").insert({ user_id: userId, plan_slug, status: "active", billing_cycle: "free" });
      await logAudit({ actor_email: gate.user!.email, action: "trocar_plano", target: userId, meta: { plan_slug }, req });
      return NextResponse.json({ ok: true });
    }
    if (action === "delete_user" && userId) {
      await admin.auth.admin.deleteUser(userId).catch(() => {});
      await admin.from("profiles").delete().eq("id", userId);
      await logAudit({ actor_email: gate.user!.email, action: "excluir_usuario", target: userId, level: "warn", req });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  } catch (e: any) {
    await logAudit({ actor_email: gate.user!.email, action: "erro_admin", target: action, level: "error", meta: { msg: e.message }, req });
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) { await logUnauthorized(req, "/api/admin", 401); return NextResponse.json({ error: "unauthorized" }, { status: 401 }); }
  if (!ADMINS.includes((user.email || "").toLowerCase())) { await logUnauthorized(req, "/api/admin", 403); return NextResponse.json({ error: "forbidden" }, { status: 403 }); }

  const [{ data: profiles }, { data: subs }, { data: plans }] = await Promise.all([
    admin.from("profiles").select("id,email,full_name,company_name,business_type,onboarding_completed,created_at").order("created_at", { ascending: false }).limit(200),
    admin.from("subscriptions").select("user_id,plan_slug,status,billing_cycle,current_period_end,created_at").order("created_at", { ascending: false }).limit(500),
    admin.from("plans").select("slug,name,monthly_price").order("sort_order"),
  ]);

  // métricas
  const priceBySlug: Record<string, number> = {};
  (plans || []).forEach((p: any) => (priceBySlug[p.slug] = Number(p.monthly_price) || 0));
  let mrr = 0, paying = 0, trialing = 0, canceled = 0;
  const byVertical: Record<string, number> = {};
  (subs || []).forEach((s: any) => {
    if (["active", "trialing"].includes(s.status) && priceBySlug[s.plan_slug]) { mrr += priceBySlug[s.plan_slug]; paying++; }
    if (s.status === "trialing") trialing++;
    if (s.status === "canceled") canceled++;
  });
  (profiles || []).forEach((p: any) => { const k = p.business_type || "—"; byVertical[k] = (byVertical[k] || 0) + 1; });

  return NextResponse.json({
    totals: { users: (profiles || []).length, paying, trialing, canceled, mrr, arr: mrr * 12 },
    byVertical,
    profiles: profiles || [],
    subscriptions: subs || [],
    plans: plans || [],
  });
}
