import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Logs e auditoria: atividades administrativas, erros e tentativas de invasão/brute-force.
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/logs", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }

  const url = new URL(req.url);
  const level = url.searchParams.get("level"); // info | warn | error | null
  let q = admin.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(300);
  if (level && ["info", "warn", "error"].includes(level)) q = q.eq("level", level);
  const { data: logs } = await q;

  // Resumo + IPs suspeitos (brute-force = vários acessos negados no mesmo IP)
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: denied } = await admin.from("audit_logs")
    .select("ip").eq("action", "acesso_admin_negado").gte("created_at", since);
  const byIp: Record<string, number> = {};
  (denied || []).forEach((d: any) => { if (d.ip) byIp[d.ip] = (byIp[d.ip] || 0) + 1; });
  const suspicious = Object.entries(byIp).filter(([, n]) => n >= 3).map(([ip, n]) => ({ ip, tentativas: n })).sort((a, b) => b.tentativas - a.tentativas);

  const counts = { total: (logs || []).length, warn: (logs || []).filter((l: any) => l.level === "warn").length, error: (logs || []).filter((l: any) => l.level === "error").length };
  return NextResponse.json({ logs: logs || [], suspicious, counts });
}
