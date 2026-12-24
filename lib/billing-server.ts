import "server-only";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const APP = process.env.APP_NAME || "cliste";
export const TRIAL_DAYS = Number(process.env.TRIAL_DAYS || 7);

// Stripe inicializado de forma PREGUIÇOSA (não no import) — evita "Neither apiKey…"
// quando a env ainda não existe na coleta de page-data do build.
let _stripe: Stripe | null = null;
export const stripe = new Proxy({} as Stripe, {
  get(_t, prop) {
    if (!_stripe) _stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", { apiVersion: "2024-06-20" as any });
    const v = (_stripe as any)[prop];
    return typeof v === "function" ? v.bind(_stripe) : v;
  },
});

// cliente admin (service role) — só no servidor, lazy via Proxy
let _admin: ReturnType<typeof createClient> | null = null;
function getAdmin() {
  if (!_admin) _admin = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  return _admin;
}
export const admin = new Proxy({} as ReturnType<typeof createClient>, {
  get(_t, prop) {
    const v = (getAdmin() as any)[prop];
    return typeof v === "function" ? v.bind(getAdmin()) : v;
  },
});

export const siteUrl = () => process.env.VITE_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "https://saas-barbearia-salaodebeleza.vercel.app";

// usuário a partir do header Authorization: Bearer <jwt>
export async function getUserFromReq(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || process.env.NEXT_PUBLIC_ADMIN_EMAILS || "contato@estevamsouza.com.br,admin@estevamsouza.com.br")
  .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

// Garante que o requisitante é admin. Retorna { user } ou { status } de erro.
export async function requireAdmin(req: Request) {
  const user = await getUserFromReq(req);
  if (!user) return { user: null, status: 401 as const };
  if (!ADMIN_EMAILS.includes((user.email || "").toLowerCase())) return { user: null, status: 403 as const };
  return { user, status: 200 as const };
}
