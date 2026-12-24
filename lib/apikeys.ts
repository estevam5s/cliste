import crypto from "crypto";
import { admin } from "@/lib/billing-server";

export function generateApiKey() {
  const raw = "clk_live_" + crypto.randomBytes(24).toString("hex"); // chave completa (mostrada 1x)
  const key_hash = crypto.createHash("sha256").update(raw).digest("hex");
  const key_prefix = raw.slice(0, 16); // ex.: clk_live_ab12cd34 (para exibir/identificar)
  return { raw, key_hash, key_prefix };
}

export function hashKey(raw: string) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

// Valida uma API key (header x-api-key) contra a tabela api_keys. Retorna a linha ou null.
export async function validateApiKey(req: Request, scope?: string) {
  const raw = req.headers.get("x-api-key") || new URL(req.url).searchParams.get("api_key") || "";
  if (!raw.startsWith("clk_")) return null;
  const hash = hashKey(raw);
  const { data } = await admin.from("api_keys").select("*").eq("key_hash", hash).eq("active", true).maybeSingle();
  if (!data) return null;
  if (scope && Array.isArray(data.scopes) && !data.scopes.includes(scope) && !data.scopes.includes("admin")) return null;
  admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id).then(() => {});
  return data;
}
