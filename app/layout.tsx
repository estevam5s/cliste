import type React from "react"
import { ScrollFX } from "@/components/scroll-fx";
import { CookieConsent, ConsentGate } from "@/components/cookie-consent";
import type { Metadata } from "next"
import { Suspense } from "react"
import Script from "next/script"
import { createClient } from "@supabase/supabase-js"
import "./globals.css"
import { PageTransition } from "@/components/page-transition"
import { NavigationTransition } from "@/components/navigation-transition"
import { VisitorTracker } from "@/components/visitor-tracker"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Dancing_Script, Caveat } from "next/font/google"
import { DadosDoSite } from "@/components/legal/dados-do-site";

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  variable: "--font-dancing-script",
  display: "swap",
})

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
})

// Lê as configurações de SEO do painel admin (editáveis em /admin → SEO).
async function getSeo(): Promise<any> {
  try {
    const sb = createClient(
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
      process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    const { data } = await sb.from("seo_settings").select("*").eq("id", 1).maybeSingle()
    return data || {}
  } catch {
    return {}
  }
}

// Injeta os tamanhos de logo definidos pelo admin (/admin/marca) como CSS vars.
async function getBrandStyle(): Promise<string> {
  try {
    const sb = createClient(
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
      process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    const { data } = await sb.from("brand_settings").select("*").eq("id", 1).maybeSingle()
    const b: any = data || {}
    return `:root{--logo-site-px:${b.logo_site_px ?? 40}px;--logo-login-px:${b.logo_login_px ?? 48}px;--logo-dashboard-px:${b.logo_dashboard_px ?? 36}px;--logo-admin-px:${b.logo_admin_px ?? 36}px;--favicon-px:${b.favicon_px ?? 32}px;}`
  } catch {
    return ":root{--logo-site-px:40px;--logo-login-px:48px;--logo-dashboard-px:36px;--logo-admin-px:36px;--favicon-px:32px;}"
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo()
  const title = seo.meta_title || "Cliste · Sistema de gestão para barbearias"
  const description = seo.meta_description ||
    "Cliste é o sistema da barbearia: agenda online, clientes, barbeiros e comissões, caixa do dia e confirmação pelo WhatsApp."
  // O endereço antigo saiu do ar: se ainda estiver gravado em /admin → SEO, vale o atual.
  const vale = (v?: string) => (v && !v.includes("saas-barbearia-salaodebeleza") ? v : undefined)
  const base = vale(seo.canonical_base) || "https://cliste.sysresearch.com.br"
  const ogImage = vale(seo.og_image) || `${base}/compartilhar.png`
  const twitter = seo.twitter_handle || "@cliste"
  const keywords = seo.keywords
    ? String(seo.keywords).split(",").map((s: string) => s.trim()).filter(Boolean)
    : ["sistema para barbearia", "agenda para barbearia", "agendamento online barbearia", "software barbearia", "comissão de barbeiro", "atendimento WhatsApp barbearia", "gestão de barbearia"]

  return {
    metadataBase: new URL(base),
    title: { default: title, template: "%s · Cliste" },
    description,
    keywords,
    authors: [{ name: "Estevam Silva", url: "https://github.com/estevam5s" }],
    creator: "Cliste",
    publisher: "Cliste",
    applicationName: "Cliste",
    generator: "Next.js",
    referrer: "origin-when-cross-origin",
    category: "Business",
    classification: "SaaS Platform",
    openGraph: {
      type: "website", locale: "pt_BR", url: base, siteName: "Cliste",
      title, description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image", site: twitter, creator: "@estevam5s",
      title, description, images: [ogImage],
    },
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, statusBarStyle: "default", title: "Cliste" },
    verification: seo.gsc_verification ? { google: seo.gsc_verification } : undefined,
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 } },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const seo = await getSeo()
  const brandStyle = await getBrandStyle()
  const gaId: string | undefined = seo.ga_id || undefined
  const gtmId: string | undefined = seo.gtm_id || undefined

  return (
    <html lang="pt-BR" className="dark">
      <body className={`font-sans antialiased ${dancingScript.variable} ${caveat.variable}`}><style dangerouslySetInnerHTML={{ __html: brandStyle }} /><ScrollFX />
        {gtmId && (
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
          </noscript>
        )}
        <Suspense fallback={null}>
          <NavigationTransition />
          <PageTransition>{children}</PageTransition>
        </Suspense>
        <ConsentGate category="analytics">
          <VisitorTracker />
          <SpeedInsights />
        </ConsentGate>

        {/* Google Analytics 4 (configurável em /admin → SEO) */}
        {gaId && (
          <ConsentGate category="analytics">
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </ConsentGate>
        )}
        {/* Google Tag Manager */}
        {gtmId && (
          <ConsentGate category="marketing">
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
          </ConsentGate>
        )}
      
        <CookieConsent />
      <DadosDoSite /></body>
    </html>
  )
}
