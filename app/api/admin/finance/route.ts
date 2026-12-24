import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { logAudit, logUnauthorized } from "@/lib/audit";

export const dynamic = "force-dynamic";

// Área financeira: receitas, despesas, investimentos, custos → lucro líquido.
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) return NextResponse.json({ error: "unauthorized" }, { status: gate.status });

  const { data: entries } = await admin
    .from("finance_entries").select("*").order("entry_date", { ascending: false }).limit(500);

  const sum = (t: string) => (entries || []).filter((e: any) => e.type === t).reduce((a: number, e: any) => a + Number(e.amount || 0), 0);
  const receita = sum("receita");
  const despesa = sum("despesa");
  const investimento = sum("investimento");
  const custo = sum("custo");
  const lucro = receita - despesa - custo;

  // MRR vindo das assinaturas ativas (receita recorrente real)
  const { data: subs } = await admin.from("subscriptions").select("plan_slug,status");
  const { data: plans } = await admin.from("plans").select("slug,monthly_price");
  const priceBy: Record<string, number> = {};
  (plans || []).forEach((p: any) => (priceBy[p.slug] = Number(p.monthly_price) || 0));
  const mrr = (subs || []).filter((s: any) => s.status === "active" || s.status === "trialing").reduce((a: number, s: any) => a + (priceBy[s.plan_slug] || 0), 0);

  return NextResponse.json({
    entries: entries || [],
    summary: { receita, despesa, investimento, custo, lucro, mrr, arr: mrr * 12, margem: receita > 0 ? (lucro / receita) * 100 : 0 },
  });
}

export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/finance", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }
  const body = await req.json().catch(() => ({}));
  try {
    await logAudit({ actor_email: gate.user.email, action: `financeiro_${body.action}`, target: body.type || body.id, meta: body.amount ? { amount: body.amount } : undefined, req });
    if (body.action === "add") {
      const { type, category, description, amount, entry_date } = body;
      if (!["receita", "despesa", "investimento", "custo"].includes(type)) return NextResponse.json({ error: "tipo inválido" }, { status: 400 });
      const { error } = await admin.from("finance_entries").insert({
        type, category: category || null, description: description || null,
        amount: Number(amount) || 0, entry_date: entry_date || new Date().toISOString().slice(0, 10),
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }
    if (body.action === "delete" && body.id) {
      await admin.from("finance_entries").delete().eq("id", body.id);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
