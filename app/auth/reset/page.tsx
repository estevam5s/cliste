"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, KeyRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LogoMark } from "@/components/brand/logo";

export default function ResetPage() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) await supabase.auth.exchangeCodeForSession(code).catch(() => null);
      const { data } = await supabase.auth.getSession();
      setReady(!!data.session);
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (a.length < 8 || !/[A-Za-z]/.test(a) || !/\d/.test(a)) return setError("Use 8 ou mais caracteres, com letras e números.");
    if (a !== b) return setError("As senhas não conferem.");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: a });
    setLoading(false);
    if (error) return setError("Não foi possível salvar a senha. Peça um novo link.");
    router.replace("/dashboard");
  };

  const input = "h-12 w-full rounded-xl bg-[#14110d] px-4 text-[#F3EAD8] outline-none ring-1 ring-[rgba(243,234,216,.12)] focus:ring-2 focus:ring-[#F2762E]";
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#0f0d0b] px-6 text-[#F3EAD8]">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-10 flex items-center justify-center gap-2.5"><LogoMark size={36} variant="tile" /><span className="text-xl font-[720] tracking-[-0.03em]">cliste</span></Link>
        {ready === null ? <div className="grid place-items-center"><Loader2 className="size-6 animate-spin text-[#a39a8b]" /></div>
          : !ready ? (
            <div className="text-center">
              <h1 className="text-2xl font-[700]">Link inválido ou expirado</h1>
              <p className="mt-2 text-[#a39a8b]">Peça um novo link na tela de login.</p>
              <Link href="/auth" className="mt-6 inline-block font-semibold text-[#F2762E] hover:underline">Ir para o login</Link>
            </div>
          ) : (
            <form onSubmit={save} className="space-y-4">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#F2762E]/15 text-[#F2762E]"><KeyRound className="size-5" /></span>
              <h1 className="text-center text-2xl font-[700]">Crie sua nova senha</h1>
              <input type="password" autoComplete="new-password" placeholder="Nova senha" className={input} value={a} onChange={(e) => setA(e.target.value)} autoFocus />
              <input type="password" autoComplete="new-password" placeholder="Repita a senha" className={input} value={b} onChange={(e) => setB(e.target.value)} />
              {error && <p role="alert" className="text-sm text-[#ff9b97]">{error}</p>}
              <button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F2762E] font-[650] text-[#1a1007] hover:bg-[#f5864a] disabled:opacity-60">
                {loading && <Loader2 className="size-4 animate-spin" />} Salvar e entrar
              </button>
            </form>
          )}
      </div>
    </div>
  );
}
