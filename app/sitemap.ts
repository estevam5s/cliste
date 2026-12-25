import type { MetadataRoute } from "next";
import { LEGAL } from "@/lib/legal";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "https://cliste.sysresearch.com.br";

// Sitemap gerado automaticamente para indexação no Google e outros buscadores.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
    { path: "/", priority: 1.0, freq: "weekly" },
    { path: "/planos", priority: 0.9, freq: "weekly" },
    { path: "/auth", priority: 0.5, freq: "monthly" },
    { path: "/contato", priority: 0.6, freq: "monthly" },
    ...["/legal", ...LEGAL.map((d) => `/legal/${d.slug}`)].map((path) => ({ path, priority: 0.3, freq: "yearly" as const })),
  ];
  return routes.map((r) => ({
    url: `${BASE}${r.path}`,
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));
}
