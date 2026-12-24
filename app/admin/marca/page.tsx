"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, ShieldAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Page, PageHeader, Panel, Field, SaveButton, Skeleton, Empty } from "@/components/dash/ui";

const LOGOS: { key: string; label: string; hint: string }[] = [
  { key: "logo_site_px", label: "Logo do site", hint: "Cabeçalho / navbar" },
  { key: "logo_login_px", label: "Logo de login/registro", hint: "Telas de acesso" },
  { key: "logo_dashboard_px", label: "Logo do dashboard", hint: "Painel do usuário" },
  { key: "logo_admin_px", label: "Logo do admin", hint: "Painel administrativo" },
  { key: "logo_stripe_px", label: "Logo dos produtos Stripe", hint: "Checkout / faturas" },
  { key: "favicon_px", label: "Favicon", hint: "Ícone ao lado da URL" },
];
const INFO: { key: string; label: string; ph: string }[] = [
  { key: "company_name", label: "Nome da empresa", ph: "Cliste Tecnologia" },
  { key: "company_email", label: "E-mail de contato", ph: "contato@empresa.com" },
  { key: "company_phone", label: "Telefone", ph: "(00) 00000-0000" },
  { key: "company_address", label: "Endereço", ph: "Rua, nº, cidade/UF" },
  { key: "company_cnpj", label: "CNPJ", ph: "00.000.000/0001-00" },
];

export default function AdminMarcaPage() {
  const [form, setForm] = useState<Record<string, any>>({});
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setState("denied"); return; }
      const res = await fetch("/api/admin/brand", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
      if (!res.ok) { setState("denied"); return; }
      const json = await res.json();
      setForm(json.settings || {}); setState("ok");
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/admin/brand", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token}`, "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    if (res.ok) toast.success("Marca salva"); else toast.error("Não foi possível salvar");
  };
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  if (state === "denied") return <Page><div className="grid min-h-[60vh] place-items-center"><Empty icon={ShieldAlert} title="Acesso restrito ao administrador" /></div></Page>;

  return (
    <Page>
      <PageHeader eyebrow="Administração" title="Marca" description="Tamanho das logos em cada lugar e os dados institucionais que aparecem no site."
        actions={<SaveButton saving={saving} onClick={save} disabled={state !== "ok"}><Save className="size-4" /> Salvar alterações</SaveButton>} />
      {state === "loading" ? <Skeleton className="h-72" /> : (
        <div className="grid gap-5 xl:grid-cols-2">
          <Panel title="Tamanho das logos" meta="Em pixels, de 8 a 512">
            <div className="grid gap-3 sm:grid-cols-2">
              {LOGOS.map((l) => (
                <label key={l.key} className="sx-raised flex items-center justify-between gap-3 p-4">
                  <span><span className="block text-[0.875rem] font-[600]">{l.label}</span><span className="text-xs text-muted-foreground">{l.hint}</span></span>
                  <input type="number" min={8} max={512} value={form[l.key] ?? ""} onChange={(e) => set(l.key, e.target.value)} className="sx-input w-20 text-right" />
                </label>
              ))}
            </div>
          </Panel>
          <Panel i={1} title="Dados institucionais" meta="Rodapé, termos e faturas">
            <div className="grid gap-4 sm:grid-cols-2">
              {INFO.map((i) => (
                <Field key={i.key} label={i.label} className={i.key === "company_address" ? "sm:col-span-2" : undefined}>
                  <input type="text" placeholder={i.ph} value={form[i.key] ?? ""} onChange={(e) => set(i.key, e.target.value)} className="sx-input" />
                </Field>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </Page>
  );
}
