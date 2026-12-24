import { admin } from "@/lib/billing-server";

export function clientInfo(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip") || "desconhecido";
  const user_agent = req.headers.get("user-agent") || "";
  return { ip, user_agent };
}

// Registra um evento de auditoria. Nunca lança (não quebra a request principal).
export async function logAudit(opts: {
  actor_email?: string | null; action: string; target?: string | null;
  level?: "info" | "warn" | "error"; meta?: any; req?: Request;
}) {
  try {
    const ci = opts.req ? clientInfo(opts.req) : { ip: null, user_agent: null };
    await admin.from("audit_logs").insert({
      actor_email: opts.actor_email || null, action: opts.action, target: opts.target || null,
      level: opts.level || "info", ip: ci.ip, user_agent: ci.user_agent, meta: opts.meta || null,
    });
  } catch { /* silencioso */ }
}

// Detecção de brute-force / acesso indevido: conta tentativas não autorizadas
// recentes vindas do mesmo IP e marca como alerta.
export async function logUnauthorized(req: Request, route: string, status: number) {
  const { ip } = clientInfo(req);
  let recent = 0;
  try {
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count } = await admin.from("audit_logs").select("id", { count: "exact", head: true })
      .eq("ip", ip).eq("action", "acesso_admin_negado").gte("created_at", since);
    recent = count || 0;
  } catch { /* ignore */ }
  await logAudit({
    action: "acesso_admin_negado", target: route,
    level: recent >= 4 ? "error" : "warn",
    meta: { status, tentativas_15min: recent + 1, brute_force: recent >= 4 }, req,
  });
}
