"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, CalendarDays, Wallet, MessageCircle, Contact, MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LogoMark } from "@/components/brand/logo";
import { Turnstile, type TurnstileHandle } from "@/components/auth/turnstile";
import { TURNSTILE_SITE_KEY } from "@/lib/turnstile-client";
import { destinoSeguro } from "@/lib/destino";

const PHOTOS = [
  "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1600&q=80",
  "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1600&q=80",
];
const FACTS = [
  { icon: CalendarDays, t: "Agenda por cadeira", d: "Cada barbeiro com a sua coluna, sem horário encavalado." },
  { icon: Wallet, t: "Caixa e comissão", d: "Pix, dinheiro e cartão separados. Comissão calculada sozinha." },
  { icon: MessageCircle, t: "WhatsApp em um clique", d: "Confirmação, lembrete e chamada de volta para quem sumiu." },
  { icon: Contact, t: "Ficha do cliente", d: "Histórico de cortes, frequência e quanto cada um já gastou." },
];

export default function AuthPage() {
  return <Suspense fallback={null}><Login /></Suspense>;
}

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = destinoSeguro(params.get("next"), "/dashboard");
  const [mode, setMode] = useState<"login" | "reset" | "sent">("login");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState(0);
  const ts = useRef<TurnstileHandle>(null);

  useEffect(() => { const t = setInterval(() => setPhoto((i) => (i + 1) % PHOTOS.length), 7000); return () => clearInterval(t); }, []);

  const human = async () => {
    if (!TURNSTILE_SITE_KEY) return true;
    const token = ts.current?.token();
    if (!token) { setError("Confirme a verificação anti-robô logo acima do botão."); return false; }
    const ok = await fetch("/api/auth/turnstile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).then((r) => r.ok).catch(() => false);
    ts.current?.reset();
    if (!ok) setError("A verificação anti-robô expirou. Marque de novo e tente outra vez.");
    return ok;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Digite um e-mail válido.");
    if (mode === "login" && !pass) return setError("Digite sua senha.");
    setLoading(true);
    try {
      if (!(await human())) return;
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset` });
        if (error) return setError("Não foi possível enviar agora. Tente em alguns minutos.");
        setMode("sent");
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass });
      if (error) return setError(error.message.toLowerCase().includes("confirm") ? "Confirme seu e-mail antes de entrar." : "E-mail ou senha incorretos.");
      router.replace(next.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } finally { setLoading(false); }
  };

  const input = "h-12 w-full rounded-xl bg-[#14110d] px-4 text-[0.95rem] text-[#F3EAD8] outline-none ring-1 ring-[rgba(243,234,216,.12)] transition placeholder:text-[#6f675b] focus:ring-2 focus:ring-[#F2762E]";

  return (
    <div className="flex min-h-[100dvh] w-full bg-[#0f0d0b] text-[#F3EAD8]">
      <style>{`
        @keyframes lg-in{from{opacity:0;transform:translateY(16px);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}
        @keyframes lg-zoom{from{transform:scale(1.08)}to{transform:scale(1)}}
        .lg-in{opacity:0;animation:lg-in .8s cubic-bezier(.2,.7,.2,1) forwards}
        .lg-zoom{animation:lg-zoom 9s ease-out both}
        @media (prefers-reduced-motion:reduce){.lg-in,.lg-zoom{animation:none;opacity:1}}
      `}</style>

      <section className="relative flex flex-1 flex-col px-6 py-6 sm:px-10">
        <div className="lg-in flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Cliste">
            <LogoMark size={36} variant="tile" />
            <span className="text-xl font-[720] tracking-[-0.03em]">cliste</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#b5ab9b] ring-1 ring-[rgba(243,234,216,.12)] transition hover:text-[#F3EAD8]">
            <ArrowLeft className="size-3.5" /> Voltar ao site
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          {mode === "sent" ? (
            <div className="lg-in text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#F2762E]/15 text-[#F2762E]"><MailCheck className="size-6" /></span>
              <h1 className="mt-5 text-3xl font-[700] tracking-[-0.03em]">Confira seu e-mail</h1>
              <p className="mt-2 text-[#a39a8b]">Se existir uma conta com <b className="text-[#F3EAD8]">{email}</b>, você recebe um link para criar uma senha nova.</p>
              <button onClick={() => { setMode("login"); setError(""); }} className="mt-8 text-sm font-semibold text-[#F2762E] hover:underline">Voltar para o login</button>
            </div>
          ) : (
            <>
              <p className="lg-in text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#F2762E]" style={{ animationDelay: ".05s" }}>Painel da barbearia</p>
              <h1 className="lg-in mt-2 text-[2.2rem] font-[700] leading-[1.1] tracking-[-0.035em]" style={{ animationDelay: ".1s" }}>
                {mode === "login" ? "Entre para abrir a agenda de hoje" : "Vamos criar uma senha nova"}
              </h1>
              <p className="lg-in mt-3 text-[#a39a8b]" style={{ animationDelay: ".15s" }}>
                {mode === "login" ? "Use o e-mail e a senha da sua conta Cliste." : "Informe o e-mail da conta. Mandamos um link que vale por 1 hora."}
              </p>

              <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
                <label className="lg-in block" style={{ animationDelay: ".2s" }}>
                  <span className="mb-1.5 block text-xs font-semibold text-[#a39a8b]">E-mail</span>
                  <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@suabarbearia.com.br" className={input} autoFocus />
                </label>
                {mode === "login" && (
                  <label className="lg-in block" style={{ animationDelay: ".25s" }}>
                    <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#a39a8b]">
                      Senha
                      <button type="button" onClick={() => { setMode("reset"); setError(""); }} className="font-semibold text-[#F2762E] hover:underline">Esqueci a senha</button>
                    </span>
                    <span className="relative block">
                      <input type={show ? "text" : "password"} autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Sua senha" className={`${input} pr-12`} />
                      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Esconder senha" : "Mostrar senha"} className="absolute inset-y-0 right-3 grid place-items-center text-[#8a8174] hover:text-[#F3EAD8]">
                        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                      </button>
                    </span>
                  </label>
                )}

                <div className="lg-in" style={{ animationDelay: ".3s" }}><Turnstile ref={ts} /></div>

                {error && <p role="alert" className="rounded-xl bg-[#f0524f]/10 px-3.5 py-2.5 text-sm text-[#ff9b97] ring-1 ring-[#f0524f]/30">{error}</p>}

                <button type="submit" disabled={loading}
                  className="lg-in flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F2762E] text-[0.95rem] font-[650] text-[#1a1007] shadow-[0_14px_30px_-14px_rgba(242,118,46,.9)] transition hover:bg-[#f5864a] active:scale-[.99] disabled:opacity-60"
                  style={{ animationDelay: ".35s" }}>
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  {mode === "login" ? "Entrar" : "Enviar link"}
                </button>
                {mode === "reset" && <button type="button" onClick={() => { setMode("login"); setError(""); }} className="w-full text-center text-sm text-[#a39a8b] hover:text-[#F3EAD8]">Lembrei a senha</button>}
              </form>

              <p className="lg-in mt-8 text-center text-sm text-[#8a8174]" style={{ animationDelay: ".4s" }}>
                Ainda não usa o Cliste? <Link href="/contato?assunto=acesso" className="font-semibold text-[#F3EAD8] hover:underline">Peça acesso para sua barbearia</Link>
              </p>
            </>
          )}
        </div>
        <p className="text-center text-xs text-[#6f675b]">
          Protegido por Cloudflare Turnstile · <Link href="/legal/privacidade" className="hover:underline">Privacidade</Link> · <Link href="/legal/termos" className="hover:underline">Termos</Link>
        </p>
      </section>

      <section className="relative hidden flex-1 p-3 lg:block">
        <div className="relative h-full overflow-hidden rounded-[28px] bg-[#1a1510]">
          {PHOTOS.map((src, i) => (
            <div key={src} className="lg-zoom absolute inset-0 bg-cover bg-center transition-opacity duration-[1500ms]" style={{ backgroundImage: `url(${src})`, opacity: photo === i ? 1 : 0 }} aria-hidden />
          ))}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,13,11,.35)_0%,rgba(15,13,11,.55)_45%,rgba(15,13,11,.94)_100%)]" />
          <div className="absolute inset-x-8 bottom-8">
            <p className="lg-in max-w-md text-[1.9rem] font-[700] leading-[1.15] tracking-[-0.03em]" style={{ animationDelay: ".3s" }}>
              O sistema da barbearia, do primeiro horário ao fechamento do caixa.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              {FACTS.map((f, i) => (
                <div key={f.t} className="lg-in rounded-2xl bg-black/35 p-4 ring-1 ring-white/10 backdrop-blur-md" style={{ animationDelay: `${0.45 + i * 0.1}s` }}>
                  <f.icon className="size-5 text-[#F2762E]" />
                  <p className="mt-2 text-sm font-[650]">{f.t}</p>
                  <p className="mt-0.5 text-xs leading-snug text-[#cfc6b6]">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
