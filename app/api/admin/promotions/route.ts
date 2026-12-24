import { NextResponse } from "next/server";
import { admin, stripe, requireAdmin } from "@/lib/billing-server";
import { logAudit, logUnauthorized } from "@/lib/audit";

export const dynamic = "force-dynamic";

// Promoções e cupons — integrados ao Stripe (Coupon + Promotion Code).
// O checkout já usa allow_promotion_codes:true, então o código vale automaticamente.
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) return NextResponse.json({ error: "unauthorized" }, { status: gate.status });
  const { data } = await admin.from("promotions").select("*").order("created_at", { ascending: false });
  return NextResponse.json({ promotions: data || [] });
}

export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/promotions", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }
  const body = await req.json().catch(() => ({}));

  try {
    await logAudit({ actor_email: gate.user.email, action: `promo_${body.action}`, target: body.code || body.id, req });
    if (body.action === "create") {
      const { code, name, discount_type, discount_value, expires_at } = body;
      if (!code || !discount_value) return NextResponse.json({ error: "código e valor são obrigatórios" }, { status: 400 });

      // 1) Cria o Coupon no Stripe
      const couponParams: any = { name: name || code, duration: "once" };
      if (discount_type === "percent") couponParams.percent_off = Number(discount_value);
      else { couponParams.amount_off = Math.round(Number(discount_value) * 100); couponParams.currency = "brl"; }
      const coupon = await stripe.coupons.create(couponParams);

      // 2) Cria o Promotion Code (o código que o cliente digita)
      const promoParams: any = { coupon: coupon.id, code: String(code).toUpperCase() };
      if (expires_at) promoParams.expires_at = Math.floor(new Date(expires_at).getTime() / 1000);
      const promo = await stripe.promotionCodes.create(promoParams);

      // 3) Guarda no banco
      const { error } = await admin.from("promotions").insert({
        code: String(code).toUpperCase(), name: name || code, discount_type,
        discount_value: Number(discount_value), stripe_coupon_id: coupon.id,
        stripe_promo_id: promo.id, active: true, expires_at: expires_at || null,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "toggle" && body.id) {
      const { data: row } = await admin.from("promotions").select("*").eq("id", body.id).single();
      if (!row) return NextResponse.json({ error: "não encontrado" }, { status: 404 });
      const next = !row.active;
      if (row.stripe_promo_id) await stripe.promotionCodes.update(row.stripe_promo_id, { active: next }).catch(() => {});
      await admin.from("promotions").update({ active: next }).eq("id", body.id);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "delete" && body.id) {
      const { data: row } = await admin.from("promotions").select("*").eq("id", body.id).single();
      // Stripe não deixa apagar promo code; desativa e remove do banco.
      if (row?.stripe_promo_id) await stripe.promotionCodes.update(row.stripe_promo_id, { active: false }).catch(() => {});
      if (row?.stripe_coupon_id) await stripe.coupons.del(row.stripe_coupon_id).catch(() => {});
      await admin.from("promotions").delete().eq("id", body.id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
