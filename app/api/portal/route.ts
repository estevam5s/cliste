import { NextResponse } from "next/server";
import { stripe, admin, getUserFromReq, siteUrl } from "@/lib/billing-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Abre o Billing Portal da Stripe (gerir plano: upgrade/downgrade/cancelar/reativar/pagamento).
export async function POST(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!sub?.stripe_customer_id) return NextResponse.json({ error: "no_customer" }, { status: 400 });

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripe_customer_id,
    return_url: `${siteUrl()}/dashboard/billing`,
    locale: "pt-BR" as any,
  });
  return NextResponse.json({ url: session.url });
}
