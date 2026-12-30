"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { archiveSopCase, deleteArchivedSopCase, restoreSopCase } from "@/app/sop-management/actions";
import Icon from "@/components/ui/Icon";
import Toast from "@/components/ui/Toast";
import SopCaseDetail from "./SopCaseDetail";
import SopCaseList from "./SopCaseList";
import SopFilterBar from "./SopFilterBar";
import {
  countByCategory,
  countCaseTypes,
  countClassifications,
  filterCases,
  tokenize,
  type CategoryFilter,
  type CaseTypeFilter,
  type ClassificationFilter,
} from "./sopFilter";
import { sopCategories, type SopCase, type SopCategory } from "./sopTypes";
import { renderSopTemplate } from "./sopDeadline";

type ToastState = { id: number; icon: string; message: ReactNode; position?: "top-center" | "bottom-right" };
type ArchiveAction = "archive" | "restore" | "delete";

/** Lebar layar (px) mulai dari mana daftar dan detail tampil berdampingan (breakpoint xl). */
const SPLIT_LAYOUT_MIN_WIDTH = 1280;
const CASES_PER_PAGE = 5;

export default function SopDirectory({ cases, holidays, completeYears, allowedCategories = ["dafduk", "capil"], canManage = false, showArchived = false, status, noticeId }: { cases: SopCase[]; holidays: string[]; completeYears: number[]; allowedCategories?: SopCategory[]; canManage?: boolean; showArchived?: boolean; status?: string; noticeId?: string }) {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [caseType, setCaseType] = useState<CaseTypeFilter>("all");
  const [classification, setClassification] = useState<ClassificationFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<{ sopCase: SopCase; action: ArchiveAction } | null>(null);

  useEffect(() => setIsMounted(true), []);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const detailRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<number | null>(null);
  const [deleteHoldProgress, setDeleteHoldProgress] = useState(0);
  const deleteHoldStartedAt = useRef<number | null>(null);
  const deleteHoldInterval = useRef<number | null>(null);
  const deleteHoldCompleted = useRef(false);
  const deleteHoldForm = useRef<HTMLFormElement | null>(null);

  useEffect(() => () => {
    if (deleteHoldInterval.current !== null) window.clearInterval(deleteHoldInterval.current);
  }, []);



  function stopDeleteHold() {
    if (deleteHoldInterval.current !== null) window.clearInterval(deleteHoldInterval.current);
    deleteHoldInterval.current = null;
    deleteHoldStartedAt.current = null;
    if (!deleteHoldCompleted.current) setDeleteHoldProgress(0);
  }

  function startDeleteHold() {
    if (deleteHoldInterval.current !== null) return;
    deleteHoldCompleted.current = false;
    deleteHoldStartedAt.current = performance.now();
    setDeleteHoldProgress(0);
    deleteHoldInterval.current = window.setInterval(() => {
      const startedAt = deleteHoldStartedAt.current;
      if (startedAt === null) return;
      const progress = Math.min(100, ((performance.now() - startedAt) / 1500) * 100);
      setDeleteHoldProgress(progress);
      if (progress >= 100) {
        window.clearInterval(deleteHoldInterval.current!);
        deleteHoldInterval.current = null;
        deleteHoldCompleted.current = true;
        deleteHoldForm.current?.requestSubmit();
      }
    }, 16);
  }



  const tokens = useMemo(() => tokenize(query), [query]);
  const categoryCounts = useMemo(() => countByCategory(cases), [cases]);
  const filtered = useMemo(
    () => filterCases(cases, { query, category, caseType, classification }),
    [cases, query, category, caseType, classification],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / CASES_PER_PAGE));
  const displayedPage = Math.min(currentPage, pageCount);
  const pageCases = filtered.slice(
    (displayedPage - 1) * CASES_PER_PAGE,
    displayedPage * CASES_PER_PAGE,
  );
  const classificationCounts = useMemo(
    () => countClassifications(cases, { query, category, caseType }),
    [cases, query, category, caseType],
  );
  const caseTypeCounts = useMemo(
    () => countCaseTypes(cases, { query, category, classification }),
    [cases, query, category, classification],
  );
  // Detail hanya tampil bila kasus terpilih masih termasuk hasil filter.
  const selectedCase = filtered.find((c) => c.id === selectedId) ?? null;
  const statusMessages: Record<string, string> = {
    created: "Kasus baru berhasil ditambahkan.",
    updated: "Perubahan kasus berhasil disimpan.",
    archived: "SOP berhasil diarsipkan.",
    restored: "SOP berhasil dikembalikan ke daftar aktif.",
    deleted: "SOP dihapus permanen.",
    error: "Aksi gagal dilakukan. Muat ulang halaman lalu coba lagi.",
  };
  const statusMessage = statusMessages[status ?? ""];

  useEffect(() => {
    if (!statusMessage) return;
    setToast({ id: Date.now(), icon: status === "error" ? "warning" : "check_circle", message: statusMessage, position: status === "archived" || status === "restored" ? "top-center" : "bottom-right" });
  }, [status, noticeId, statusMessage]);

  function handleSelect(id: string) {
    const isDeselecting = selectedId === id;
    setSelectedId(isDeselecting ? null : id);
    setCopiedId(null);
    // Pada layar sempit detail berada di bawah daftar, jadi gulir ke panel detail.
    if (!isDeselecting && window.innerWidth < SPLIT_LAYOUT_MIN_WIDTH) {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleReset() {
    setQuery("");
    setCategory("all");
    setCaseType("all");
    setClassification("all");
    setCurrentPage(1);
  }

  async function handleCopy(sopCase: SopCase) {
    const template = renderSopTemplate(sopCase.template, sopCase.deadlineBusinessDays, holidays, completeYears);
    if (!template) return;
    try {
      await navigator.clipboard.writeText(template);
      setCopiedId(sopCase.id);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => {
        setCopiedId((current) => (current === sopCase.id ? null : current));
        copyTimer.current = null;
      }, 1800);
      setToast({
        id: Date.now(),
        icon: "check_circle",
        message: (
          <>
            Templat <strong>{sopCase.title}</strong> berhasil disalin ke clipboard.
          </>
        ),
      });
    } catch {
      setToast({
        id: Date.now(),
        icon: "warning",
        message: "Templat gagal disalin. Blok teks pada kotak templat lalu salin secara manual.",
      });
    }
  }

  return (
    <div className="flex w-full flex-col pb-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#191c1e] sm:text-[32px] sm:leading-10">{showArchived ? "Arsip SOP" : "Direktori SOP"}</h1>
          <p className="max-w-3xl text-base text-[#424752]">Pusat informasi kasus dan templat respons operasional pelayanan administrasi kependudukan.</p>
        </div>
        {canManage && <div className="flex shrink-0 flex-wrap gap-2">
          <button type="button" onClick={() => router.push(showArchived ? "/sop-directory" : "/sop-directory?view=archive")} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#9bb8dc] bg-white px-4 py-2.5 text-sm font-semibold text-[#0056B3] transition-all hover:scale-[1.03] hover:bg-[#edf4ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]">
            <Icon name={showArchived ? "menu_book" : "archive"} className="text-[20px]" /> {showArchived ? "SOP Aktif" : "Lihat Arsip"}
          </button>
          {!showArchived && <button type="button" onClick={() => router.push("/sop-management/new")} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0056B3] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:scale-[1.03] hover:bg-[#003F87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]">
            <Icon name="add" className="text-[20px]" /> Tambah Kasus
          </button>}
        </div>}
      </div>
<div className="mb-4 flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm focus-within:ring-2 focus-within:ring-[#0056B3]/40">
        <Icon name="search" className="ml-2 text-[22px] text-[#727784]" />
        <input
          type="text"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setCurrentPage(1); }}
          aria-label="Cari kasus, persyaratan, atau permasalahan"
          placeholder="Cari kasus, persyaratan, atau permasalahan..."
          className="w-full bg-transparent text-base text-[#191c1e] placeholder:text-[#727784] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(""); setCurrentPage(1); }}
            aria-label="Hapus pencarian"
            className="rounded p-1 text-[#727784] transition-colors hover:bg-[#eceef0] hover:text-[#191c1e] focus-visible:outline-2 focus-visible:outline-[#0056B3]"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {sopCategories.filter((meta) => allowedCategories.includes(meta.key)).map((meta) => {
          const active = category === meta.key;
          return (
            <button
              key={meta.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCategory(active ? "all" : meta.key);
                setCaseType("all");
                setCurrentPage(1);
              }}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:scale-[1.01] hover:border-[#0056B3] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3] ${
                active ? "border-[#0056B3] bg-[#d7e2ff]/40" : "border-[#c2c6d4]/40 bg-white"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  active ? "bg-[#003F87] text-white" : "bg-[#d7e2ff] text-[#001a40]"
                }`}
              >
                <Icon name={meta.icon} className="text-[20px]" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold text-[#191c1e]">
                  {meta.label} — {meta.subtitle}
                </span>
                <span className="text-xs text-[#424752]">
                  {categoryCounts[meta.key]} catatan terdokumentasi
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mb-5 mt-2 text-xs text-[#727784]">
        Jumlah menunjukkan catatan yang saat ini terkumpul, bukan keseluruhan kasus operasional.
      </p>

      <SopFilterBar
        classification={classification}
        onChange={(value) => { setClassification(value); setCurrentPage(1); }}
        counts={classificationCounts}
        category={category}
        caseType={caseType}
        onCaseTypeChange={(value) => { setCaseType(value); setCurrentPage(1); }}
        caseTypeCounts={caseTypeCounts}
        shown={filtered.length}
        total={cases.length}
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <SopCaseList
            cases={pageCases}
            tokens={tokens}
            selectedId={selectedCase?.id ?? null}
            onSelect={handleSelect}
            onReset={handleReset}
            onEdit={canManage && !showArchived ? (item) => router.push("/sop-management/" + encodeURIComponent(item.id) + "/edit") : undefined}
            onArchive={canManage && !showArchived ? (item) => setArchiveTarget({ sopCase: item, action: "archive" }) : undefined}
            onRestore={canManage && showArchived ? (item) => setArchiveTarget({ sopCase: item, action: "restore" }) : undefined}
            onDelete={canManage && showArchived ? (item) => setArchiveTarget({ sopCase: item, action: "delete" }) : undefined}
          />
          {filtered.length > CASES_PER_PAGE && (
            <nav aria-label="Navigasi halaman daftar SOP" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 shadow-sm">
              <p className="text-sm text-[#59616d]">
                Menampilkan {(displayedPage - 1) * CASES_PER_PAGE + 1}–{Math.min(displayedPage * CASES_PER_PAGE, filtered.length)} dari {filtered.length} kasus
              </p>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setCurrentPage(Math.max(1, displayedPage - 1))} disabled={displayedPage === 1} aria-label="Halaman sebelumnya" title="Halaman sebelumnya" className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#c2c6d4] text-[#424752] transition-colors hover:bg-[#edf4ff] disabled:cursor-not-allowed disabled:opacity-45">
                  <Icon name="chevron_left" className="text-[20px]" />
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => (
                  <button key={page} type="button" onClick={() => setCurrentPage(page)} aria-label={`Halaman ${page}`} aria-current={displayedPage === page ? "page" : undefined} className={`h-9 min-w-9 rounded-md px-2 text-sm font-semibold transition-colors ${displayedPage === page ? "bg-[#0056B3] text-white" : "text-[#424752] hover:bg-[#edf4ff]"}`}>
                    {page}
                  </button>
                ))}
                <button type="button" onClick={() => setCurrentPage(Math.min(pageCount, displayedPage + 1))} disabled={displayedPage === pageCount} aria-label="Halaman berikutnya" title="Halaman berikutnya" className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#c2c6d4] text-[#424752] transition-colors hover:bg-[#edf4ff] disabled:cursor-not-allowed disabled:opacity-45">
                  <Icon name="chevron_right" className="text-[20px]" />
                </button>
              </div>
            </nav>
          )}
        </div>
        <div ref={detailRef} className="scroll-mt-20 xl:sticky xl:top-20 xl:col-span-5">
          <SopCaseDetail
            sopCase={selectedCase}
            onCopy={handleCopy}
            copied={selectedCase?.id === copiedId}
            holidays={holidays}
            completeYears={completeYears}
            canViewHistory={canManage}
          />
        </div>
      </div>

      {archiveTarget && isMounted && createPortal((
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setArchiveTarget(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="archive-case-title" className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <button type="button" aria-label="Tutup konfirmasi" onClick={() => { stopDeleteHold(); setArchiveTarget(null); }} className="absolute right-4 top-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#59616d] hover:bg-[#f2f4f6]"><Icon name="close" className="text-[18px]" /></button>
            <div className="flex items-start gap-3 pr-8">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${archiveTarget.action === "delete" ? "bg-red-50 text-red-700" : "bg-[#edf4ff] text-[#0056B3]"}`}><Icon name={archiveTarget.action === "delete" ? "delete" : archiveTarget.action === "restore" ? "unarchive" : "archive"} className="text-[20px]" /></span>
              <div><h2 id="archive-case-title" className="text-lg font-semibold text-[#191c1e]">{archiveTarget.action === "delete" ? "Hapus SOP ini?" : archiveTarget.action === "restore" ? "Kembalikan SOP ini?" : "Arsipkan SOP ini?"}</h2><p className="mt-2 text-sm leading-relaxed text-[#424752]">{archiveTarget.action === "delete" ? <>SOP “{archiveTarget.sopCase.title}” beserta templatnya akan dihapus permanen. Data yang dihapus tidak dapat dipulihkan. Tahan tombol hapus sampai indikator penuh untuk melanjutkan.</> : <>“{archiveTarget.sopCase.title}” {archiveTarget.action === "restore" ? "akan dikembalikan ke daftar SOP aktif." : "akan dipindahkan ke arsip dan tidak tampil untuk pengguna Magang."}</>}</p></div>
            </div>
            <form ref={deleteHoldForm} action={archiveTarget.action === "delete" ? deleteArchivedSopCase : archiveTarget.action === "restore" ? restoreSopCase : archiveSopCase} className="mt-6 flex justify-center">
              <input type="hidden" name="id" value={archiveTarget.sopCase.id} />

              {archiveTarget.action === "delete" ? <button type="button" aria-label={`Tahan untuk menghapus ${archiveTarget.sopCase.title}`} onPointerDown={(event) => { if (event.button === 0) startDeleteHold(); }} onPointerUp={stopDeleteHold} onPointerCancel={stopDeleteHold} onPointerLeave={stopDeleteHold} onBlur={stopDeleteHold} onKeyDown={(event) => { if ((event.key === " " || event.key === "Enter") && !event.repeat) { event.preventDefault(); startDeleteHold(); } }} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); stopDeleteHold(); } }} className="relative isolate flex h-10 w-full cursor-pointer items-center justify-center overflow-hidden rounded-full border border-[#e3e5e8] bg-[#f1f2f4] px-4 text-xs font-semibold text-[#8b3a45] touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"><span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#f0c7cd] transition-[width] duration-75" style={{ width: `${deleteHoldProgress}%` }} /><span className="relative z-10">Tahan untuk hapus</span></button> : <button type="submit" className="rounded-lg bg-[#0056B3] px-4 py-2 text-sm font-semibold text-white hover:bg-[#003F87]">{archiveTarget.action === "restore" ? "Kembalikan" : "Arsipkan"}</button>}
            </form>
          </section>
        </div>
      ), document.body)}

      {toast && (
        <Toast key={toast.id} icon={toast.icon} position={toast.position} onClose={closeToast}>
          {toast.message}
        </Toast>
      )}
    </div>
  );
}
