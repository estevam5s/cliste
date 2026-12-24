"use client";
import { useEffect, useMemo, useState } from "react";
import { Inbox, Mail, MessageSquareText, ShieldAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Page, PageHeader, Stat, Chip, Empty, Skeleton, Seg, idx } from "@/components/dash/ui";

const waOrMail = (f: { email: string | null }) => `mailto:${f.email}?subject=${encodeURIComponent("Cliste: sua mensagem")}`;

type F = { id: number; name: string | null; email: string | null; type: string; message: string; page: string | null; created_at: string };

// Mensagens do formulário de contato chegam como type "outro" com o assunto na URL da página.
const subjectOf = (f: F) => {
  const m = /assunto=([a-z]+)/.exec(f.page || "");
  if (m) return m[1];
  return f.type;
};
const LABEL: Record<string, { label: string; color: string }> = {
  acesso: { label: "Pedido de acesso", color: "#cbd5e1" },
  enterprise: { label: "Enterprise", color: "#4ade80" },
  suporte: { label: "Suporte", color: "#60a5fa" },
  sugestao: { label: "Sugestão", color: "#60a5fa" },
  elogio: { label: "Elogio", color: "#4ade80" },
  critica: { label: "Crítica", color: "#fbbf24" },
  bug: { label: "Problema", color: "#f87171" },
  outro: { label: "Outro", color: "#64748b" },
};
const lab = (k: string) => LABEL[k] || LABEL.outro;

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<F[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [filter, setFilter] = useState("todos");

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setState("denied"); return; }
      const res = await fetch("/api/admin/feedback", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
      if (!res.ok) { setState("denied"); return; }
      const json = await res.json();
      setItems(json.items || []); setState("ok");
    })();
  }, []);

  const counts = useMemo(() => items.reduce<Record<string, number>>((a, f) => { const k = subjectOf(f); a[k] = (a[k] ?? 0) + 1; return a; }, {}), [items]);
  const list = items.filter((f) => filter === "todos" || subjectOf(f) === filter);
  const week = items.filter((f) => Date.now() - new Date(f.created_at).getTime() < 7 * 864e5).length;

  if (state === "denied") return <Page><div className="grid min-h-[60vh] place-items-center"><Empty icon={ShieldAlert} title="Acesso restrito ao administrador" /></div></Page>;

  return (
    <Page>
      <PageHeader eyebrow="Administração" title="Contatos e feedbacks" description="Pedidos de acesso, interesse no Enterprise, suporte e opiniões enviadas pelo site." />
      {state === "loading" ? <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div> : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat i={0} label="Mensagens" value={items.length} icon={Inbox} />
            <Stat i={1} label="Pedidos de acesso" value={counts.acesso || 0} icon={Mail} color="#cbd5e1" />
            <Stat i={2} label="Últimos 7 dias" value={week} icon={MessageSquareText} color="#4ade80" />
          </div>
          <div className="my-6 overflow-x-auto">
            <Seg value={filter} onChange={setFilter} options={[{ value: "todos", label: `Todos · ${items.length}` }, ...Object.keys(counts).map((k) => ({ value: k, label: `${lab(k).label} · ${counts[k]}` }))]} />
          </div>
          {list.length === 0 ? <section className="sx-panel"><Empty icon={Inbox} title="Nenhuma mensagem aqui" text="Quando alguém escrever pelo site, a mensagem aparece nesta lista." /></section> : (
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {list.map((f, i) => {
                const l = lab(subjectOf(f));
                return (
                  <article key={f.id} className="sx-panel sx-rise flex flex-col p-5" style={idx(i)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip color={l.color} dot>{l.label}</Chip>
                      <span className="ml-auto text-xs text-muted-foreground">{new Date(f.created_at).toLocaleString("pt-BR")}</span>
                    </div>
                    <p className="mt-3 font-[620]">{f.name || "Anônimo"}</p>
                    {f.email && <p className="text-xs text-muted-foreground">{f.email}</p>}
                    <p className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-[#cbd5e1]">{f.message}</p>
                    {f.email && <a href={waOrMail(f)} className="sx-btn sx-btn-ghost mt-4 self-start"><Mail className="size-4" /> Responder</a>}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </Page>
  );
}
