import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { logAudit, logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FIELDS = ["meta_title", "meta_description", "keywords", "og_image", "twitter_handle", "ga_id", "gtm_id", "gsc_verification", "canonical_base"];

export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/seo", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }
  const { data } = await admin.from("seo_settings").select("*").eq("id", 1).maybeSingle();
  return NextResponse.json({ seo: data || {} });
}

export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/seo", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }
  const body = await req.json().catch(() => ({}));
  const patch: any = { id: 1, updated_at: new Date().toISOString() };
  FIELDS.forEach((f) => { if (f in body) patch[f] = body[f] || null; });
  const { error } = await admin.from("seo_settings").upsert(patch, { onConflict: "id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAudit({ actor_email: gate.user.email, action: "atualizar_seo", req });
  return NextResponse.json({ ok: true });
}
