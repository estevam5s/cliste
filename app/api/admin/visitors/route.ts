import { NextResponse } from "next/server";
import { admin, requireAdmin } from "@/lib/billing-server";
import { logUnauthorized } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Visitantes globais: agrega acessos por país, dispositivo, navegador e origem.
export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.user) { await logUnauthorized(req, "/api/admin/visitors", gate.status); return NextResponse.json({ error: "unauthorized" }, { status: gate.status }); }

  const { data: rows, count } = await admin.from("visitors")
    .select("country,country_code,city,lat,lon,device,browser,os,referrer,path,created_at", { count: "exact" })
    .order("created_at", { ascending: false }).limit(2000);

  const v = rows || [];
  const tally = (key: string) => {
    const m: Record<string, number> = {};
    v.forEach((r: any) => { const k = r[key] || "Desconhecido"; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
  };

  // pontos do globo: agrupa por país (média lat/lon, contagem)
  const geo: Record<string, { country: string; code: string; lat: number; lon: number; n: number }> = {};
  v.forEach((r: any) => {
    if (r.lat == null || r.lon == null) return;
    const k = r.country_code || r.country || "??";
    if (!geo[k]) geo[k] = { country: r.country || k, code: r.country_code || "", lat: r.lat, lon: r.lon, n: 0 };
    geo[k].n++;
  });

  return NextResponse.json({
    total: count || 0,
    last24h: v.filter((r: any) => Date.now() - new Date(r.created_at).getTime() < 86400000).length,
    points: Object.values(geo).sort((a, b) => b.n - a.n),
    byCountry: tally("country"),
    byDevice: tally("device"),
    byBrowser: tally("browser"),
    byOs: tally("os"),
    recent: v.slice(0, 30),
  });
}
