import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { logAudit, logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TABLES = [
  "profiles", "subscriptions", "plans", "leads", "appointments", "conversations",
  "services", "professionals", "menu_items", "restaurant_tables",
  "patients", "procedures", "vehicles", "test_drives",
  "finance_entries", "promotions", "seo_settings",
];

// Exporta TODOS os dados da plataforma em um único JSON (backup completo).
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/backup", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }

  const backup: Record<string, any[]> = {};
  for (const t of TABLES) {
    const { data } = await admin.from(t).select("*");
    backup[t] = data || [];
  }
  await logAudit({ actor_email: gate.user.email, action: "backup_exportar", meta: { tabelas: TABLES.length }, req });
  const body = JSON.stringify({ app: "cliste", version: 1, exported_at: new Date().toISOString(), data: backup }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="cliste-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}

// Restaura os dados a partir de um backup (upsert por id). Idempotente.
export async function POST(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/backup", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }

  const body = await req.json().catch(() => null);
  const data = body?.data;
  if (!data || typeof data !== "object") return NextResponse.json({ error: "arquivo de backup inválido" }, { status: 400 });

  const result: Record<string, { restored: number; error?: string }> = {};
  for (const t of TABLES) {
    const rows = data[t];
    if (!Array.isArray(rows) || rows.length === 0) { result[t] = { restored: 0 }; continue; }
    const { error } = await admin.from(t).upsert(rows, { onConflict: "id" });
    result[t] = { restored: error ? 0 : rows.length, error: error?.message };
  }
  await logAudit({ actor_email: gate.user.email, action: "backup_restaurar", level: "warn", meta: result, req });
  return NextResponse.json({ ok: true, result });
}
