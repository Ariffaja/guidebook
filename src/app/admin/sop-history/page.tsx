import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "../../../../auth";
import AppLayout from "@/components/layout/AppLayout";
import Icon from "@/components/ui/Icon";
import { sopCaseTypeLabels, type SopCaseType } from "@/components/sop/sopTypes";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Riwayat SOP - GUIDEBOOK ADMINDUK" };

type AuditChange = { field: string; oldValue: unknown; newValue: unknown };
type AuditDetails = { changes?: AuditChange[] };

const actionLabels: Record<string, string> = {
  CREATE: "SOP ditambahkan",
  UPDATE: "SOP diperbarui",
  ARCHIVE: "SOP diarsipkan",
  RESTORE: "SOP dipulihkan dari arsip",
  DELETE: "SOP dihapus",
};

const actionIcons: Record<string, string> = {
  CREATE: "add_circle",
  UPDATE: "edit_note",
  ARCHIVE: "archive",
  RESTORE: "unarchive",
  DELETE: "delete",
};

const fieldLabels: Record<string, string> = {
  category: "Divisi",
  caseType: "Jenis kasus",
  ref: "Referensi",
  title: "Judul SOP",
  classification: "Klasifikasi",
  deadlineBusinessDays: "Tenggat (hari kerja)",
  description: "Deskripsi kasus",
  template: "Templat respons",
  keywords: "Kata kunci",
  isArchived: "Status arsip",
};

function getDetails(value: unknown): AuditDetails {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as AuditDetails;
}

function formatValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "(kosong)";
  if (field === "category") return value === "dafduk" ? "Dafduk" : value === "capil" ? "Capil" : String(value);
  if (field === "caseType" && typeof value === "string" && value in sopCaseTypeLabels) return sopCaseTypeLabels[value as SopCaseType];
  if (field === "isArchived") return value ? "Diarsipkan" : "Aktif";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value, null, 2);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(value);
}

export default async function SopHistoryPage() {
  const session = await auth();
  if (!session?.user || !session.user.isActive) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  const logs = await prisma.sopAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <AppLayout pageLabel="Riwayat SOP">
      <div className="mx-auto w-full max-w-5xl pb-8">
        <div className="mb-6">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#657181]">Data Master / SOP</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#191c1e] sm:text-[32px]">Riwayat SOP</h1>
          <p className="mt-1 text-base text-[#59616d]">Catatan penambahan, perubahan, pengarsipan, pemulihan, dan penghapusan SOP.</p>
        </div>

        <section className="overflow-hidden rounded-xl border border-[#dfe5ed] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#e8ebef] px-5 py-4">
            <div><h2 className="font-semibold text-[#191c1e]">Aktivitas terdokumentasi</h2><p className="mt-0.5 text-xs text-[#727784]">Menampilkan hingga 100 perubahan terakhir</p></div>
            <span className="rounded-full bg-[#edf2ff] px-3 py-1 text-xs font-semibold text-[#3156a0]">{logs.length} catatan</span>
          </div>
          {logs.length ? <ul className="divide-y divide-[#eceef0]">
            {logs.map((log) => {
              const details = getDetails(log.details);
              const changes = Array.isArray(details.changes) ? details.changes : [];
              return <li key={log.id} className="px-5 py-4">
                <div className="flex items-start gap-3 sm:items-center">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${log.action === "DELETE" ? "bg-red-50 text-red-700" : "bg-[#edf2ff] text-[#3156c8]"}`}><Icon name={actionIcons[log.action] ?? "history"} className="text-[20px]" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#191c1e]">{actionLabels[log.action] ?? "Perubahan SOP"}</p>
                    <p className="mt-0.5 break-words text-sm text-[#424752]">{log.sopTitle} <span className="text-xs text-[#727784]">· {log.category === "dafduk" ? "Dafduk" : "Capil"}</span></p>
                    <p className="mt-1 text-xs text-[#727784]">{log.actorName} ({log.actorEmail}) · {formatDate(log.createdAt)}</p>
                  </div>
                </div>
                {changes.length > 0 ? <details className="ml-[52px] mt-3 rounded-lg border border-[#e8ebef] bg-[#f8f9fa]">
                  <summary className="cursor-pointer px-3 py-2.5 text-xs font-semibold text-[#0056B3]">Lihat rincian perubahan ({changes.length})</summary>
                  <div className="flex flex-col gap-3 border-t border-[#e8ebef] p-3">
                    {changes.map((change, index) => <section key={`${change.field}-${index}`} className="rounded-md border border-[#e8ebef] bg-white p-3">
                      <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#424752]">{fieldLabels[change.field] ?? change.field}</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="min-w-0"><p className="mb-1 text-[10px] font-semibold text-[#727784]">Sebelumnya</p><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-[#f8f9fa] p-2.5 text-xs leading-relaxed text-[#424752]">{formatValue(change.field, change.oldValue)}</pre></div>
                        <div className="min-w-0"><p className="mb-1 text-[10px] font-semibold text-[#727784]">Sesudahnya</p><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-[#f8f9fa] p-2.5 text-xs leading-relaxed text-[#191c1e]">{formatValue(change.field, change.newValue)}</pre></div>
                      </div>
                    </section>)}
                  </div>
                </details> : <p className="ml-[52px] mt-3 text-xs text-[#727784]">Tidak ada rincian perubahan pada catatan ini.</p>}
              </li>;
            })}
          </ul> : <p className="px-5 py-12 text-center text-sm text-[#727784]">Belum ada aktivitas SOP yang tercatat.</p>}
        </section>
      </div>
    </AppLayout>
  );
}