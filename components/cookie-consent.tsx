"use client";

// Consentimento de cookies (LGPD art. 7º/8º): granular, registrado com data e versão,
// revogável a qualquer momento ("Preferências de cookies" no rodapé). Scripts de
// medição e marketing só carregam depois do aceite (ver <ConsentGate>).

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, ShieldCheck, BarChart3, Megaphone, X, Check } from "lucide-react";

const KEY = "cliste-cookie-consent";
const VERSION = 2;
export type Consent = { v: number; essential: true; analytics: boolean; marketing: boolean; at: string };
type Cat = "analytics" | "marketing";

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return c && c.v === VERSION ? c : null;
  } catch { return null; }
}
function writeConsent(c: Omit<Consent, "v" | "essential" | "at">) {
  const full: Consent = { v: VERSION, essential: true, at: new Date().toISOString(), ...c };
  try { localStorage.setItem(KEY, JSON.stringify(full)); } catch { /* modo privado */ }
  window.dispatchEvent(new CustomEvent("cliste-consent", { detail: full }));
  return full;
}
export function openCookiePreferences() { window.dispatchEvent(new Event("cliste-open-cookies")); }

/** Renderiza os filhos só com consentimento para a categoria. */
export function ConsentGate({ category, children }: { category: Cat; children: React.ReactNode }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const sync = () => setOk(!!readConsent()?.[category]);
    sync();
    window.addEventListener("cliste-consent", sync);
    return () => window.removeEventListener("cliste-consent", sync);
  }, [category]);
  return ok ? <>{children}</> : null;
}

const CATS: { id: "essential" | Cat; icon: typeof Cookie; title: string; text: string; locked?: boolean }[] = [
  { id: "essential", icon: ShieldCheck, title: "Essenciais", text: "Login, segurança (anti-robô) e esta escolha de cookies. Sem eles o site não funciona.", locked: true },
  { id: "analytics", icon: BarChart3, title: "Medição", text: "Contagem anônima de visitas e desempenho das páginas, para sabermos o que melhorar." },
  { id: "marketing", icon: Megaphone, title: "Marketing", text: "Medir campanhas de anúncio (Google). Não vendemos nem compartilhamos seus dados." },
];

export function CookieConsent() {
  const [show, setShow] = useState(false);
  const [prefs, setPrefs] = useState(false);
  const [sel, setSel] = useState({ analytics: false, marketing: false });

  useEffect(() => {
    const c = readConsent();
    if (!c) { const t = setTimeout(() => setShow(true), 900); return () => clearTimeout(t); }
    setSel({ analytics: c.analytics, marketing: c.marketing });
  }, []);
  useEffect(() => {
    const open = () => { const c = readConsent(); if (c) setSel({ analytics: c.analytics, marketing: c.marketing }); setPrefs(true); setShow(true); };
    window.addEventListener("cliste-open-cookies", open);
    return () => window.removeEventListener("cliste-open-cookies", open);
  }, []);

  const done = (c: { analytics: boolean; marketing: boolean }) => { writeConsent(c); setSel(c); setShow(false); setPrefs(false); };
  if (!show) return null;

  return (
    <>
      <style>{`@keyframes ck-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}@keyframes ck-fade{from{opacity:0}to{opacity:1}}.ck-up{animation:ck-up .45s cubic-bezier(.2,.7,.2,1) both}.ck-fade{animation:ck-fade .25s ease both}@media (prefers-reduced-motion:reduce){.ck-up,.ck-fade{animation:none}}`}</style>
      {prefs && <div className="ck-fade fixed inset-0 z-[9998] bg-black/60 backdrop-blur-[2px]" onClick={() => setPrefs(false)} />}
      <div role="dialog" aria-modal={prefs} aria-labelledby="ck-title"
        className={prefs ? "fixed inset-0 z-[9999] flex items-end justify-center p-3 sm:items-center sm:p-6 pointer-events-none" : "fixed inset-x-0 bottom-0 z-[9999] p-3 sm:p-5 pointer-events-none"}>
        <div className={`ck-up pointer-events-auto w-full overflow-hidden rounded-[22px] bg-[#17140f] text-[#F3EAD8] shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)] ring-1 ring-[rgba(243,234,216,.1)] ${prefs ? "max-w-lg" : "mx-auto max-w-4xl"}`}>
          {!prefs ? (
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6">
              <span className="hidden size-11 shrink-0 place-items-center rounded-full bg-[#F2762E]/15 text-[#F2762E] sm:grid"><Cookie className="size-5" /></span>
              <div className="flex-1 text-sm leading-relaxed text-[#cfc6b6]">
                <p id="ck-title" className="font-[650] text-[#F3EAD8]">Cookies, do jeito que você escolher</p>
                <p className="mt-0.5">Usamos cookies essenciais para o login funcionar. Medição e marketing só entram se você permitir. Detalhes na <Link href="/legal/privacidade" className="font-medium text-[#F2762E] underline-offset-2 hover:underline">Política de Privacidade</Link>.</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button onClick={() => setPrefs(true)} className="h-10 rounded-full px-4 text-sm font-[600] text-[#cfc6b6] ring-1 ring-[rgba(243,234,216,.15)] transition hover:bg-white/5 hover:text-[#F3EAD8]">Personalizar</button>
                <button onClick={() => done({ analytics: false, marketing: false })} className="h-10 rounded-full px-4 text-sm font-[600] text-[#F3EAD8] ring-1 ring-[rgba(243,234,216,.15)] transition hover:bg-white/5">Recusar opcionais</button>
                <button onClick={() => done({ analytics: true, marketing: true })} className="h-10 rounded-full bg-[#F2762E] px-5 text-sm font-[650] text-[#1a1007] transition hover:bg-[#f5864a]">Aceitar todos</button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-start justify-between gap-4 px-6 pt-5">
                <div>
                  <p id="ck-title" className="text-lg font-[700] tracking-[-0.02em]">Preferências de cookies</p>
                  <p className="mt-0.5 text-sm text-[#a39a8b]">Você pode mudar isso quando quiser no rodapé do site.</p>
                </div>
                <button onClick={() => setPrefs(false)} aria-label="Fechar" className="grid size-8 place-items-center rounded-full text-[#a39a8b] hover:bg-white/5 hover:text-[#F3EAD8]"><X className="size-4" /></button>
              </div>
              <ul className="space-y-2 px-6 py-5">
                {CATS.map((c) => {
                  const on = c.locked ? true : sel[c.id as Cat];
                  return (
                    <li key={c.id} className="flex items-start gap-3 rounded-2xl bg-[#120f0c] p-4 ring-1 ring-[rgba(243,234,216,.07)]">
                      <c.icon className="mt-0.5 size-5 shrink-0 text-[#F2762E]" />
                      <div className="min-w-0 flex-1"><p className="text-sm font-[650]">{c.title}</p><p className="mt-0.5 text-xs leading-relaxed text-[#a39a8b]">{c.text}</p></div>
                      {c.locked ? <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#aeec46]"><Check className="size-3.5" /> Sempre ativo</span> : (
                        <button role="switch" aria-checked={on} aria-label={c.title} onClick={() => setSel((s) => ({ ...s, [c.id]: !s[c.id as Cat] }))}
                          className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-[#F2762E]" : "bg-[#3a332a]"}`}>
                          <span className={`absolute left-0 top-0.5 size-5 rounded-full bg-[#F3EAD8] shadow transition-transform ${on ? "translate-x-[22px]" : "translate-x-0.5"}`} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap justify-end gap-2 border-t border-[rgba(243,234,216,.08)] px-6 py-4">
                <button onClick={() => done({ analytics: false, marketing: false })} className="h-10 rounded-full px-4 text-sm font-[600] ring-1 ring-[rgba(243,234,216,.15)] hover:bg-white/5">Só essenciais</button>
                <button onClick={() => done(sel)} className="h-10 rounded-full bg-[#F2762E] px-5 text-sm font-[650] text-[#1a1007] hover:bg-[#f5864a]">Salvar escolhas</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
