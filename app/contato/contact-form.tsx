"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2 } from "lucide-react";

const SUBJECTS: Record<string, string> = { acesso: "Quero usar o Cliste", enterprise: "Enterprise (várias unidades)", suporte: "Suporte", outro: "Outro assunto" };

export function ContactForm() {
  const params = useSearchParams();
  const initial = params.get("assunto") || "acesso";
  const [f, setF] = useState({ assunto: SUBJECTS[initial] ? initial : "acesso", name: "", email: "", whatsapp: "", shop: "", city: "", chairs: "2", message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "ok">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (f.website) return; // honeypot
    if (f.name.trim().length < 2) return setError("Informe seu nome.");
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setError("Informe um e-mail válido.");
    if (f.assunto !== "suporte" && !f.shop.trim()) return setError("Informe o nome da barbearia.");
    setState("sending");
    const message = [
      `Assunto: ${SUBJECTS[f.assunto]}`,
      f.shop && `Barbearia: ${f.shop}`, f.city && `Cidade: ${f.city}`, f.assunto !== "suporte" && `Cadeiras: ${f.chairs}`,
      f.whatsapp && `WhatsApp: ${f.whatsapp}`, "", f.message || "(sem mensagem)",
    ].filter((x) => x !== false && x !== undefined && x !== null).join("\n");
    const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.name, email: f.email, type: "outro", message, page: `/contato?assunto=${f.assunto}` }) }).catch(() => null);
    if (!r || !r.ok) { setState("idle"); return setError("Não foi possível enviar agora. Tente de novo em instantes."); }
    setState("ok");
  };

  const input = "h-11 w-full rounded-xl bg-[#14110d] px-4 text-sm text-[#F3EAD8] outline-none ring-1 ring-[rgba(243,234,216,.12)] transition placeholder:text-[#6f675b] focus:ring-2 focus:ring-[#F2762E]";
  const label = "mb-1.5 block text-xs font-semibold text-[#a39a8b]";

  if (state === "ok") return (
    <div className="grid place-items-center rounded-[22px] bg-[#17140f] p-10 text-center ring-1 ring-[rgba(243,234,216,.08)]">
      <CheckCircle2 className="size-10 text-[#aeec46]" />
      <h2 className="mt-4 text-2xl font-[700]">Recebemos sua mensagem</h2>
      <p className="mt-2 max-w-sm text-[#b5ab9b]">Em até 1 dia útil alguém da equipe fala com você em {f.whatsapp || f.email}.</p>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4 rounded-[22px] bg-[#17140f] p-6 ring-1 ring-[rgba(243,234,216,.08)] sm:p-8" noValidate>
      <div className="flex flex-wrap gap-2">
        {Object.entries(SUBJECTS).map(([k, v]) => (
          <button type="button" key={k} onClick={() => set("assunto", k)} className={`rounded-full px-3.5 py-1.5 text-xs font-[650] transition ${f.assunto === k ? "bg-[#F2762E] text-[#1a1007]" : "text-[#b5ab9b] ring-1 ring-[rgba(243,234,216,.14)] hover:text-[#F3EAD8]"}`}>{v}</button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className={label}>Seu nome</span><input className={input} value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></label>
        <label><span className={label}>E-mail</span><input type="email" className={input} value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></label>
        <label><span className={label}>WhatsApp</span><input className={input} inputMode="tel" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="(11) 98765-4321" /></label>
        {f.assunto !== "suporte" && <label><span className={label}>Nome da barbearia</span><input className={input} value={f.shop} onChange={(e) => set("shop", e.target.value)} /></label>}
        {f.assunto !== "suporte" && <label><span className={label}>Cidade</span><input className={input} value={f.city} onChange={(e) => set("city", e.target.value)} /></label>}
        {f.assunto !== "suporte" && (
          <label><span className={label}>Quantas cadeiras?</span>
            <select className={input} value={f.chairs} onChange={(e) => set("chairs", e.target.value)}>{["1", "2", "3", "4 a 6", "7 ou mais", "Várias unidades"].map((c) => <option key={c}>{c}</option>)}</select>
          </label>
        )}
      </div>
      <label className="block"><span className={label}>Mensagem</span><textarea rows={4} className={`${input} h-auto py-3`} value={f.message} onChange={(e) => set("message", e.target.value)} placeholder="Como funciona a barbearia hoje? Usa caderno, outro sistema, WhatsApp?" /></label>
      <input tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={(e) => set("website", e.target.value)} aria-hidden />
      {error && <p role="alert" className="text-sm text-[#ff9b97]">{error}</p>}
      <button disabled={state === "sending"} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F2762E] font-[650] text-[#1a1007] transition hover:bg-[#f5864a] disabled:opacity-60">
        {state === "sending" && <Loader2 className="size-4 animate-spin" />} Enviar
      </button>
      <p className="text-center text-xs text-[#6f675b]">Usamos seus dados só para responder este contato (LGPD).</p>
    </form>
  );
}
