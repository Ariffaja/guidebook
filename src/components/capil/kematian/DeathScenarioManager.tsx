"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { saveDeathScenarioConfig, type DeathScenarioFormState } from "@/app/capil/kematian/kondisi/actions";
import {
  deathVerificationDocuments,
  type DeathAttachmentCondition,
  type DeathConditionStatus,
  type DeathDocumentKey,
  type DeathScenarioConfig,
  type DeathVerificationDocument,
  type DeathDocumentSelection,
} from "./deathVerificationData";
import { buildDirective, evaluateAll } from "./deathVerificationLogic";

const statusLabels: Record<DeathConditionStatus, string> = { VALID: "Valid", BTL: "BTL", TDP: "TDP" };
const statusStyles: Record<DeathConditionStatus, string> = {
  VALID: "border-emerald-300 bg-emerald-50 text-emerald-900",
  BTL: "border-amber-300 bg-amber-50 text-amber-950",
  TDP: "border-red-300 bg-red-50 text-red-900",
};

type DeathScenarioAuditRow = { actorName: string; actorEmail: string; dateLabel: string; summary: string };

export default function DeathScenarioManager({
  initial,
  auditLogs,
  documents,
  selections,
  onCopy,
}: {
  initial: DeathScenarioConfig;
  auditLogs: DeathScenarioAuditRow[];
  documents: DeathVerificationDocument[];
  selections: DeathDocumentSelection[];
  onCopy: (text: string) => void;
}) {
  const router = useRouter();
  const [config, setConfig] = useState(initial);
  const [version, setVersion] = useState(initial.version);
  const [state, formAction, pending] = useActionState<DeathScenarioFormState, FormData>(saveDeathScenarioConfig, {});
  const evaluation = evaluateAll(documents, selections, config.conditionsByDocument);
  const directive = buildDirective(evaluation, documents, config);

  useEffect(() => {
    if (state.version) {
      setVersion(state.version);
      router.refresh();
    }
  }, [state.version, router]);

  useEffect(() => {
    setConfig(initial);
    setVersion(initial.version);
  }, [initial.version]);

  function updateCondition(documentKey: DeathDocumentKey, conditionId: string, changes: Partial<DeathAttachmentCondition>) {
    setConfig((current) => ({
      ...current,
      conditionsByDocument: {
        ...current.conditionsByDocument,
        [documentKey]: current.conditionsByDocument[documentKey].map((condition) =>
          condition.id === conditionId ? { ...condition, ...changes } : condition,
        ),
      },
    }));
  }

  function addCondition(documentKey: DeathDocumentKey) {
    const conditions = config.conditionsByDocument[documentKey];
    const condition: DeathAttachmentCondition = {
      id: crypto.randomUUID(),
      name: "Opsi baru",
      status: "BTL",
      instruction: "",
      active: true,
      sortOrder: conditions.length,
    };
    setConfig((current) => ({
      ...current,
      conditionsByDocument: {
        ...current.conditionsByDocument,
        [documentKey]: [...current.conditionsByDocument[documentKey], condition],
      },
    }));
  }

  function removeCondition(documentKey: DeathDocumentKey, conditionId: string) {
    setConfig((current) => ({
      ...current,
      conditionsByDocument: {
        ...current.conditionsByDocument,
        [documentKey]: current.conditionsByDocument[documentKey].filter((condition) => condition.id !== conditionId),
      },
    }));
  }

  return (
    <div className="w-full">
      <form action={formAction} className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="conditionsByDocument" value={JSON.stringify(config.conditionsByDocument)} />
        <input type="hidden" name="documentTitles" value={JSON.stringify(config.documentTitles)} />

        <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
          {deathVerificationDocuments.map((document) => (
            <EditableDocumentCard
              key={document.key}
              document={document}
              title={config.documentTitles[document.key]}
              conditions={config.conditionsByDocument[document.key]}
              onTitleChange={(title) => setConfig((current) => ({ ...current, documentTitles: { ...current.documentTitles, [document.key]: title } }))}
              onAdd={() => addCondition(document.key)}
              onChange={(id, changes) => updateCondition(document.key, id, changes)}
              onDelete={(id) => removeCondition(document.key, id)}
            />
          ))}
        </div>

        <aside className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-20 xl:col-span-5">
          <section className="rounded-xl border border-[#e4e8ed] bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#191c1e]">Susunan template jawaban</h2>
            <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#424752]">
              <li><strong>1. Pembuka:</strong> kalimat yang diatur di bawah dan muncul satu kali.</li>
              <li><strong>2. Isi:</strong> arahan dari kondisi BTL/TDP yang dipilih, digabung otomatis menjadi daftar.</li>
              <li><strong>3. Penutup:</strong> kalimat yang diatur di bawah dan muncul satu kali.</li>
            </ol>
            <p className="mt-2 text-[11px] leading-relaxed text-[#657181]">Di setiap kartu, kolom arahan hanya mengisi bagian isi. Pembuka dan penutup tidak perlu diketik ulang.</p>
          </section>

          <div className="rounded-xl border border-[#e4e8ed] bg-white p-4 shadow-sm">
            <label htmlFor="death-template-opening" className="text-xs font-semibold text-[#424752]">Pembuka · dipakai satu kali</label>
            <textarea id="death-template-opening" name="opening" required maxLength={1000} rows={2} value={config.opening} onChange={(event) => setConfig((current) => ({ ...current, opening: event.target.value }))} className="mt-2 w-full rounded-md border border-[#c2c6d4] px-3 py-2 text-sm font-normal text-[#191c1e] transition-shadow hover:bg-blue-50/40 hover:shadow-sm focus:border-[#0056B3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0056B3]/15" />
          </div>

          <section className="rounded-xl border border-[#e4e8ed] bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Output template · isi otomatis</h2>
              <button type="button" onClick={() => onCopy(directive)} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#0056B3] hover:text-[#003F87]">
                <Icon name="content_copy" className="text-[13px]" /> Salin
              </button>
            </div>
            <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#e7eaee] bg-[#f8f9fa] p-3 text-[11px] leading-relaxed text-[#424752]">{directive}</pre>
          </section>

          <div className="rounded-xl border border-[#e4e8ed] bg-white p-4 shadow-sm">
            <label htmlFor="death-template-closing" className="text-xs font-semibold text-[#424752]">Penutup · dipakai satu kali</label>
            <textarea id="death-template-closing" name="closing" required maxLength={1000} rows={2} value={config.closing} onChange={(event) => setConfig((current) => ({ ...current, closing: event.target.value }))} className="mt-2 w-full rounded-md border border-[#c2c6d4] px-3 py-2 text-sm font-normal text-[#191c1e] transition-shadow hover:bg-blue-50/40 hover:shadow-sm focus:border-[#0056B3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0056B3]/15" />
          </div>
        </aside>

        <div className="flex flex-col gap-3 xl:col-span-7">
          {state.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}
          {state.success && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{state.success}</p>}
          <div className="sticky bottom-3 flex justify-end rounded-lg border border-[#dfe3e8] bg-white/95 p-3 shadow-lg backdrop-blur">
            <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-[#0056B3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#003F87] disabled:opacity-60">
              <Icon name="save" /> {pending ? "Menyimpan..." : "Simpan semua perubahan"}
            </button>
          </div>
        </div>
      </form>

      <section className="mt-6 rounded-xl border border-[#dfe3e8] bg-white p-5 shadow-sm">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-[#191c1e]">Riwayat perubahan</h2>
          <p className="mt-1 text-[11px] text-[#59616d]">20 perubahan terbaru pada kondisi dan template bersama.</p>
        </div>
        {auditLogs.length === 0 ? (
          <p className="rounded-lg bg-[#f5f7f9] px-4 py-3 text-sm text-[#59616d]">Belum ada perubahan yang tercatat.</p>
        ) : (
          <ol className="divide-y divide-[#e7eaee]">
            {auditLogs.map((log, index) => (
              <li key={`${log.dateLabel}-${index}`} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-[#191c1e]">{log.summary}</p>
                <p className="mt-1 text-xs text-[#59616d]">{log.actorName} · {log.actorEmail} · {log.dateLabel} WIB</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function EditableDocumentCard({
  document,
  title,
  conditions,
  onTitleChange,
  onAdd,
  onChange,
  onDelete,
}: {
  document: DeathVerificationDocument;
  title: string;
  conditions: DeathAttachmentCondition[];
  onTitleChange: (title: string) => void;
  onAdd: () => void;
  onChange: (id: string, changes: Partial<DeathAttachmentCondition>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section className="rounded-lg border border-[#e4e8ed] bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2.5 border-b border-[#eceef0] pb-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#e6e8ea] text-[#003F87]">
          <Icon name={document.icon} className="text-[19px]" />
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <input aria-label={`Judul dokumen ${document.id}`} value={title} maxLength={120} onChange={(event) => onTitleChange(event.target.value)} style={{ width: `${Math.max(Math.ceil(title.length * 1.25 + 2), 10)}ch`, maxWidth: "calc(100% - 1.5rem)" }} className="min-w-0 flex-[0_1_auto] rounded px-1 py-0.5 text-sm font-bold text-[#191c1e] outline-none transition-shadow hover:bg-blue-50/50 hover:shadow-sm focus:border-b focus:border-[#0056B3] focus:bg-white" />
          <Icon name="edit" className="shrink-0 text-[14px] text-[#657181]" />
        </div>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-1.5">
        <legend className="sr-only">Kondisi lampiran</legend>
        {conditions.map((condition) => (
          <div key={condition.id} className={`rounded-md border px-2.5 py-2 ${condition.active ? "border-[#e7eaee] bg-white" : "border-dashed border-[#c2c6d4] bg-slate-50 opacity-70"}`}>
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#727784]" aria-hidden="true" />
              <input aria-label="Nama kondisi lampiran" value={condition.name} maxLength={120} onChange={(event) => onChange(condition.id, { name: event.target.value })} style={{ width: `${Math.max(Math.ceil(condition.name.length * 1.2 + 2), 10)}ch`, maxWidth: "calc(100% - 8.5rem)" }} className="min-w-0 flex-[0_1_auto] rounded px-1 py-0.5 text-[12px] leading-snug text-[#424752] outline-none transition-shadow hover:bg-blue-50/50 hover:shadow-sm focus:border-b focus:border-[#0056B3] focus:bg-white" />
              <Icon name="edit" className="shrink-0 text-[13px] text-[#657181]" />
              <span className="flex-1" />
              <select aria-label="Status kondisi" value={condition.status} onChange={(event) => onChange(condition.id, { status: event.target.value as DeathConditionStatus })} className={`shrink-0 rounded border px-1.5 py-1 text-[9px] font-bold transition-shadow hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3] ${statusStyles[condition.status]}`}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button type="button" onClick={() => {
                if (window.confirm(`Hapus opsi “${condition.name}”?`)) onDelete(condition.id);
              }} aria-label={`Hapus kondisi ${condition.name}`} className="rounded p-1 text-[#727784] hover:bg-red-50 hover:text-red-700"><Icon name="close" className="text-[16px]" /></button>
            </div>
            {condition.status !== "VALID" && (
              <div className="ml-6 mt-2 flex items-center gap-1.5 border-b border-dashed border-[#c2c6d4] focus-within:border-[#0056B3]">
                <input aria-label={`Arahan untuk ${condition.name}`} value={condition.instruction} maxLength={1000} onChange={(event) => onChange(condition.id, { instruction: event.target.value })} placeholder="Arahan untuk isi template" className="min-w-0 flex-1 rounded px-1 py-1 text-[11px] text-[#424752] outline-none transition-shadow hover:bg-blue-50/50 hover:shadow-sm focus:bg-white placeholder:text-[#8a9099]" />
              </div>
            )}
          </div>
        ))}
        <button type="button" onClick={onAdd} className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-[#0056B3] hover:bg-blue-50">
          <Icon name="add_circle" className="text-[18px]" /> Tambahkan opsi
        </button>
      </fieldset>
    </section>
  );
}
