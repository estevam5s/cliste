import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Auditoria de permissões: o que cada plano libera e o acesso efetivo de cada usuário.
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/permissions", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }

  const [{ data: plans }, { data: profiles }, { data: subs }] = await Promise.all([
    admin.from("plans").select("slug,name,limits,features,monthly_price").order("sort_order"),
    admin.from("profiles").select("id,email,full_name,business_type").order("created_at", { ascending: false }).limit(300),
    admin.from("subscriptions").select("user_id,plan_slug,status").limit(1000),
  ]);

  const planBySlug: Record<string, any> = {};
  (plans || []).forEach((p: any) => (planBySlug[p.slug] = p));
  const subByUser: Record<string, any> = {};
  (subs || []).forEach((s: any) => (subByUser[s.user_id] = s));

  // chaves de limite presentes em qualquer plano (para a matriz)
  const limitKeys = Array.from(new Set((plans || []).flatMap((p: any) => Object.keys(p.limits || {}))));

  // acesso efetivo por usuário
  const users = (profiles || []).map((u: any) => {
    const sub = subByUser[u.id];
    const slug = sub?.plan_slug || "inicial";
    const plan = planBySlug[slug] || {};
    return {
      id: u.id, email: u.email, name: u.full_name, business_type: u.business_type,
      plan_slug: slug, plan_name: plan.name || slug, status: sub?.status || "—",
      limits: plan.limits || {},
    };
  });

  return NextResponse.json({ plans: plans || [], limitKeys, users });
}
