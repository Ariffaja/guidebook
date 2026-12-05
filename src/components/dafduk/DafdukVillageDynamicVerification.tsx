"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Icon from "@/components/ui/Icon";
import Toast from "@/components/ui/Toast";
import { saveDafdukVillageConfig } from "@/app/dafduk/villageActions";
import { dafdukVillageDocuments, type DafdukCondition, type DafdukConditionStatus, type DafdukDocumentKey, type DafdukVillageConfig } from "./dafdukVillageData";

type Props = { config: DafdukVillageConfig; canManageConditions: boolean };
type Selection = Record<DafdukDocumentKey, string | null>;
const blank: Selection = { kk: null, alamat: null };
const statusLabel: Record<DafdukConditionStatus | "WAITING", string> = { VALID: "SIAP DIPROSES (VALID)", BTL: "BTL (BERKAS TIDAK LENGKAP / BUTUH PERBAIKAN)", TDP: "TIDAK DAPAT DIPROSES (TDP)", WAITING: "MENUNGGU PILIHAN BERKAS" };
const statusColors: Record<DafdukConditionStatus | "WAITING", string> = { VALID: "border-[#b7e9e5] bg-[#e8faf8] text-[#075c58]", BTL: "border-[#f2c2a8] bg-[#fff5ef] text-[#833b13]", TDP: "border-red-200 bg-red-50 text-red-800", WAITING: "border-[#dfe3e8] bg-[#f5f6f7] text-[#424752]" };
const badgeColors: Record<DafdukConditionStatus, string> = { VALID: "bg-[#c9f5f1] text-[#075c58]", BTL: "bg-[#ffdbcc] text-[#833b13]", TDP: "bg-red-100 text-red-800" };

export default function DafdukVillageDynamicVerification({ config, canManageConditions }: Props) {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection>(blank);
  const [draft, setDraft] = useState(config);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<{ id: number; icon: string; text: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const selected = useMemo(() => Object.fromEntries(dafdukVillageDocuments.map(({ key }) => [key, draft.conditionsByDocument[key].find((c) => c.id === selection[key]) ?? null])) as Record<DafdukDocumentKey, DafdukCondition | null>, [draft, selection]);
  const waiting = !selected.kk || !selected.alamat;
  const checkedCount = Object.values(selected).filter(Boolean).length;
  const status: DafdukConditionStatus | "WAITING" = waiting ? "WAITING" : selected.kk?.status === "TDP" || selected.alamat?.status === "TDP" ? "TDP" : selected.kk?.status === "BTL" || selected.alamat?.status === "BTL" ? "BTL" : "VALID";
  const issueLines = dafdukVillageDocuments.flatMap(({ key }) => {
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
  function updateCondition(key: DafdukDocumentKey, id: string, patch: Partial<DafdukCondition>) { setDraft((current) => ({ ...current, conditionsByDocument: { ...current.conditionsByDocument, [key]: current.conditionsByDocument[key].map((row) => row.id === id ? { ...row, ...patch } : row) } })); }
  function addCondition(key: DafdukDocumentKey) { const item: DafdukCondition = { id: `${key}-${crypto.randomUUID()}`, name: "Kondisi baru", description: "", status: "BTL", instruction: "", active: true, sortOrder: draft.conditionsByDocument[key].length }; setDraft((current) => ({ ...current, conditionsByDocument: { ...current.conditionsByDocument, [key]: [...current.conditionsByDocument[key], item] } })); }
  function removeCondition(key: DafdukDocumentKey, id: string) { setDraft((current) => ({ ...current, conditionsByDocument: { ...current.conditionsByDocument, [key]: current.conditionsByDocument[key].filter((item) => item.id !== id) } })); }
  function save() { const data = new FormData(); data.set("config", JSON.stringify(draft)); startSaving(async () => { const result = await saveDafdukVillageConfig({ }, data); if (result.error) setToast({ id: Date.now(), icon: "error", text: result.error }); else { setToast({ id: Date.now(), icon: "check_circle", text: result.success ?? "Tersimpan." }); setDraft({ ...draft, version: result.version ?? draft.version + 1 }); setEditing(false); router.refresh(); } }); }
  async function copyTemplate() { try { await navigator.clipboard.writeText(directive); setToast({ id: Date.now(), icon: "check_circle", text: "Template arahan berhasil disalin." }); } catch { setToast({ id: Date.now(), icon: "warning", text: "Gagal menyalin template." }); } }
  return <div className="flex w-full flex-col pb-16">
    <Breadcrumb items={[{ label: "Pendaftaran Kependudukan", onClick: () => router.push("/dafduk") }, { label: "Pindah Keluar", onClick: () => router.push("/dafduk/pindah-keluar") }, { label: "Dalam Satu Desa / Kelurahan", onClick: () => router.push("/dafduk/pindah-keluar") }, { label: "Verifikasi Berkas" }]} />
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight text-[#191c1e] sm:text-[32px] sm:leading-10">Verifikasi Berkas: Dalam Satu Desa / Kelurahan</h1><p className="max-w-3xl text-sm text-[#424752]">Pilih kondisi setiap lampiran untuk melihat hasil pemeriksaan.</p></div>{canManageConditions && <button onClick={() => setEditing((v) => !v)} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#0056B3] bg-white px-4 py-2.5 text-sm font-semibold text-[#0056B3] shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]"><Icon name={editing ? "close" : "edit"} />{editing ? "Tutup Editor" : "Edit Kondisi"}</button>}</div>
    {editing && canManageConditions ? (
      <section className="mb-5 rounded-xl border border-[#e4e8ed] bg-white p-5 shadow-sm">
        <div className="mb-5 border-b border-[#eceef0] pb-4">
          <h2 className="text-base font-bold text-[#191c1e]">Pengaturan Lampiran dan Kondisinya</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#59616d]">Satu lampiran dapat memiliki beberapa kondisi. Atur nama berkas terlebih dahulu, lalu tentukan pilihan kondisi dan status pemeriksaannya.</p>
        </div>
        <div className="mb-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[#424752]">Kalimat pembuka template PLAVON<textarea value={draft.opening} onChange={(e) => setDraft({ ...draft, opening: e.target.value })} className="mt-1.5 min-h-16 w-full rounded-md border border-[#d5dae0] p-2.5 font-normal" /></label>
          <label className="block text-xs font-semibold text-[#424752]">Kalimat penutup template PLAVON<textarea value={draft.closing} onChange={(e) => setDraft({ ...draft, closing: e.target.value })} className="mt-1.5 min-h-16 w-full rounded-md border border-[#d5dae0] p-2.5 font-normal" /></label>
        </div>
        <div className="space-y-5">
          {dafdukVillageDocuments.map((doc, documentIndex) => (
            <section key={doc.key} className="rounded-lg border border-[#e4e8ed] bg-[#fbfcfd] p-4">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#e6e8ea] text-xs font-bold text-[#003F87]">{documentIndex + 1}</span>
                <h3 className="text-sm font-bold text-[#191c1e]">Lampiran {documentIndex + 1}</h3>
              </div>
              <label className="block text-xs font-semibold text-[#424752]">Nama berkas lampiran<input value={draft.documentTitles[doc.key]} onChange={(e) => updateDocTitle(doc.key, e.target.value)} className="mt-1.5 w-full rounded-md border border-[#d5dae0] bg-white px-3 py-2 text-sm font-normal" placeholder="Contoh: Kartu Keluarga Pemohon" /></label>
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div><h4 className="text-xs font-bold text-[#191c1e]">Kondisi lampiran ini</h4><p className="mt-0.5 text-[10px] text-[#657181]">Tambahkan pilihan yang dapat dipilih operator saat verifikasi.</p></div>
                  <button type="button" onClick={() => addCondition(doc.key)} className="shrink-0 rounded-md border border-[#0056B3] bg-white px-3 py-2 text-xs font-semibold text-[#0056B3] hover:bg-blue-50">+ Tambah Kondisi</button>
                </div>
                <div className="space-y-3">
                  {draft.conditionsByDocument[doc.key].map((row, conditionIndex) => (
                    <article key={row.id} className="rounded-lg border border-[#e4e8ed] bg-white p-3">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h5 className="text-xs font-bold text-[#424752]">Kondisi {conditionIndex + 1}</h5>
                        <div className="flex items-center gap-3">
                          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#59616d]"><input type="checkbox" checked={row.active} onChange={(e) => updateCondition(doc.key, row.id, { active: e.target.checked })} className="accent-[#0056B3]" />Ditampilkan</label>
                          <button type="button" onClick={() => removeCondition(doc.key, row.id)} className="text-[11px] font-medium text-red-700 hover:underline">Hapus kondisi</button>
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-[11px] font-semibold text-[#59616d]">Nama pilihan kondisi<input value={row.name} onChange={(e) => updateCondition(doc.key, row.id, { name: e.target.value })} className="mt-1 w-full rounded-md border border-[#d5dae0] px-2.5 py-2 text-xs font-normal text-[#191c1e]" placeholder="Contoh: Asli / terbaca jelas" /></label>
                        <label className="block text-[11px] font-semibold text-[#59616d]">Hasil pemeriksaan<select value={row.status} onChange={(e) => updateCondition(doc.key, row.id, { status: e.target.value as DafdukConditionStatus })} className="mt-1 w-full rounded-md border border-[#d5dae0] bg-white px-2.5 py-2 text-xs font-normal text-[#191c1e]"><option value="VALID">VALID — Siap diproses</option><option value="BTL">BTL — Perlu perbaikan</option><option value="TDP">TDP — Tidak dapat diproses</option></select></label>
                        
                        <label className="block text-[11px] font-semibold text-[#59616d] sm:col-span-2">Arahan operator di template PLAVON<textarea value={row.instruction} onChange={(e) => updateCondition(doc.key, row.id, { instruction: e.target.value })} className="mt-1 min-h-16 w-full rounded-md border border-[#d5dae0] px-2.5 py-2 text-xs font-normal text-[#191c1e]" placeholder="Arahan yang akan masuk ke pesan PLAVON, bukan ditampilkan pada pilihan operator" /><span className="mt-1 block font-normal text-[#657181]">Arahan ini hanya muncul di template pesan setelah pemeriksaan.</span></label>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-[#eceef0] pt-4">
          <button type="button" onClick={() => setDraft(config)} className="rounded-lg border border-[#d5dae0] px-3 py-2 text-xs text-[#424752]">Batalkan perubahan</button>
          <button type="button" disabled={saving} onClick={save} className="rounded-lg bg-[#0056B3] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan Perubahan"}</button>
        </div>
      </section>
    ) :
    <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12"><div className="flex flex-col gap-4 xl:col-span-7">{dafdukVillageDocuments.map((doc, i) => <section key={doc.key} className="rounded-lg border border-[#e4e8ed] bg-white p-4 shadow-sm"><div className="mb-3 flex items-center gap-2 border-b border-[#eceef0] pb-3"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#e6e8ea] text-[#003F87]"><Icon name={doc.icon} /></span><h2 className="text-sm font-bold text-[#191c1e]">{i + 1}. {draft.documentTitles[doc.key]}</h2><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${selected[doc.key] ? badgeColors[selected[doc.key]!.status] : "bg-[#eceef0] text-[#424752]"}`}>{selected[doc.key] ? (selected[doc.key]!.status === "VALID" ? "Valid" : selected[doc.key]!.status) : "Belum Dipilih"}</span></div><fieldset className="space-y-1.5"><legend className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#59616d]">Kondisi lampiran fisik</legend>{draft.conditionsByDocument[doc.key].filter((c) => c.active).map((condition) => { const checked = selection[doc.key] === condition.id; return <button type="button" key={condition.id} role="radio" aria-checked={checked} onClick={() => setCondition(doc.key,condition.id)} className={`flex w-full cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[12px] leading-snug transition-colors ${checked ? "border-[#9db6d4] bg-[#f2f6fb] text-[#191c1e]" : "border-[#e7eaee] bg-white text-[#424752] hover:border-[#b8c9df]"}`}><span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${checked ? "border-[#0056B3] bg-[#0056B3]" : "border-[#98a1ab] bg-white"}`}>{checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span><span className="min-w-0 flex-1"><span className="min-w-0 flex-1">{condition.name}</span></span><span className={`inline-flex w-12 shrink-0 justify-center rounded px-1.5 py-0.5 text-[9px] font-bold ${badgeColors[condition.status]}`}>{condition.status}</span></button>; })}</fieldset></section>)}</div>
      <aside className="xl:sticky xl:top-20 xl:col-span-5">
        <section className="flex flex-col gap-4 rounded-xl border border-[#e4e8ed] bg-white p-4 shadow-sm">
          {!waiting && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Status Verifikasi SIAK</span>
                <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold ${status === "VALID" ? "bg-[#c9f5f1] text-[#075c58]" : status === "BTL" ? "bg-[#ffdbcc] text-[#833b13]" : "bg-red-100 text-red-800"}`}>
                  <Icon name={status === "VALID" ? "task_alt" : status === "BTL" ? "assignment_late" : "block"} className="text-[13px]" />
                  {statusLabel[status]}
                </span>
              </div>
              <div role="status" aria-live="polite" className={`rounded-lg p-3 text-[12px] leading-relaxed ${statusColors[status]}`}>
                {status === "VALID" ? "Seluruh berkas memenuhi kondisi valid dan dapat diteruskan ke proses berikutnya." : status === "TDP" ? "Permohonan tidak dapat diproses. Periksa alasan penolakan pada lampiran yang dipilih." : "Berkas memerlukan perbaikan. Lihat arahan pada template PLAVON."}
              </div>
            </>
          )}

          {checkedCount > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Pemeriksaan Lampiran</span>
                <span className="text-[10px] font-semibold text-[#424752]">{checkedCount} / {dafdukVillageDocuments.length} diperiksa</span>
              </div>
              <div role="progressbar" aria-label="Progres pemeriksaan dokumen" aria-valuemin={0} aria-valuemax={dafdukVillageDocuments.length} aria-valuenow={checkedCount} className="h-1.5 overflow-hidden rounded-full bg-[#eceef0]">
                <div className="h-full rounded-full bg-[#0056B3] transition-all duration-300" style={{ width: `${checkedCount / dafdukVillageDocuments.length * 100}%` }} />
              </div>
              <ul className="flex flex-col gap-1.5">
                {dafdukVillageDocuments.map((doc) => {
                  const choice = selected[doc.key];
                  return (
                    <li key={doc.key} className="flex items-center justify-between gap-2 rounded-md bg-[#f2f4f6] px-2.5 py-2">
                      <span className="truncate text-[11px] text-[#191c1e]">{draft.documentTitles[doc.key]}</span>
                      <span className={`shrink-0 text-[10px] ${choice ? (choice.status === "VALID" ? "font-semibold text-[#006a6a]" : choice.status === "TDP" ? "font-semibold text-[#ba1a1a]" : "font-semibold text-[#722b00]") : "text-[#424752]"}`}>{choice?.status ?? "Menunggu"}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="border-t border-[#e4e8ed] pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#657181]">Template Arahan Operator (PLAVON)</span>
              <button onClick={copyTemplate} disabled={waiting} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#0056B3] disabled:text-[#9aa2ad]">
                <Icon name="content_copy" className="text-[13px]" /> Salin Pesan
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#e7eaee] bg-[#f8f9fa] p-3 text-[10px] leading-relaxed text-[#424752]">{directive}</div>
          </div>
        </section>
      </aside>
    </div>}
    {toast && <Toast key={toast.id} icon={toast.icon} position="top-center" onClose={() => setToast(null)}>{toast.text}</Toast>}
  </div>;
}

