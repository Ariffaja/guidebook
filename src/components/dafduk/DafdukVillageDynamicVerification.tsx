"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Icon from "@/components/ui/Icon";
import Toast from "@/components/ui/Toast";
import { saveDafdukVillageConfig, saveDafdukRegionConfig } from "@/app/dafduk/villageActions";
import { dafdukVillageDocuments, type DafdukCondition, type DafdukConditionStatus, type DafdukDocumentDefinition, type DafdukDocumentKey, type DafdukScenarioConfig } from "./dafdukVillageData";

type Props = { config: DafdukScenarioConfig; canManageConditions: boolean; scenarioKey?: string; scenarioLabel?: string; documents?: DafdukDocumentDefinition[] };
type Selection = Partial<Record<DafdukDocumentKey, string | null>>;
const statusLabel: Record<DafdukConditionStatus | "WAITING", string> = { VALID: "SIAP DIPROSES (VALID)", BTL: "BTL (BERKAS TIDAK LENGKAP / BUTUH PERBAIKAN)", TDP: "TIDAK DAPAT DIPROSES (TDP)", WAITING: "MENUNGGU PILIHAN BERKAS" };
const statusColors: Record<DafdukConditionStatus | "WAITING", string> = { VALID: "border-[#b7e9e5] bg-[#e8faf8] text-[#075c58]", BTL: "border-[#f2c2a8] bg-[#fff5ef] text-[#833b13]", TDP: "border-red-200 bg-red-50 text-red-800", WAITING: "border-[#dfe3e8] bg-[#f5f6f7] text-[#424752]" };
const badgeColors: Record<DafdukConditionStatus, string> = { VALID: "bg-[#c9f5f1] text-[#075c58]", BTL: "bg-[#ffdbcc] text-[#833b13]", TDP: "bg-red-100 text-red-800" };

export default function DafdukVillageDynamicVerification({ config, canManageConditions, scenarioKey, scenarioLabel = "Dalam Satu Desa / Kelurahan", documents = dafdukVillageDocuments }: Props) {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection>(() => Object.fromEntries(documents.map((doc) => [doc.key, null])) as Selection);
  const [draft, setDraft] = useState(config);
  const [editing, setEditing] = useState(false);
  const [activeEditor, setActiveEditor] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);
  const [confirmationMode, setConfirmationMode] = useState<"save" | "close">("save");
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);
  const [toast, setToast] = useState<{ id: number; icon: string; text: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const selected = useMemo(() => Object.fromEntries(documents.map(({ key }) => [key, (draft.conditionsByDocument[key] ?? []).find((c) => c.id === selection[key]) ?? null])) as Record<DafdukDocumentKey, DafdukCondition | null>, [draft, selection, documents]);
  const changeItems = useMemo(() => {
    const changes: string[] = [];
    for (const doc of documents) {
      const title = draft.documentTitles[doc.key] ?? doc.title;
      const oldTitle = config.documentTitles[doc.key] ?? doc.title;
      if (title !== oldTitle) changes.push(`Nama lampiran: "${oldTitle}" → "${title}"`);
      const before = config.conditionsByDocument[doc.key] ?? [];
      const after = draft.conditionsByDocument[doc.key] ?? [];
      const beforeById = new Map(before.map((condition) => [condition.id, condition]));
      const afterById = new Map(after.map((condition) => [condition.id, condition]));
      for (const condition of after) {
        const previous = beforeById.get(condition.id);
        if (!previous) {
          changes.push(`Kondisi baru pada ${title}: "${condition.name}" (${condition.status})`);
          continue;
        }
        if (condition.name !== previous.name) changes.push(`Nama kondisi pada ${title}: "${previous.name}" → "${condition.name}"`);
        if (condition.status !== previous.status) changes.push(`Status "${condition.name}" pada ${title}: ${previous.status} → ${condition.status}`);
        if (condition.instruction !== previous.instruction) changes.push(`Arahan operator untuk "${condition.name}" pada ${title} diperbarui`);
        if (condition.active !== previous.active) changes.push(`Kondisi "${condition.name}" pada ${title} ${condition.active ? "ditampilkan" : "disembunyikan"} untuk operator`);
      }
      for (const condition of before) if (!afterById.has(condition.id)) changes.push(`Kondisi dihapus dari ${title}: "${condition.name}"`);
    }
    if (draft.opening !== config.opening) changes.push("Kalimat pembuka template PLAVON diubah");
    if (draft.closing !== config.closing) changes.push("Kalimat penutup template PLAVON diubah");
    return changes;
  }, [config, draft, documents]);
  const waiting = documents.some((doc) => !doc.optional && !selected[doc.key]);
  const requiredDocuments = documents.filter((doc) => !doc.optional);
  const checkedCount = requiredDocuments.filter((doc) => selected[doc.key]).length;
  const selectedConditions = documents.flatMap(({ key }) => selected[key] ? [selected[key]!] : []);
  const status: DafdukConditionStatus | "WAITING" = waiting ? "WAITING" : selectedConditions.some((condition) => condition.status === "TDP") ? "TDP" : selectedConditions.some((condition) => condition.status === "BTL") ? "BTL" : "VALID";
  const issueLines = documents.flatMap(({ key }) => {
    const condition = selected[key];
    if (!condition || condition.status === "VALID") return [];
    const instruction = condition.instruction.trim();
    const prefix = key === "alamat" ? `${condition.name}: ` : "";
    const message = instruction || (key === "alamat" ? "Mohon lengkapi lampiran ini." : condition.name);
    return [`${prefix}${message}`];
  });
  const issueList = issueLines.length ? issueLines.map((issue, index) => `${index + 1}. ${issue}`).join("\n") : "Seluruh lampiran memenuhi kondisi yang dipersyaratkan.";
  const instructionHeading = status === "BTL" ? "Mohon untuk melampirkan" : "Permohonan tidak dapat diproses dengan keterangan berikut";
  const directive = waiting ? "Pilih kondisi lampiran untuk menampilkan template PLAVON." : [draft.opening, issueLines.length ? [instructionHeading, issueList].join("\n") : issueList, draft.closing].join("\n\n");
  function setCondition(key: DafdukDocumentKey, id: string) { setSelection((current) => ({ ...current, [key]: current[key] === id ? null : id })); }
  function updateDocTitle(key: DafdukDocumentKey, title: string) { setDraft((current) => ({ ...current, documentTitles: { ...current.documentTitles, [key]: title } })); }
  function updateCondition(key: DafdukDocumentKey, id: string, patch: Partial<DafdukCondition>) { setDraft((current) => ({ ...current, conditionsByDocument: { ...current.conditionsByDocument, [key]: (current.conditionsByDocument[key] ?? []).map((row) => row.id === id ? { ...row, ...patch } : row) } })); }
  function addCondition(key: DafdukDocumentKey) { const item: DafdukCondition = { id: `${key}-${crypto.randomUUID()}`, name: "Kondisi baru", description: "", status: "BTL", instruction: "", active: true, sortOrder: draft.conditionsByDocument[key]?.length ?? 0 }; setDraft((current) => ({ ...current, conditionsByDocument: { ...current.conditionsByDocument, [key]: [...(current.conditionsByDocument[key] ?? []), item] } })); setActiveEditor(`condition:${item.id}`); }
  function removeCondition(key: DafdukDocumentKey, id: string) { setDraft((current) => ({ ...current, conditionsByDocument: { ...current.conditionsByDocument, [key]: (current.conditionsByDocument[key] ?? []).filter((item) => item.id !== id) } })); }
  function save() { const data = new FormData(); data.set("config", JSON.stringify(draft)); if (scenarioKey) data.set("scenarioKey", scenarioKey); startSaving(async () => { const result = scenarioKey ? await saveDafdukRegionConfig({ }, data) : await saveDafdukVillageConfig({ }, data); if (result.error) setToast({ id: Date.now(), icon: "error", text: result.error }); else { setToast({ id: Date.now(), icon: "check_circle", text: result.success ?? "Tersimpan." }); setDraft({ ...draft, version: result.version ?? draft.version + 1 }); setEditing(false); setActiveEditor(null); setEditingTemplate(false); router.refresh(); } }); }
  async function copyTemplate() { try { await navigator.clipboard.writeText(directive); setToast({ id: Date.now(), icon: "check_circle", text: "Template arahan berhasil disalin." }); } catch { setToast({ id: Date.now(), icon: "warning", text: "Gagal menyalin template." }); } }
  return <div className="flex w-full flex-col pb-16">
    <Breadcrumb items={[{ label: "Pendaftaran Kependudukan", onClick: () => router.push("/dafduk") }, { label: "Pindah Keluar", onClick: () => router.push("/dafduk/pindah-keluar") }, { label: scenarioLabel, onClick: () => router.push("/dafduk/pindah-keluar") }, { label: "Verifikasi Berkas" }]} />
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-semibold tracking-tight text-[#191c1e] sm:text-[32px] sm:leading-10">Verifikasi Berkas: {scenarioLabel}</h1><p className="max-w-3xl text-sm text-[#424752]">Pilih kondisi setiap lampiran untuk melihat hasil pemeriksaan.</p></div>
      {canManageConditions && (editing ? <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => { setDraft(config); setEditing(false); setActiveEditor(null); setEditingTemplate(false); }} className="rounded-lg border border-[#d5dae0] bg-white px-3 py-2 text-xs font-medium text-[#424752]">Batalkan</button><button type="button" disabled={saving || changeItems.length === 0} onClick={() => { setConfirmationMode("save"); setShowSaveConfirmation(true); }} className="rounded-lg bg-[#0056B3] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan Perubahan"}</button><button type="button" onClick={() => { if (changeItems.length === 0) { setEditing(false); setActiveEditor(null); setEditingTemplate(false); } else { setConfirmationMode("close"); setShowSaveConfirmation(true); } }} className="inline-flex items-center gap-1 rounded-lg border border-[#d5dae0] bg-white px-3 py-2 text-xs font-medium text-[#424752]"><Icon name="close" />Tutup Editor</button></div> : <button type="button" onClick={() => setEditing(true)} className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#0056B3] bg-white px-4 py-2.5 text-sm font-semibold text-[#0056B3] shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]"><Icon name="edit" />Edit Kondisi</button>)}
    </div>
    <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
      <div className="flex flex-col gap-4 xl:col-span-7">
        {documents.map((doc, i) => {
          const titleEditorKey = `title:${doc.key}`;
          return <section key={doc.key} className="rounded-lg border border-[#e4e8ed] bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#eceef0] pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#e6e8ea] text-[#003F87]"><Icon name={doc.icon} /></span>
              {editing && activeEditor === titleEditorKey ? <input autoFocus value={draft.documentTitles[doc.key] ?? doc.title} onChange={(e) => updateDocTitle(doc.key, e.target.value)} aria-label={`Nama lampiran ${i + 1}`} className="min-w-0 flex-1 rounded-md border border-[#9db6d4] bg-white px-2 py-1.5 text-sm font-bold text-[#191c1e]" /> : <h2 className="text-sm font-bold text-[#191c1e]">{i + 1}. {draft.documentTitles[doc.key] ?? doc.title}</h2>}
              {editing && <button type="button" onClick={() => setActiveEditor((current) => current === titleEditorKey ? null : titleEditorKey)} aria-label={`Edit nama lampiran ${i + 1}`} className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#0056B3] hover:bg-blue-50"><Icon name="edit" className="text-[16px]" /></button>}
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${selected[doc.key] ? badgeColors[selected[doc.key]!.status] : "bg-[#eceef0] text-[#424752]"}`}>{selected[doc.key] ? (selected[doc.key]!.status === "VALID" ? "Valid" : selected[doc.key]!.status) : doc.optional ? "Opsional" : "Belum Dipilih"}</span>
            </div>
            <fieldset className="space-y-1.5">
              <legend className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#59616d]">{doc.optional ? "Kondisi lampiran opsional" : "Kondisi lampiran fisik"}</legend>
              {(draft.conditionsByDocument[doc.key] ?? []).filter((condition) => editing || condition.active).map((condition) => {
                const checked = selection[doc.key] === condition.id;
                const conditionEditorKey = `condition:${condition.id}`;
                return <div key={condition.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={!condition.active} role="radio" aria-checked={checked} onClick={() => setCondition(doc.key, condition.id)} className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[12px] leading-snug transition-colors disabled:cursor-default ${checked ? "border-[#9db6d4] bg-[#f2f6fb] text-[#191c1e]" : "border-[#e7eaee] bg-white text-[#424752] hover:border-[#b8c9df] disabled:opacity-60"}`}>
                      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${checked ? "border-[#0056B3] bg-[#0056B3]" : "border-[#98a1ab] bg-white"}`}>{checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
                      <span className="min-w-0 flex-1">{condition.name}{!condition.active && <span className="ml-2 text-[9px] text-[#657181]">Disembunyikan</span>}</span>
                      <span className={`inline-flex w-12 shrink-0 justify-center rounded px-1.5 py-0.5 text-[9px] font-bold ${badgeColors[condition.status]}`}>{condition.status}</span>
                    </button>
                    {editing && <button type="button" onClick={() => setActiveEditor((current) => current === conditionEditorKey ? null : conditionEditorKey)} aria-label={`Edit kondisi ${condition.name}`} className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#e4e8ed] text-[#0056B3] hover:bg-blue-50"><Icon name="edit" className="text-[16px]" /></button>}
                  </div>
                  {editing && activeEditor === conditionEditorKey && <div className="rounded-lg border border-[#dbe5f0] bg-[#f8fafc] p-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-[11px] font-semibold text-[#59616d]">Nama kondisi<input value={condition.name} onChange={(e) => updateCondition(doc.key, condition.id, { name: e.target.value })} className="mt-1 w-full rounded-md border border-[#d5dae0] bg-white px-2.5 py-2 text-xs font-normal text-[#191c1e]" /></label>
                      <label className="block text-[11px] font-semibold text-[#59616d]">Status<select value={condition.status} onChange={(e) => updateCondition(doc.key, condition.id, { status: e.target.value as DafdukConditionStatus })} className="mt-1 w-full rounded-md border border-[#d5dae0] bg-white px-2.5 py-2 text-xs font-normal text-[#191c1e]"><option value="VALID">VALID — Siap diproses</option><option value="BTL">BTL — Perlu perbaikan</option><option value="TDP">TDP — Tidak dapat diproses</option></select></label>
                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#59616d]"><input type="checkbox" checked={condition.active} onChange={(e) => updateCondition(doc.key, condition.id, { active: e.target.checked })} className="accent-[#0056B3]" />Tampilkan pilihan ini kepada operator</label>
                      <button type="button" onClick={() => { removeCondition(doc.key, condition.id); setActiveEditor(null); }} className="justify-self-end text-[11px] font-semibold text-red-700 hover:underline">Hapus kondisi</button>
                      <label className="block text-[11px] font-semibold text-[#59616d] sm:col-span-2">Arahan operator di template PLAVON<textarea value={condition.instruction} onChange={(e) => updateCondition(doc.key, condition.id, { instruction: e.target.value })} className="mt-1 min-h-16 w-full rounded-md border border-[#d5dae0] bg-white px-2.5 py-2 text-xs font-normal text-[#191c1e]" placeholder="Arahan yang akan masuk ke pesan PLAVON" /><span className="mt-1 block font-normal text-[#657181]">Arahan tampil pada template setelah kondisi dipilih.</span></label>
                    </div>
                  </div>}
                </div>;
              })}
            </fieldset>
            {editing && <button type="button" onClick={() => addCondition(doc.key)} className="mt-3 inline-flex items-center gap-1 rounded-md border border-dashed border-[#9db6d4] px-3 py-2 text-[11px] font-semibold text-[#0056B3] hover:bg-blue-50"><Icon name="add" className="text-[15px]" />Tambah kondisi</button>}
          </section>;
        })}
      </div>
      <aside className="xl:sticky xl:top-20 xl:col-span-5">
        <section className="flex flex-col gap-4 rounded-xl border border-[#e4e8ed] bg-white p-4 shadow-sm">
          {editing && <p className="rounded-md bg-blue-50 px-3 py-2 text-[11px] font-medium text-[#0056B3]">Mode edit aktif. Pilih pensil untuk mengubah elemen, lalu periksa preview di bawah.</p>}
          {!waiting && <>
            <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Status Verifikasi SIAK</span><span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold ${status === "VALID" ? "bg-[#c9f5f1] text-[#075c58]" : status === "BTL" ? "bg-[#ffdbcc] text-[#833b13]" : "bg-red-100 text-red-800"}`}><Icon name={status === "VALID" ? "task_alt" : status === "BTL" ? "assignment_late" : "block"} className="text-[13px]" />{statusLabel[status]}</span></div>
            <div role="status" aria-live="polite" className={`rounded-lg p-3 text-[12px] leading-relaxed ${statusColors[status]}`}>{status === "VALID" ? "Seluruh berkas memenuhi kondisi valid dan dapat diteruskan ke proses berikutnya." : status === "TDP" ? "Permohonan tidak dapat diproses. Periksa alasan penolakan pada lampiran yang dipilih." : "Berkas memerlukan perbaikan. Lihat arahan pada template PLAVON."}</div>
          </>}
          {checkedCount > 0 && <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Pemeriksaan Lampiran</span><span className="text-[10px] font-semibold text-[#424752]">{checkedCount} / {requiredDocuments.length} lampiran wajib diperiksa</span></div>
            <div role="progressbar" aria-label="Progres pemeriksaan dokumen wajib" aria-valuemin={0} aria-valuemax={requiredDocuments.length} aria-valuenow={checkedCount} className="h-1.5 overflow-hidden rounded-full bg-[#eceef0]"><div className="h-full rounded-full bg-[#0056B3] transition-all duration-300" style={{ width: `${requiredDocuments.length ? checkedCount / requiredDocuments.length * 100 : 100}%` }} /></div>
            <ul className="flex flex-col gap-1.5">{documents.map((doc) => { const choice = selected[doc.key]; return <li key={doc.key} className="flex items-center justify-between gap-2 rounded-md bg-[#f2f4f6] px-2.5 py-2"><span className="truncate text-[11px] text-[#191c1e]">{draft.documentTitles[doc.key] ?? doc.title}</span><span className={`shrink-0 text-[10px] ${choice ? (choice.status === "VALID" ? "font-semibold text-[#006a6a]" : choice.status === "TDP" ? "font-semibold text-[#ba1a1a]" : "font-semibold text-[#722b00]") : "text-[#424752]"}`}>{choice?.status ?? (doc.optional ? "Opsional" : "Menunggu")}</span></li>; })}</ul>
          </div>}
          <div className="border-t border-[#e4e8ed] pt-3">
            <div className="mb-2 flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Template Arahan Operator (PLAVON)</span>{editing && <button type="button" onClick={() => setEditingTemplate((current) => !current)} aria-label="Edit kalimat pembuka dan penutup template" className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#0056B3] hover:bg-blue-50"><Icon name="edit" className="text-[16px]" /></button>}<button type="button" onClick={copyTemplate} disabled={waiting} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#0056B3] disabled:text-[#9aa2ad]"><Icon name="content_copy" className="text-[13px]" />Salin Pesan</button></div>
            {editing && editingTemplate && <div className="mb-3 grid gap-2"><label className="block text-[10px] font-semibold text-[#59616d]">Kalimat pembuka<textarea value={draft.opening} onChange={(e) => setDraft((current) => ({ ...current, opening: e.target.value }))} className="mt-1 min-h-14 w-full rounded-md border border-[#d5dae0] p-2 text-[11px] font-normal" /></label><label className="block text-[10px] font-semibold text-[#59616d]">Kalimat penutup<textarea value={draft.closing} onChange={(e) => setDraft((current) => ({ ...current, closing: e.target.value }))} className="mt-1 min-h-14 w-full rounded-md border border-[#d5dae0] p-2 text-[11px] font-normal" /></label></div>}
            <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#e7eaee] bg-[#f8f9fa] p-3 text-[10px] leading-relaxed text-[#424752]">{directive}</div>
          </div>
        </section>
      </aside>
    </div>
    {showSaveConfirmation && isMounted && createPortal((<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowSaveConfirmation(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="dafduk-save-confirm-title" className="w-full max-w-lg rounded-xl border border-[#e4e8ed] bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0056B3]"><Icon name="edit_note" /></span><div><h2 id="dafduk-save-confirm-title" className="text-base font-bold text-[#191c1e]">{confirmationMode === "close" ? "Perubahan belum disimpan" : "Konfirmasi perubahan"}</h2><p className="mt-1 text-xs leading-relaxed text-[#59616d]">{confirmationMode === "close" ? "Berikut perubahan yang dibuat, termasuk kondisi yang dihapus. Pilih apakah ingin menyimpan atau membuangnya." : "Periksa daftar perubahan sebelum menyimpan konfigurasi verifikasi ini."}</p></div></div>
        <div className="max-h-[50vh] overflow-y-auto rounded-lg border border-[#e4e8ed] bg-[#f8f9fa] p-3">
          {changeItems.length ? <ul className="space-y-2">{changeItems.map((item, index) => <li key={`${index}-${item}`} className="flex gap-2 text-xs leading-relaxed text-[#424752]"><span className="mt-0.5 font-bold text-[#0056B3]">{index + 1}.</span><span>{item}</span></li>)}</ul> : <p className="text-xs text-[#59616d]">Belum ada perubahan untuk disimpan.</p>}
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => setShowSaveConfirmation(false)} className="rounded-lg border border-[#d5dae0] bg-white px-4 py-2 text-xs font-medium text-[#424752] hover:bg-[#f5f6f7]">Kembali ke editor</button>{confirmationMode === "close" && <button type="button" onClick={() => { setDraft(config); setEditing(false); setActiveEditor(null); setEditingTemplate(false); setShowSaveConfirmation(false); }} className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Buang perubahan</button>}<button type="button" disabled={saving || changeItems.length === 0} onClick={() => { setShowSaveConfirmation(false); save(); }} className="rounded-lg bg-[#0056B3] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Menyimpan..." : confirmationMode === "close" ? "Simpan dan tutup" : "Konfirmasi dan simpan"}</button></div>
      </section></div>), document.body)}
{toast && <Toast key={toast.id} icon={toast.icon} position="top-center" onClose={() => setToast(null)}>{toast.text}</Toast>}
  </div>;
}