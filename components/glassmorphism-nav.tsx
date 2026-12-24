"use client"

import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { Menu, X, ArrowRight } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { supabase } from "@/lib/supabase"

const navigation = [
  { name: "Recursos", href: "#features" },
  { name: "IA no WhatsApp", href: "#ai-team" },
  { name: "Depoimentos", href: "#testimonials" },
  { name: "Planos e Preços", href: "#pricing" },
  { name: "Contato", href: "/contato" },
]

export function GlassmorphismNav() {
  const [isOpen, setIsOpen] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [mounted, setMounted] = useState(false)
  const lastScrollY = useRef(0)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [isOpen])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthed(!!data.session)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthed(!!session)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setHasLoaded(true)
    }, 100)

    const controlNavbar = () => {
      if (typeof window !== "undefined") {
        const currentScrollY = window.scrollY

        console.log("[v0] Scroll event - currentScrollY:", currentScrollY, "lastScrollY:", lastScrollY.current)

        // Only hide/show after scrolling past 50px to avoid flickering at top
        if (currentScrollY > 50) {
          if (currentScrollY > lastScrollY.current && currentScrollY - lastScrollY.current > 5) {
            // Scrolling down - hide navbar
            console.log("[v0] Hiding navbar - scrolling down")
            setIsVisible(false)
          } else if (lastScrollY.current - currentScrollY > 5) {
            // Scrolling up - show navbar
            console.log("[v0] Showing navbar - scrolling up")
            setIsVisible(true)
          }
        } else {
          // Always show navbar when near top
          console.log("[v0] Showing navbar - near top")
          setIsVisible(true)
        }

        lastScrollY.current = currentScrollY
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("scroll", controlNavbar, { passive: true })
      console.log("[v0] Scroll listener added")

      return () => {
        window.removeEventListener("scroll", controlNavbar)
        clearTimeout(timer)
        console.log("[v0] Scroll listener removed")
      }
    }

    return () => clearTimeout(timer)
  }, []) // Removed lastScrollY dependency to prevent infinite re-renders

  const scrollToTop = () => {
    console.log("[v0] Scrolling to top")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const scrollToSection = (href: string) => {
    if (href.startsWith("/")) {
      return
    }

    console.log("[v0] Attempting to scroll to:", href)
    const element = document.querySelector(href)
    if (element) {
      console.log("[v0] Found element:", element)

      const rect = element.getBoundingClientRect()
      const currentScrollY = window.pageYOffset || document.documentElement.scrollTop
      const elementAbsoluteTop = rect.top + currentScrollY
      const navbarHeight = 100
      const targetPosition = Math.max(0, elementAbsoluteTop - navbarHeight)

      console.log("[v0] Element rect.top:", rect.top)
      console.log("[v0] Current scroll position:", currentScrollY)
      console.log("[v0] Element absolute top:", elementAbsoluteTop)
      console.log("[v0] Target scroll position:", targetPosition)

      window.scrollTo({
        top: targetPosition,
        behavior: "smooth",
      })
    } else {
      console.log("[v0] Element not found for:", href)
    }
    setIsOpen(false)
  }

  return (
    <>
      <nav
        className={`fixed top-4 md:top-8 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 ${
          isVisible ? "translate-y-0 opacity-100" : "-translate-y-20 md:-translate-y-24 opacity-0"
        } ${hasLoaded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        style={{
          transition: hasLoaded ? "all 0.5s ease-out" : "opacity 0.8s ease-out, transform 0.8s ease-out",
        }}
      >
        {/* Main Navigation */}
        <div className="w-[94vw] max-w-sm md:max-w-6xl mx-auto">
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-4 py-3 md:px-6 md:py-2">
            <div className="flex items-center justify-between">
              {/* Logo */}
              <Link
                href="/"
                className="flex items-center hover:scale-105 transition-transform duration-200 cursor-pointer"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center">
                  <Image
                    src="/images/cliste-logo.png"
                    alt="Cliste"
                    width={40}
                    height={40}
                    className="w-full h-full object-contain"
                  />
                </div>
              </Link>

              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center space-x-8">
                {navigation.map((item) =>
                  item.href.startsWith("/") ? (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="text-white/80 hover:text-white hover:scale-105 transition-all duration-200 font-medium cursor-pointer"
                    >
                      {item.name}
                    </Link>
                  ) : (
                    <button
                      key={item.name}
                      onClick={() => scrollToSection(item.href)}
                      className="text-white/80 hover:text-white hover:scale-105 transition-all duration-200 font-medium cursor-pointer"
                    >
                      {item.name}
                    </button>
                  ),
                )}
              </div>

              {/* Desktop CTA Buttons */}
              <div className="hidden md:flex items-center gap-2">
                {authed ? (
                  <a
                    href="/dashboard"
                    className="relative bg-white hover:bg-gray-50 text-black font-medium px-6 py-2 rounded-full flex items-center transition-all duration-300 hover:scale-105 hover:shadow-lg cursor-pointer group"
                  >
                    <span className="mr-2">Dashboard</span>
                    <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </a>
                ) : (
                  <>
                    <a
                      href="/auth"
                      className="rounded-full px-5 py-2 text-sm font-medium text-white/90 transition-all duration-300 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      Entrar
                    </a>
                    <a
                      href="/contato?assunto=acesso"
                      className="relative bg-white hover:bg-gray-50 text-black font-medium px-6 py-2 rounded-full flex items-center transition-all duration-300 hover:scale-105 hover:shadow-lg cursor-pointer group"
                    >
                      <span className="mr-2">Peça acesso</span>
                      <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                    </a>
                  </>
                )}
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="md:hidden text-white hover:scale-110 transition-transform duration-200 cursor-pointer"
              >
                <div className="relative w-6 h-6">
                  <Menu
                    size={24}
                    className={`absolute inset-0 transition-all duration-300 ${
                      isOpen ? "opacity-0 rotate-180 scale-75" : "opacity-100 rotate-0 scale-100"
                    }`}
                  />
                  <X
                    size={24}
                    className={`absolute inset-0 transition-all duration-300 ${
                      isOpen ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-180 scale-75"
                    }`}
                  />
                </div>
              </button>
            </div>
          </div>
        </div>

      </nav>

      {/* menu mobile FULL-SCREEN via PORTAL (escapa do <nav> com transform → cobre a tela toda) */}
      {mounted && isOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex min-h-dvh w-full flex-col bg-neutral-950 px-6 py-5 md:hidden">
          <div className="flex items-center justify-between">
            <Link href="/" onClick={() => setIsOpen(false)} className="flex items-center">
              <span className="grid size-11 place-items-center">
                <Image src="/images/cliste-logo.png" alt="Cliste" width={44} height={44} className="h-full w-full object-contain" />
              </span>
            </Link>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Fechar menu"
              className="grid size-12 place-items-center rounded-full text-white transition-colors hover:bg-white/10"
            >
              <X size={32} strokeWidth={2.5} />
            </button>
          </div>
          <div className="flex flex-1 flex-col justify-between pb-8 pt-12">
            <div className="flex flex-col gap-7">
              {navigation.map((item) =>
                item.href.startsWith("/") ? (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="text-4xl font-semibold leading-none text-white transition-opacity hover:opacity-70"
                  >
                    {item.name}
                  </Link>
                ) : (
                  <button
                    key={item.name}
                    onClick={() => { setIsOpen(false); scrollToSection(item.href) }}
                    className="text-left text-4xl font-semibold leading-none text-white transition-opacity hover:opacity-70"
                  >
                    {item.name}
                  </button>
                ),
              )}
            </div>
            <button
              onClick={() => { setIsOpen(false); scrollToSection("#contact") }}
              className="flex h-16 items-center justify-center gap-2 rounded-full bg-white text-xl font-semibold text-black transition-transform hover:scale-[1.02]"
            >
              Get Started
              <ArrowRight size={20} />
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
