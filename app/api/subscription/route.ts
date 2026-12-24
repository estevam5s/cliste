import { NextResponse } from "next/server";
import { admin, getUserFromReq, ADMIN_EMAILS } from "@/lib/billing-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Consulta a assinatura atual do usuário + dados do plano.
export async function GET(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Contas de administrador da plataforma usam o Enterprise, sem cobrança.
  const isAdmin = ADMIN_EMAILS.includes((user.email || "").toLowerCase());
  const { data: dbSub } = await admin.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle();
  const sub = isAdmin
    ? { ...(dbSub || {}), plan_slug: "enterprise", status: "active", billing_cycle: "admin", is_admin: true }
    : dbSub;
  const slug = sub?.plan_slug || "inicial";
  const { data: plan } = await admin.from("plans").select("*").eq("slug", slug).maybeSingle();
  const { data: plans } = await admin.from("plans").select("*").order("sort_order");

  return NextResponse.json({ subscription: sub || { plan_slug: "inicial", status: "active" }, plan, plans });
}
