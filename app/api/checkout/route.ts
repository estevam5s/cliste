import { NextResponse } from "next/server";
import { stripe, admin, getUserFromReq, siteUrl, APP, TRIAL_DAYS } from "@/lib/billing-server";
import { AVISO_PAGAMENTO, registrarAceite } from "@/lib/aceite-servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { plan_slug, cycle = "monthly", aceite } = await req.json().catch(() => ({}));
  if (aceite !== true) return NextResponse.json({ error: "Aceite os termos para continuar." }, { status: 400 });
  if (!plan_slug) return NextResponse.json({ error: "plan_slug_required" }, { status: 400 });

  const { data: plan } = await admin.from("plans").select("*").eq("slug", plan_slug).single();
  if (!plan || plan.billing_type === "free") return NextResponse.json({ error: "invalid_plan" }, { status: 400 });

  const isLifetime = plan.billing_type === "lifetime";
  const priceId = isLifetime ? plan.stripe_price_lifetime : cycle === "yearly" ? plan.stripe_price_yearly : plan.stripe_price_monthly;
  if (!priceId) return NextResponse.json({ error: "price_not_configured" }, { status: 400 });

  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).single();
  let customerId = sub?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { user_id: user.id, app: APP } });
    customerId = customer.id;
    await admin.from("subscriptions").update({ stripe_customer_id: customerId }).eq("user_id", user.id);
  }

  const base = siteUrl();
  const meta = { user_id: user.id, plan_slug, cycle: isLifetime ? "lifetime" : cycle, app: APP };

  await registrarAceite(admin, user, `assinatura:${plan_slug}`);
  const session = await stripe.checkout.sessions.create({
    custom_text: { submit: { message: isLifetime ? AVISO_PAGAMENTO.unico : AVISO_PAGAMENTO.assinatura } },
    mode: isLifetime ? "payment" : "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    allow_promotion_codes: true,
    locale: "pt-BR",
    metadata: meta,
    success_url: `${base}/dashboard/billing?status=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/planos?status=cancelled`,
    ...(isLifetime
      ? { payment_intent_data: { metadata: meta } }
      : { subscription_data: { trial_period_days: TRIAL_DAYS, metadata: meta } }),
  } as any);

  return NextResponse.json({ url: session.url, id: session.id });
}
