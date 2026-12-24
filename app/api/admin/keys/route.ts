import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { generateApiKey } from "@/lib/apikeys";
import { logAudit, logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/keys", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }
  const { data } = await admin.from("api_keys").select("id,name,key_prefix,scopes,active,last_used_at,created_at").order("created_at", { ascending: false });
  return NextResponse.json({ keys: data || [] });
}

export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/keys", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }
  const body = await req.json().catch(() => ({}));

  if (body.action === "delete" && body.id) {
    await admin.from("api_keys").delete().eq("id", body.id);
    await logAudit({ actor_email: gate.user.email, action: "remover_api_key", target: body.id, level: "warn", req });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "toggle" && body.id) {
    const { data: row } = await admin.from("api_keys").select("active").eq("id", body.id).single();
    await admin.from("api_keys").update({ active: !row?.active }).eq("id", body.id);
    return NextResponse.json({ ok: true });
  }
  // criar
  const name = body.name || "Chave sem nome";
  const scopes = Array.isArray(body.scopes) && body.scopes.length ? body.scopes : ["read"];
  const { raw, key_hash, key_prefix } = generateApiKey();
  const { error } = await admin.from("api_keys").insert({ name, key_prefix, key_hash, scopes, created_by: gate.user.email });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAudit({ actor_email: gate.user.email, action: "criar_api_key", target: name, meta: { scopes }, req });
  // a chave completa só é retornada UMA vez (não fica salva em texto puro)
  return NextResponse.json({ ok: true, api_key: raw, prefix: key_prefix });
}
