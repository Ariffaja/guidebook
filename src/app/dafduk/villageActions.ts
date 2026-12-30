"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@/generated/prisma";
import { auth } from "../../../auth";
import { getSopAccess } from "@/lib/sopAccess";
import { prisma } from "@/lib/prisma";
import { DAFDUK_VILLAGE_KEY, dafdukVillageDocuments, isDafdukConditionStatus, type DafdukCondition, type DafdukDocumentKey } from "@/components/dafduk/dafdukVillageData";
import { dafdukRegionDefinitions } from "@/components/dafduk/dafdukRegionData";
import { DAFDUK_ARRIVAL_KEY, dafdukArrivalDocuments } from "@/components/dafduk/dafdukArrivalData";

export type DafdukVillageActionState = { error?: string; success?: string; version?: number };

async function requireDafdukManager() {
  const session = await auth();
  if (!session?.user || !session.user.isActive) redirect("/login");
  if (session.user.role === "ADMIN") return session.user;
  if (session.user.role === "MENTOR") {
    const access = await getSopAccess(Number(session.user.id));
    if (access?.categories.includes("dafduk")) return session.user;
  }
  redirect("/");
}

export async function saveDafdukVillageConfig(_previous: DafdukVillageActionState, formData: FormData): Promise<DafdukVillageActionState> {
  const actor = await requireDafdukManager();
  let raw: unknown;
  try { raw = JSON.parse(String(formData.get("config") ?? "")); } catch { return { error: "Konfigurasi tidak valid." }; }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "Konfigurasi tidak valid." };
  const value = raw as Record<string, unknown>;
  const version = Number(value.version);
  const opening = typeof value.opening === "string" ? value.opening.trim() : "";
  const closing = typeof value.closing === "string" ? value.closing.trim() : "";
  if (!Number.isInteger(version) || version < 1) return { error: "Versi konfigurasi tidak valid. Muat ulang halaman." };
  if (!opening || opening.length > 1000 || !closing || closing.length > 1000) return { error: "Template pembuka dan penutup wajib diisi (maksimal 1.000 karakter)." };
  const titlesValue = value.documentTitles as Record<string, unknown> | undefined;
  const conditionsValue = value.conditionsByDocument as Record<string, unknown> | undefined;
  const documentTitles = {} as Record<DafdukDocumentKey, string>;
  const conditionsByDocument = {} as Record<DafdukDocumentKey, DafdukCondition[]>;
  const usedIds = new Set<string>();
  for (const doc of dafdukVillageDocuments) {
    const title = typeof titlesValue?.[doc.key] === "string" ? (titlesValue[doc.key] as string).trim() : "";
    const list = conditionsValue?.[doc.key];
    if (!title || title.length > 120) return { error: `Judul ${doc.title} wajib diisi (maksimal 120 karakter).` };
    if (!Array.isArray(list) || list.length === 0 || list.length > 30) return { error: `Dokumen ${doc.title} harus memiliki 1 sampai 30 kondisi.` };
    documentTitles[doc.key] = title;
    const names = new Set<string>();
    const conditions: DafdukCondition[] = [];
    for (const item of list) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return { error: `Kondisi ${doc.title} tidak valid.` };
      const row = item as Record<string, unknown>;
      const id = typeof row.id === "string" ? row.id.trim() : "";
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const description = typeof row.description === "string" ? row.description.trim() : "";
      const instruction = typeof row.instruction === "string" ? row.instruction.trim() : "";
      if (!id || id.length > 64 || usedIds.has(id)) return { error: "ID kondisi tidak valid atau duplikat." };
      if (!name || name.length > 120) return { error: `Nama kondisi ${doc.title} wajib diisi (maksimal 120 karakter).` };
      if (typeof row.status !== "string" || !isDafdukConditionStatus(row.status)) return { error: `Status kondisi ${name} tidak valid.` };
      if (typeof row.active !== "boolean") return { error: `Status aktif kondisi ${name} tidak valid.` };
      if (description.length > 500) return { error: `Deskripsi kondisi ${name} maksimal 500 karakter.` };
      if (instruction.length > 1000) return { error: `Arahan kondisi ${name} maksimal 1.000 karakter.` };
      const normalized = name.toLocaleLowerCase("id-ID");
      if (names.has(normalized)) return { error: `Nama kondisi ${name} terduplikasi pada ${doc.title}.` };
      names.add(normalized); usedIds.add(id);
      conditions.push({ id, name, description, status: row.status, instruction, active: row.active, sortOrder: conditions.length });
    }
    if (!conditions.some((condition) => condition.active)) return { error: `Dokumen ${doc.title} harus memiliki kondisi aktif.` };
    conditionsByDocument[doc.key] = conditions;
  }
  const current = await prisma.dafdukScenarioConfig.findUnique({ where: { key: DAFDUK_VILLAGE_KEY } });
  if (!current || current.version !== version) return { error: "Ada perubahan lebih baru. Muat ulang halaman sebelum menyimpan." };
  const beforeState = JSON.parse(JSON.stringify({ opening: current.opening, closing: current.closing, documentTitles: current.documentTitles, conditionsByDocument: current.conditionsByDocument })) as Prisma.InputJsonValue;
  const after = { opening, closing, documentTitles, conditionsByDocument };
  try {
    const saved = await prisma.$transaction(async (tx) => {
      const updated = await tx.dafdukScenarioConfig.updateMany({ where: { key: DAFDUK_VILLAGE_KEY, version }, data: { opening, closing, documentTitles: JSON.parse(JSON.stringify(documentTitles)) as Prisma.InputJsonValue, conditionsByDocument: JSON.parse(JSON.stringify(conditionsByDocument)) as Prisma.InputJsonValue, version: { increment: 1 } } });
      if (updated.count !== 1) return false;
      await tx.dafdukScenarioAuditLog.create({ data: { id: randomUUID(), scenarioKey: DAFDUK_VILLAGE_KEY, actorUserId: Number(actor.id), actorName: actor.name?.trim() || "Pengguna", actorEmail: actor.email ?? "", beforeState, afterState: JSON.parse(JSON.stringify(after)) as Prisma.InputJsonValue } });
      return true;
    }, { isolationLevel: "ReadCommitted" });
    if (!saved) return { error: "Ada perubahan lebih baru. Muat ulang halaman sebelum menyimpan." };
  } catch (error) { console.error("Gagal menyimpan kondisi verifikasi Dafduk:", error); return { error: "Konfigurasi gagal disimpan. Periksa koneksi database." }; }
  revalidatePath("/dafduk/pindah-keluar");
  revalidatePath("/dafduk/pindah-keluar/klasifikasi/dalam-desa-kelurahan");
  return { success: "Konfigurasi verifikasi berhasil disimpan.", version: version + 1 };
}

export async function saveDafdukRegionConfig(_previous: DafdukVillageActionState, formData: FormData): Promise<DafdukVillageActionState> {
  const actor = await requireDafdukManager();
  const scenarioKey = String(formData.get("scenarioKey") ?? "");
  const isArrival = scenarioKey === DAFDUK_ARRIVAL_KEY;
  const definition = Object.values(dafdukRegionDefinitions).find((item) => item.scenarioKey === scenarioKey);
  if (!definition && !isArrival) return { error: "Konfigurasi Dafduk tidak valid." };
  const documents = isArrival ? dafdukArrivalDocuments : definition!.documents;
  let raw: unknown;
  try { raw = JSON.parse(String(formData.get("config") ?? "")); } catch { return { error: "Konfigurasi tidak valid." }; }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "Konfigurasi tidak valid." };
  const value = raw as Record<string, unknown>;
  const version = Number(value.version);
  const opening = typeof value.opening === "string" ? value.opening.trim() : "";
  const closing = typeof value.closing === "string" ? value.closing.trim() : "";
  if (!Number.isInteger(version) || version < 1) return { error: "Versi konfigurasi tidak valid. Muat ulang halaman." };
  if (!opening || opening.length > 1000 || !closing || closing.length > 1000) return { error: "Template pembuka dan penutup wajib diisi (maksimal 1.000 karakter)." };
  const titlesValue = value.documentTitles as Record<string, unknown> | undefined;
  const conditionsValue = value.conditionsByDocument as Record<string, unknown> | undefined;
  const documentTitles: Partial<Record<DafdukDocumentKey, string>> = {};
  const conditionsByDocument: Partial<Record<DafdukDocumentKey, DafdukCondition[]>> = {};
  const usedIds = new Set<string>();
  for (const doc of documents) {
    const title = typeof titlesValue?.[doc.key] === "string" ? (titlesValue[doc.key] as string).trim() : "";
    const list = conditionsValue?.[doc.key];
    if (!title || title.length > 120) return { error: `Judul ${doc.title} wajib diisi (maksimal 120 karakter).` };
    if (!Array.isArray(list) || list.length === 0 || list.length > 30) return { error: `Dokumen ${doc.title} harus memiliki 1 sampai 30 kondisi.` };
    documentTitles[doc.key] = title;
    const names = new Set<string>();
    const conditions: DafdukCondition[] = [];
    for (const item of list) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return { error: `Kondisi ${doc.title} tidak valid.` };
      const row = item as Record<string, unknown>;
      const id = typeof row.id === "string" ? row.id.trim() : "";
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const description = typeof row.description === "string" ? row.description.trim() : "";
      const instruction = typeof row.instruction === "string" ? row.instruction.trim() : "";
      if (!id || id.length > 64 || usedIds.has(id)) return { error: "ID kondisi tidak valid atau duplikat." };
      if (!name || name.length > 120) return { error: `Nama kondisi ${doc.title} wajib diisi (maksimal 120 karakter).` };
      if (typeof row.status !== "string" || !isDafdukConditionStatus(row.status)) return { error: `Status kondisi ${name} tidak valid.` };
      if (typeof row.active !== "boolean") return { error: `Status aktif kondisi ${name} tidak valid.` };
      if (description.length > 500) return { error: `Deskripsi kondisi ${name} maksimal 500 karakter.` };
      if (instruction.length > 1000) return { error: `Arahan kondisi ${name} maksimal 1.000 karakter.` };
      const normalized = name.toLocaleLowerCase("id-ID");
      if (names.has(normalized)) return { error: `Nama kondisi ${name} terduplikasi pada ${doc.title}.` };
      names.add(normalized);
      usedIds.add(id);
      conditions.push({ id, name, description, status: row.status, instruction, active: row.active, sortOrder: conditions.length });
    }
    if (!conditions.some((condition) => condition.active)) return { error: `Dokumen ${doc.title} harus memiliki kondisi aktif.` };
    conditionsByDocument[doc.key] = conditions;
  }
  const current = await prisma.dafdukScenarioConfig.findUnique({ where: { key: scenarioKey } });
  if (!current || current.version !== version) return { error: "Ada perubahan lebih baru. Muat ulang halaman sebelum menyimpan." };
  const beforeState = JSON.parse(JSON.stringify({ opening: current.opening, closing: current.closing, documentTitles: current.documentTitles, conditionsByDocument: current.conditionsByDocument })) as Prisma.InputJsonValue;
  const after = { opening, closing, documentTitles, conditionsByDocument };
  try {
    const saved = await prisma.$transaction(async (tx) => {
      const updated = await tx.dafdukScenarioConfig.updateMany({ where: { key: scenarioKey, version }, data: { opening, closing, documentTitles: JSON.parse(JSON.stringify(documentTitles)) as Prisma.InputJsonValue, conditionsByDocument: JSON.parse(JSON.stringify(conditionsByDocument)) as Prisma.InputJsonValue, version: { increment: 1 } } });
      if (updated.count !== 1) return false;
      await tx.dafdukScenarioAuditLog.create({ data: { id: randomUUID(), scenarioKey, actorUserId: Number(actor.id), actorName: actor.name?.trim() || "Pengguna", actorEmail: actor.email ?? "", beforeState, afterState: JSON.parse(JSON.stringify(after)) as Prisma.InputJsonValue } });
      return true;
    }, { isolationLevel: "ReadCommitted" });
    if (!saved) return { error: "Ada perubahan lebih baru. Muat ulang halaman sebelum menyimpan." };
  } catch (error) {
    console.error("Gagal menyimpan kondisi verifikasi Dafduk:", error);
    return { error: "Konfigurasi gagal disimpan. Periksa koneksi database." };
  }
  if (isArrival) revalidatePath("/dafduk/pindah-datang");
  else {
    revalidatePath(`/dafduk/pindah-keluar/klasifikasi/${definition!.region}`);
    revalidatePath("/dafduk/pindah-keluar");
  }
  return { success: "Konfigurasi verifikasi berhasil disimpan.", version: version + 1 };
}




