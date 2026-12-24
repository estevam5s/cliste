"use client";

// Cloudflare Turnstile com renderização explícita. O modo automático (div.cf-turnstile)
// só procura o elemento quando o script carrega; em navegação client-side do Next o
// widget nem aparece ou fica preso em erro. Aqui o widget é criado/destruído junto do componente.

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/turnstile-client";

type TS = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
  getResponse: (id?: string) => string | undefined;
};
declare global { interface Window { turnstile?: TS; __tsReady?: Promise<void> } }

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (window.__tsReady) return window.__tsReady;
  window.__tsReady = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { window.__tsReady = undefined; reject(new Error("turnstile")); };
    document.head.appendChild(s);
  });
  return window.__tsReady;
}

export type TurnstileHandle = { token: () => string | null; reset: () => void };

export const Turnstile = forwardRef<TurnstileHandle, { onToken?: (t: string | null) => void }>(function Turnstile({ onToken }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const tok = useRef<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error" | "ok">("loading");

  useImperativeHandle(ref, () => ({
    token: () => tok.current,
    reset: () => { tok.current = null; onToken?.(null); if (id.current) window.turnstile?.reset(id.current); },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let alive = true;
    loadScript().then(() => {
      if (!alive || !box.current || !window.turnstile) return;
      id.current = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: "dark",
        language: "pt-br",
        size: "flexible",
        appearance: "always",
        "retry": "auto",
        "refresh-expired": "auto",
        callback: (t: string) => { tok.current = t; onToken?.(t); setState("ok"); },
        "expired-callback": () => { tok.current = null; onToken?.(null); },
        "error-callback": () => { tok.current = null; onToken?.(null); setState("error"); return true; },
      });
      setState("ready");
    }).catch(() => alive && setState("error"));
    return () => { alive = false; if (id.current) { try { window.turnstile?.remove(id.current); } catch { /* noop */ } id.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div>
      <div ref={box} className="min-h-[65px] w-full" />
      {state === "error" && (
        <p className="mt-1.5 text-xs text-[#f6c48f]">
          A verificação anti-robô não carregou. Desative bloqueadores de anúncio para este site e{" "}
          <button type="button" className="underline" onClick={() => { if (id.current) window.turnstile?.reset(id.current); setState("ready"); }}>tente de novo</button>.
        </p>
      )}
    </div>
  );
});
