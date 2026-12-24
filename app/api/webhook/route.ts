import { NextResponse } from "next/server";
import { stripe, admin } from "@/lib/billing-server";
import { notifyCancellation, notifyDunning } from "@/lib/notify-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Resolve o e-mail do usuário a partir do stripe_customer_id (via subscription -> auth user).
async function emailForCustomer(customerId?: string): Promise<string | null> {
  try {
    if (!customerId) return null;
    const { data: sub } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
    if (!sub?.user_id) return null;
    const { data } = await (admin as any).auth.admin.getUserById(sub.user_id);
    return data?.user?.email || null;
  } catch { return null; }
}

async function freePlanSlug() {
  const { data } = await admin.from("plans").select("slug").eq("billing_type", "free").order("sort_order").limit(1).single();
  return data?.slug || "inicial";
}
async function planFromPrice(priceId?: string) {
  if (!priceId) return null;
  const { data } = await admin.from("plans").select("slug,billing_type")
    .or(`stripe_price_monthly.eq.${priceId},stripe_price_yearly.eq.${priceId},stripe_price_lifetime.eq.${priceId}`)
    .limit(1).single();
  return data || null;
}
function cycleFromPrice(plan: any, sub: any) {
  if (plan?.billing_type === "lifetime") return "lifetime";
  return sub?.items?.data?.[0]?.price?.recurring?.interval === "year" ? "yearly" : "monthly";
}
async function syncSubscription(stripeSub: any) {
  const customerId = stripeSub.customer;
  const priceId = stripeSub.items?.data?.[0]?.price?.id;
  const plan = await planFromPrice(priceId);
  const userId = stripeSub.metadata?.user_id;
  const patch: any = {
    status: stripeSub.status,
    billing_cycle: cycleFromPrice(plan, stripeSub),
    stripe_subscription_id: stripeSub.id,
    stripe_customer_id: customerId,
    current_period_start: stripeSub.current_period_start ? new Date(stripeSub.current_period_start * 1000).toISOString() : null,
    current_period_end: stripeSub.current_period_end ? new Date(stripeSub.current_period_end * 1000).toISOString() : null,
    trial_end: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000).toISOString() : null,
    cancel_at_period_end: !!stripeSub.cancel_at_period_end,
  };
  if (plan) patch.plan_slug = plan.slug;
  if (userId) await admin.from("subscriptions").update(patch).eq("user_id", userId);
  else if (customerId) await admin.from("subscriptions").update(patch).eq("stripe_customer_id", customerId);
  else await admin.from("subscriptions").update(patch).eq("stripe_subscription_id", stripeSub.id);
}

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature") || "";
  const buf = Buffer.from(await req.arrayBuffer());
  let event: any;
  try {
    event = stripe.webhooks.constructEvent(buf, sig, process.env.STRIPE_WEBHOOK_SECRET || "");
  } catch (err: any) {
    return new NextResponse(`Webhook signature error: ${err.message}`, { status: 400 });
  }

  // idempotência
  const { error: dupErr } = await admin.from("payment_events").insert({ stripe_event_id: event.id, type: event.type, payload: event.data.object });
  if (dupErr && (dupErr as any).code === "23505") return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object;
        if (s.mode === "payment" && s.metadata?.user_id) {
          await admin.from("subscriptions").update({
            plan_slug: s.metadata.plan_slug || "vitalicio", status: "active", billing_cycle: "lifetime",
            stripe_customer_id: s.customer, current_period_end: null, cancel_at_period_end: false,
          }).eq("user_id", s.metadata.user_id);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await syncSubscription(event.data.object);
        break;
      case "customer.subscription.deleted": {
        const s = event.data.object;
        await admin.from("subscriptions").update({
          plan_slug: await freePlanSlug(), status: "canceled", billing_cycle: "free",
          stripe_subscription_id: null, cancel_at_period_end: false,
        }).eq("stripe_customer_id", s.customer);
        emailForCustomer(s.customer).then((to) => to && notifyCancellation(to)).catch(() => {});
        break;
      }
      case "invoice.payment_failed": {
        const inv = event.data.object;
        if (inv.customer) await admin.from("subscriptions").update({ status: "past_due" }).eq("stripe_customer_id", inv.customer);
        emailForCustomer(inv.customer).then((to) => to && notifyDunning(to)).catch(() => {});
        break;
      }
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
