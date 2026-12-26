import { NextResponse } from "next/server";
import { admin } from "@/lib/billing-server";
import { clientInfo } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseUA(ua: string) {
  const browser = /Edg/.test(ua) ? "Edge" : /OPR|Opera/.test(ua) ? "Opera" : /Chrome/.test(ua) ? "Chrome" : /Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "Outro";
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iOS/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "Outro";
  const device = /Mobi|Android|iPhone/.test(ua) ? "Mobile" : /iPad|Tablet/.test(ua) ? "Tablet" : "Desktop";
  return { browser, os, device };
}

// Registra um visitante (chamado do site). Enriquece com geolocalização por IP.
export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`track:${clientIp(req)}`, 30, 60_000)).ok) return NextResponse.json({ ok: false });
    const { ip, user_agent } = clientInfo(req);
    const body = await req.json().catch(() => ({}));
    const ua = parseUA(user_agent || "");

    let geo: any = {};
    if (ip && ip !== "desconhecido" && !ip.startsWith("127.") && !ip.startsWith("::1") && !ip.startsWith("192.168.")) {
      try {
        const r = await fetch(`https://ipapi.co/${ip}/json/`, { signal: AbortSignal.timeout(2500) });
        if (r.ok) {
          const g = await r.json();
          geo = { country: g.country_name, country_code: g.country_code, city: g.city, region: g.region, lat: g.latitude, lon: g.longitude };
        }
      } catch { /* geo opcional */ }
    }

    await admin.from("visitors").insert({
      ip, ...geo, ...ua,
      referrer: String(body.referrer || "").slice(0, 300) || null,
      path: String(body.path || "/").slice(0, 200),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 }); // nunca quebra o site
  }
}
