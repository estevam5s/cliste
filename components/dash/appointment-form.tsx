"use client";

import * as React from "react";
import toast from "react-hot-toast";
import { AlertTriangle, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  type Appointment, type ApptStatus, type BarberData, type PayMethod, PAY, STATUS,
  brl, joinNotes, toLocalInput, onlyDigits, waLink, fillTemplate, loadSettings,
} from "@/lib/barber";
import { Field, Modal, SaveButton, cx, useConfirm } from "@/components/dash/ui";

type Form = {
  id?: string; name: string; phone: string; email: string; when: string; service_id: string; professional_id: string;
  value: string; duration: string; status: ApptStatus; payment: PayMethod | ""; note: string;
};

const blank = (when?: Date): Form => {
  const d = when || (() => { const x = new Date(); x.setMinutes(x.getMinutes() < 30 ? 30 : 60, 0, 0); return x; })();
  return { name: "", phone: "", email: "", when: toLocalInput(d.toISOString()), service_id: "", professional_id: "", value: "", duration: "30", status: "agendado", payment: "", note: "" };
};

export function useAppointmentEditor(data: BarberData) {
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<Form>(blank());
  const [saving, setSaving] = React.useState(false);
  const confirm = useConfirm();

  const openNew = (preset?: Partial<Form> & { at?: Date }) => {
    const f = blank(preset?.at);
    setForm({ ...f, ...preset });
    setOpen(true);
  };
  const openEdit = (a: Appointment) => {
    setForm({
      id: a.id, name: a.name || "", phone: a.phone || "", email: a.email || "", when: toLocalInput(a.scheduled_at),
      service_id: a.meta.service_id || "", professional_id: a.meta.professional_id || "",
      value: a.value != null ? String(a.value) : "", duration: String(a.meta.duration || 30), status: a.status,
      payment: a.meta.payment || "", note: a.note || "",
    });
    setOpen(true);
  };

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const pickService = (id: string) => {
    const s = data.services.find((x) => x.id === id);
    set({ service_id: id, ...(s ? { value: String(s.price), duration: String(s.duration_minutes) } : {}) });
  };

  // conflito: mesmo barbeiro, horários sobrepostos, agendamento não cancelado
  const conflict = React.useMemo(() => {
    if (!form.when || !form.professional_id) return null;
    const start = new Date(form.when).getTime();
    const end = start + (Number(form.duration) || 30) * 60000;
    return data.appointments.find((a) => {
      if (a.id === form.id || a.meta.professional_id !== form.professional_id || !a.scheduled_at) return false;
      if (a.status === "cancelado" || a.status === "faltou") return false;
      const s = new Date(a.scheduled_at).getTime();
      const e = s + (a.meta.duration || 30) * 60000;
      return start < e && s < end;
    }) || null;
  }, [form, data.appointments]);

  // cliente existente com o mesmo telefone
  const known = React.useMemo(() => {
    const d = onlyDigits(form.phone);
    if (d.length < 8) return null;
    return data.clients.find((c) => onlyDigits(c.phone).endsWith(d.slice(-8))) || null;
  }, [form.phone, data.clients]);

  const save = async () => {
    if (!form.name.trim()) return toast.error("Informe o nome do cliente.");
    if (!form.when) return toast.error("Escolha data e horário.");
    if (form.status === "concluido" && !form.payment) return toast.error("Informe a forma de pagamento para concluir.");
    setSaving(true);
    const svc = data.services.find((s) => s.id === form.service_id);
    const pro = data.professionals.find((p) => p.id === form.professional_id);
    let clientId = known?.id;
    // cria o cliente na base se ainda não existir
    if (!clientId && data.userId && (onlyDigits(form.phone).length >= 8 || form.email)) {
      const { data: c } = await supabase.from("leads").insert({ user_id: data.userId, name: form.name.trim(), phone: form.phone || null, email: form.email || null, status: "novo", source: "agenda" }).select("id").single();
      clientId = c?.id;
    }
    const payload = {
      user_id: data.userId,
      name: form.name.trim(),
      phone: form.phone || null,
      email: form.email || null,
      scheduled_at: new Date(form.when).toISOString(),
      value: form.value === "" ? null : Number(form.value),
      status: form.status,
      notes: joinNotes(form.note, {
        service_id: svc?.id, service: svc?.name, professional_id: pro?.id, professional: pro?.name,
        duration: Number(form.duration) || 30, payment: (form.payment || undefined) as PayMethod | undefined, client_id: clientId,
      }),
    };
    const res = form.id
      ? await supabase.from("appointments").update(payload).eq("id", form.id)
      : await supabase.from("appointments").insert(payload);
    setSaving(false);
    if (res.error) return toast.error("Não foi possível salvar o agendamento.");
    toast.success(form.id ? "Agendamento atualizado." : "Agendamento criado.");
    setOpen(false);
    data.reload();
  };

  const remove = async () => {
    if (!form.id) return;
    if (!(await confirm({ title: "Excluir agendamento?", text: `${form.name} · ${new Date(form.when).toLocaleString("pt-BR")}`, confirmLabel: "Excluir", danger: true }))) return;
    const { error } = await supabase.from("appointments").delete().eq("id", form.id);
    if (error) return toast.error("Não foi possível excluir.");
    toast.success("Agendamento excluído.");
    setOpen(false);
    data.reload();
  };

  const services = data.services.filter((s) => s.active !== false || s.id === form.service_id);
  const pros = data.professionals.filter((p) => p.active !== false || p.id === form.professional_id);

  const modal = (
    <Modal open={open} onClose={() => setOpen(false)} size="lg"
      title={form.id ? "Editar agendamento" : "Novo agendamento"}
      description="Serviço, barbeiro e horário. Preço e duração vêm do serviço e podem ser ajustados."
      footer={<>
        {form.id && <button className="sx-btn sx-btn-danger mr-auto" onClick={remove}>Excluir</button>}
        <button className="sx-btn sx-btn-ghost" onClick={() => setOpen(false)}>Cancelar</button>
        <SaveButton saving={saving} onClick={save}>{form.id ? "Salvar" : "Agendar"}</SaveButton>
      </>}>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Cliente" className="col-span-2 sm:col-span-1">
          <input className="sx-input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Nome do cliente" list="cliste-clients" autoFocus
            onBlur={(e) => { const c = data.clients.find((x) => x.name.toLowerCase() === e.target.value.trim().toLowerCase()); if (c && !form.phone) set({ phone: c.phone || "", email: c.email || "" }); }} />
          <datalist id="cliste-clients">{data.clients.slice(0, 300).map((c) => <option key={c.id} value={c.name} />)}</datalist>
        </Field>
        <Field label="WhatsApp" className="col-span-2 sm:col-span-1" hint={known ? `Cliente já cadastrado: ${known.name}` : undefined}>
          <input className="sx-input" inputMode="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="(11) 98765-4321" />
        </Field>
        <Field label="Serviço" className="col-span-2 sm:col-span-1">
          <select className="sx-input" value={form.service_id} onChange={(e) => pickService(e.target.value)}>
            <option value="">{services.length ? "Escolha um serviço" : "Cadastre serviços primeiro"}</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {brl(s.price)} · {s.duration_minutes} min</option>)}
          </select>
        </Field>
        <Field label="Barbeiro" className="col-span-2 sm:col-span-1">
          <select className="sx-input" value={form.professional_id} onChange={(e) => set({ professional_id: e.target.value })}>
            <option value="">{pros.length ? "Qualquer barbeiro" : "Cadastre barbeiros primeiro"}</option>
            {pros.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Data e horário" className="col-span-2 sm:col-span-1">
          <input type="datetime-local" step={300} className="sx-input" value={form.when} onChange={(e) => set({ when: e.target.value })} />
        </Field>
        <div className="col-span-2 grid grid-cols-2 gap-4 sm:col-span-1">
          <Field label="Valor (R$)"><input type="number" min={0} step="0.01" className="sx-input" value={form.value} onChange={(e) => set({ value: e.target.value })} /></Field>
          <Field label="Duração (min)"><input type="number" min={5} step={5} className="sx-input" value={form.duration} onChange={(e) => set({ duration: e.target.value })} /></Field>
        </div>
        {conflict && (
          <div className="sx-pop col-span-2 flex items-start gap-2 rounded-2xl p-3 text-[0.8125rem]" style={{ background: "rgba(251,191,36,.08)", boxShadow: "inset 0 0 0 1px rgba(251,191,36,.25)", color: "#f6e28f" }}>
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            Esse barbeiro já tem {conflict.name} às {new Date(conflict.scheduled_at!).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Você pode salvar mesmo assim.
          </div>
        )}
        <Field label="Status" className="col-span-2">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(STATUS) as ApptStatus[]).map((s) => (
              <button key={s} type="button" onClick={() => set({ status: s })}
                className={cx("sx-chip h-8 px-3 text-[0.75rem] transition", form.status === s ? "" : "opacity-55 hover:opacity-100")}
                style={{ ["--c" as any]: STATUS[s].color, ...(form.status === s ? { boxShadow: `inset 0 0 0 1.5px ${STATUS[s].color}` } : {}) }}>
                {STATUS[s].label}
              </button>
            ))}
          </div>
        </Field>
        {form.status === "concluido" && (
          <Field label="Forma de pagamento" className="sx-pop col-span-2">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PAY) as PayMethod[]).map((p) => (
                <button key={p} type="button" onClick={() => set({ payment: p })} className={cx("sx-btn h-8", form.payment === p ? "sx-metal" : "sx-btn-ghost")}>{PAY[p]}</button>
              ))}
            </div>
          </Field>
        )}
        <Field label="Observações" className="col-span-2">
          <textarea rows={2} className="sx-input" value={form.note} onChange={(e) => set({ note: e.target.value })} placeholder="Preferências do cliente, tipo de degradê, alergias..." />
        </Field>
      </div>
    </Modal>
  );

  return { modal, openNew, openEdit };
}

/** Ações rápidas de status direto da lista/timeline. */
export async function setStatus(a: Appointment, status: ApptStatus, data: BarberData, payment?: PayMethod) {
  const meta = { ...a.meta, ...(payment ? { payment } : {}) };
  const { error } = await supabase.from("appointments").update({ status, notes: joinNotes(a.note, meta) }).eq("id", a.id);
  if (error) { toast.error("Não foi possível atualizar."); return; }
  toast.success(`${a.name}: ${STATUS[status].label.toLowerCase()}.`);
  data.reload();
}

export function WhatsAppButton({ a, kind = "confirm", compact }: { a: Appointment; kind?: "confirm" | "reminder"; compact?: boolean }) {
  const [busy, setBusy] = React.useState(false);
  if (!onlyDigits(a.phone)) return null;
  return (
    <button type="button" disabled={busy} title={kind === "confirm" ? "Enviar confirmação no WhatsApp" : "Enviar lembrete no WhatsApp"}
      onClick={async (e) => {
        e.stopPropagation();
        setBusy(true);
        const s = await loadSettings();
        const { data: { user } } = await supabase.auth.getUser();
        const shop = s.shop_name || (user?.user_metadata as any)?.company_name || "barbearia";
        const url = waLink(a.phone, fillTemplate(kind === "confirm" ? s.confirm_message : s.reminder_message, a, shop));
        setBusy(false);
        if (url) window.open(url, "_blank", "noopener");
      }}
      className={cx("sx-btn sx-btn-ghost", compact && "size-8 px-0")}>
      <MessageCircle className="size-4 text-[#25d366]" />{!compact && "WhatsApp"}
    </button>
  );
}
