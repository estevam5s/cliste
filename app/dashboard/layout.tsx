"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { Toaster } from "react-hot-toast"
import toast from "react-hot-toast"
import type { User } from "@supabase/supabase-js"
import {
  LayoutDashboard, CalendarDays, UsersRound, MessageCircle, Scissors, Contact, Wallet, BarChart3,
  Plug, Crown, Settings, ShieldCheck, LogOut, Menu, X, Search, Plus, Pin, PinOff,
  Store, Receipt, Package, Ticket, KeyRound, Globe2, ScrollText, Activity, Code2, Database, MessageSquareText, Palette, ArrowLeft, type LucideIcon,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { isAdminEmail, hasValidProof } from "@/lib/tfa"
import { LogoMark } from "@/components/brand/logo"
import { ConfirmProvider, cx } from "@/components/dash/ui"
import { ADMIN_TABS } from "@/lib/admin-tabs"

type Item = { name: string; href: string; icon: LucideIcon; kbd?: string }
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Operação", items: [
    { name: "Visão geral", href: "/dashboard", icon: LayoutDashboard, kbd: "G V" },
    { name: "Agenda", href: "/dashboard/appointments", icon: CalendarDays, kbd: "G A" },
    { name: "Clientes", href: "/dashboard/leads", icon: UsersRound, kbd: "G C" },
    { name: "Atendimento", href: "/dashboard/conversations", icon: MessageCircle },
  ] },
  { title: "Barbearia", items: [
    { name: "Serviços", href: "/dashboard/servicos", icon: Scissors },
    { name: "Barbeiros", href: "/dashboard/profissionais", icon: Contact },
    { name: "Financeiro", href: "/dashboard/financeiro", icon: Wallet, kbd: "G F" },
    { name: "Relatórios", href: "/dashboard/analytics", icon: BarChart3 },
  ] },
  { title: "Conta", items: [
    { name: "Integrações", href: "/dashboard/integrations", icon: Plug },
    { name: "Meu plano", href: "/dashboard/billing", icon: Crown },
    { name: "Configurações", href: "/dashboard/settings", icon: Settings },
  ] },
]
const PIN_KEY = "cliste-rail-pinned"
const ADMIN_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard, users: Store, subs: Receipt, plans: Package, finance: Wallet, promotions: Ticket, permissions: KeyRound,
  visitors: Globe2, logs: ScrollText, health: Activity, seo: Search, apikeys: Code2, backup: Database,
}
const ADMIN_GROUPS: { title: string; items: Item[] }[] = [
  { title: "Plataforma", items: ADMIN_TABS.slice(0, 6).map((t) => ({ name: t.label, href: `/admin#${t.id}`, icon: ADMIN_ICONS[t.id] })) },
  { title: "Sistema", items: ADMIN_TABS.slice(6).map((t) => ({ name: t.label, href: `/admin#${t.id}`, icon: ADMIN_ICONS[t.id] })) },
  { title: "Conteúdo", items: [
    { name: "Feedbacks", href: "/admin/feedback", icon: MessageSquareText },
    { name: "Marca", href: "/admin/marca", icon: Palette },
    { name: "Voltar à barbearia", href: "/dashboard", icon: ArrowLeft },
  ] },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<any>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [hovered, setHovered] = useState(false)
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [q, setQ] = useState("")
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => { try { setPinned(localStorage.getItem(PIN_KEY) === "1") } catch {} }, [])
  const togglePinned = () => setPinned((p) => { const n = !p; try { localStorage.setItem(PIN_KEY, n ? "1" : "0") } catch {}; if (!n) setHovered(false); return n })
  const onRailEnter = () => { if (leaveTimer.current) clearTimeout(leaveTimer.current); setHovered(true) }
  const onRailLeave = () => { leaveTimer.current = setTimeout(() => setHovered(false), 120) }

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace("/auth"); return }
      if (isAdminEmail(user.email) && !hasValidProof() && !window.location.pathname.startsWith("/2fa")) {
        window.location.href = `/2fa?email=${encodeURIComponent(user.email || "")}&redirect=${encodeURIComponent(window.location.pathname)}`
        return
      }
      setUser(user)
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
      if (data) {
        setProfile(data)
        // Sistema exclusivo para barbearias: garante o nicho no perfil.
        if (data.business_type !== "barbershop") {
          await supabase.from("profiles").update({ business_type: "barbershop" }).eq("id", user.id)
        }
      }
    })()
  }, [router])

  useEffect(() => { setMobileOpen(false) }, [pathname])

  // Atalhos: Ctrl/⌘+K busca · N novo agendamento · G+letra navega
  useEffect(() => {
    let g = false, t: any
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName || "") || (e.target as HTMLElement)?.isContentEditable
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus(); return }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (g) {
        const map: Record<string, string> = { v: "/dashboard", a: "/dashboard/appointments", c: "/dashboard/leads", f: "/dashboard/financeiro" }
        const to = map[e.key.toLowerCase()]; g = false
        if (to) { e.preventDefault(); router.push(to) }
        return
      }
      if (e.key.toLowerCase() === "g") { g = true; clearTimeout(t); t = setTimeout(() => (g = false), 900); return }
      if (e.key.toLowerCase() === "n") { e.preventDefault(); router.push("/dashboard/appointments?novo=1") }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [router])

  const logout = async () => {
    await supabase.auth.signOut()
    toast.success("Você saiu da conta.")
    router.push("/auth")
  }

  const isAdmin = isAdminEmail(user?.email)
  const inAdmin = pathname.startsWith("/admin") && isAdmin
  const [hash, setHash] = useState("")
  useEffect(() => {
    const read = () => setHash(window.location.hash.replace("#", ""))
    read(); window.addEventListener("hashchange", read)
    return () => window.removeEventListener("hashchange", read)
  }, [pathname])
  const groups = useMemo(() => inAdmin ? ADMIN_GROUPS : isAdmin
    ? GROUPS.map((g) => g.title === "Conta" ? { ...g, items: [...g.items, { name: "Painel admin", href: "/admin", icon: ShieldCheck }] } : g)
    : GROUPS, [isAdmin, inAdmin])
  const isActive = (href: string) => {
    if (href.startsWith("/admin#")) { const t = href.split("#")[1]; return pathname === "/admin" && (hash || "overview") === t }
    if (inAdmin && href === "/dashboard") return false
    return href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(href + "/")
  }
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email || ""
  const shop = profile?.company_name || user?.user_metadata?.shop?.shop_name || "Minha barbearia"
  const current = groups.flatMap((g) => g.items).find((i) => isActive(i.href))

  // Menu lateral no estilo do Supabase: recolhido em ícones, abre ao passar o mouse
  // e pode ser fixado aberto pelo botão no topo.
  const rail = (mobile: boolean) => {
    const open = mobile || pinned || hovered
    const fade = cx("whitespace-nowrap transition-opacity duration-200", open ? "opacity-100" : "pointer-events-none opacity-0")
    return (
      <div className="flex h-full w-[248px] flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between pl-[13px] pr-3">
          <Link href={inAdmin ? "/admin" : "/dashboard"} className="flex min-w-0 items-center gap-3" aria-label="Cliste · início">
            <LogoMark size={38} variant="tile" />
            <span className={cx("flex flex-col leading-none", fade)}>
              <span className="text-[1.15rem] font-[720] tracking-[-0.03em]">cliste</span>
              <span className="mt-1 max-w-[130px] truncate text-[0.68rem] font-medium text-muted-foreground">{inAdmin ? "Administração" : shop}</span>
            </span>
          </Link>
          {mobile ? (
            <button onClick={() => setMobileOpen(false)} aria-label="Fechar menu" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--accent)]"><X className="size-4" /></button>
          ) : (
            <button onClick={togglePinned} aria-label={pinned ? "Soltar menu" : "Fixar menu aberto"} title={pinned ? "Soltar menu (abre ao passar o mouse)" : "Fixar menu aberto"}
              className={cx("grid size-8 shrink-0 place-items-center rounded-full transition hover:bg-[var(--accent)] hover:text-foreground", fade, pinned ? "bg-[var(--accent)] text-foreground" : "text-muted-foreground")}>
              {pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
            </button>
          )}
        </div>

        <nav className="sx-scroll flex-1 overflow-y-auto overflow-x-hidden px-[10px] pb-3">
          {groups.map((g) => (
            <div key={g.title} className="mt-3 first:mt-1">
              <div className="relative h-6">
                <p className={cx("absolute inset-0 px-3 text-[0.66rem] font-semibold uppercase leading-6 tracking-[0.14em] text-[#64748b]", fade)}>{g.title}</p>
                <span className={cx("absolute left-3 right-[calc(100%-32px)] top-3 h-px bg-[var(--sx-line)] transition-opacity", open ? "opacity-0" : "opacity-100")} />
              </div>
              <div className="space-y-0.5">
                {g.items.map((it) => {
                  const Icon = it.icon, on = isActive(it.href)
                  return (
                    <Link key={it.href} href={it.href} title={open ? undefined : it.name} aria-current={on ? "page" : undefined}
                      onClick={(e) => { if (it.href.startsWith("/admin#") && pathname === "/admin") { e.preventDefault(); window.location.hash = it.href.split("#")[1]; setMobileOpen(false) } }}
                      className={cx("group relative flex h-10 items-center gap-3 rounded-full px-[13px] text-[0.875rem] font-[560] transition-[width,background-color,color] duration-200", open ? "w-full" : "w-11",
                        on ? "sx-metal" : "text-[#94a3b8] hover:bg-[var(--accent)] hover:text-foreground")}>
                      <Icon className="size-[18px] shrink-0" />
                      <span className={cx("truncate", fade)}>{it.name}</span>
                      {it.kbd && !on && <span className={cx("ml-auto hidden text-[0.62rem] font-semibold tracking-wider text-[#475569] group-hover:inline", fade)}>{it.kbd}</span>}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-3 px-[10px] pb-3 pt-2">
          {open && !isAdmin && (
            <Link href="/dashboard/billing" className="sx-raised sx-hover-lift sx-fade block p-4">
              <p className="flex items-center gap-2 text-[0.8125rem] font-[650]"><Crown className="size-4 text-[var(--sx-extra)]" /> Cliste Pro</p>
              <p className="mt-1 text-[0.75rem] leading-snug text-muted-foreground">Lembretes automáticos, IA no WhatsApp e relatórios por barbeiro.</p>
              <span className="mt-3 inline-flex text-[0.75rem] font-semibold text-foreground">Ver planos →</span>
            </Link>
          )}
          <div className="flex items-center gap-2.5 rounded-full py-1 pl-[3px] pr-2">
            <span className="sx-metal grid size-9 shrink-0 place-items-center rounded-full text-sm font-[700]">{(displayName || "?").charAt(0).toUpperCase()}</span>
            <div className={cx("min-w-0 flex-1", fade)}>
              <p className="truncate text-[0.8125rem] font-[620]">{displayName}</p>
              <p className="truncate text-[0.7rem] text-muted-foreground">{isAdmin ? "Administrador" : "Dono da barbearia"}</p>
            </div>
            <button onClick={logout} title="Sair" aria-label="Sair" className={cx("grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-[var(--accent)] hover:text-foreground", fade)}><LogOut className="size-4" /></button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <ConfirmProvider>
      <div className="cl-dash min-h-screen">
        <Toaster position="top-right" toastOptions={{ style: { background: "#161b26", color: "#f1f5f9", border: "1px solid rgba(148,163,184,.1)", borderRadius: 14, fontSize: 14 }, success: { iconTheme: { primary: "#4ade80", secondary: "#0b0f17" } }, error: { iconTheme: { primary: "#f87171", secondary: "#fff" } } }} />

        <aside onMouseEnter={onRailEnter} onMouseLeave={onRailLeave}
          className={cx("sx-rail fixed inset-y-0 left-0 z-40 hidden overflow-hidden transition-[width,box-shadow] duration-200 ease-out lg:block",
            pinned || hovered ? "w-[248px]" : "w-16", hovered && !pinned && "shadow-[24px_0_60px_-20px_rgba(0,0,0,.9)]")}>{rail(false)}</aside>

        {mobileOpen && <div className="sx-fade fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} />}
        <aside className={cx("sx-rail fixed inset-y-0 left-0 z-50 w-[270px] transition-transform duration-300 lg:hidden", mobileOpen ? "translate-x-0" : "-translate-x-full")}>{rail(true)}</aside>

        <div className={cx("flex min-h-screen flex-col transition-[padding] duration-300", pinned ? "lg:pl-[248px]" : "lg:pl-16")}>
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[var(--sx-line)] px-4 backdrop-blur-xl sm:px-6 lg:px-8" style={{ background: "rgba(5,5,6,.78)" }}>
            <button onClick={() => setMobileOpen(true)} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-[var(--accent)] lg:hidden" aria-label="Abrir menu"><Menu className="size-5" /></button>
            <p className="truncate text-[0.875rem] font-[620] text-muted-foreground lg:hidden">{current?.name || "Painel"}</p>
            {inAdmin ? (
              <span className="hidden items-center gap-2 rounded-full px-3 py-1.5 text-[0.75rem] font-[600] text-[var(--sx-out)] ring-1 ring-[var(--sx-out)]/40 md:inline-flex"><ShieldCheck className="size-3.5" /> Área do administrador</span>
            ) : (
            <form className="hidden min-w-0 flex-1 md:flex md:max-w-md" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/dashboard/leads?q=${encodeURIComponent(q.trim())}`) }}>
              <label className="flex h-10 w-full items-center gap-2 rounded-full bg-[#0b0e14] px-4 text-sm text-muted-foreground ring-1 ring-[var(--sx-line)] transition focus-within:ring-[var(--sx-out)]">
                <Search className="size-4 shrink-0" />
                <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente por nome ou telefone" className="w-full bg-transparent text-foreground outline-none placeholder:text-[#64748b]" />
                <kbd className="hidden rounded-md bg-[#1a2030] px-1.5 py-0.5 text-[0.65rem] font-semibold text-[#64748b] sm:inline">⌘K</kbd>
              </label>
            </form>
            )}
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full px-3 py-1.5 text-[0.75rem] text-muted-foreground ring-1 ring-[var(--sx-line)] xl:inline-flex">
                <span className="sx-live size-2 rounded-full bg-[var(--sx-in)]" /> {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}
              </span>
              {inAdmin
                ? <Link href="/dashboard" className="sx-btn sx-btn-ghost"><ArrowLeft className="size-4" /> <span className="hidden sm:inline">Painel da barbearia</span></Link>
                : <Link href="/dashboard/appointments?novo=1" className="sx-btn sx-btn-accent"><Plus className="size-4" /> <span className="hidden sm:inline">Novo agendamento</span></Link>}
            </div>
          </header>
          <main className="flex-1" key={pathname}>{children}</main>
        </div>
      </div>
    </ConfirmProvider>
  )
}
