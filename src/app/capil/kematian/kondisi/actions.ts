"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@/generated/prisma";
import { auth } from "../../../../../auth";
import { deathVerificationDocuments, isDeathConditionStatus, type DeathAttachmentCondition, type DeathDocumentKey } from "@/components/capil/kematian/deathVerificationData";
import { DEATH_SCENARIO_KEY } from "@/components/capil/kematian/deathVerificationData";
import { getDeathScenarioConfig } from "@/lib/deathScenario";
import { getSopAccess } from "@/lib/sopAccess";
import { prisma } from "@/lib/prisma";

export type DeathScenarioFormState = { error?: string; success?: string; version?: number };

async function requireDeathScenarioManager() {
  const session = await auth();
  if (!session?.user || !session.user.isActive) redirect("/login");
  if (session.user.role === "ADMIN") return session.user;
  if (session.user.role === "MENTOR") {
    const access = await getSopAccess(Number(session.user.id));
    if (access?.categories.includes("capil")) return session.user;
  }
  redirect("/");
}

function readPayload(formData: FormData):
  | { error: string }
  | { data: { opening: string; closing: string; documentTitles: Record<DeathDocumentKey, string>; conditionsByDocument: Record<DeathDocumentKey, DeathAttachmentCondition[]>; version: number } } {
  const opening = String(formData.get("opening") ?? "").trim();
  const closing = String(formData.get("closing") ?? "").trim();
  const rawVersion = Number(formData.get("version"));
  const rawTitles = String(formData.get("documentTitles") ?? "");
  const rawConditions = String(formData.get("conditionsByDocument") ?? "");
  if (!opening || opening.length > 1000) return { error: "Kalimat pembuka wajib diisi dan maksimal 1.000 karakter." };
  if (!closing || closing.length > 1000) return { error: "Kalimat penutup wajib diisi dan maksimal 1.000 karakter." };
  if (!Number.isInteger(rawVersion) || rawVersion < 1) return { error: "Versi konfigurasi tidak valid. Muat ulang halaman." };

  let parsed: unknown;
  try { parsed = JSON.parse(rawConditions); } catch { return { error: "Daftar kondisi tidak valid." }; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { error: "Daftar kondisi tidak valid." };

  let parsedTitles: unknown;
  try { parsedTitles = JSON.parse(rawTitles); } catch { return { error: "Judul dokumen tidak valid." }; }
  if (!parsedTitles || typeof parsedTitles !== "object" || Array.isArray(parsedTitles)) return { error: "Judul dokumen tidak valid." };

  const conditionsByDocument = {} as Record<DeathDocumentKey, DeathAttachmentCondition[]>;
  const documentTitles = {} as Record<DeathDocumentKey, string>;
  const usedIds = new Set<string>();
  for (const document of deathVerificationDocuments) {
    const title = typeof (parsedTitles as Record<string, unknown>)[document.key] === "string"
      ? ((parsedTitles as Record<string, string>)[document.key]).trim()
      : "";
    if (!title || title.length > 120) return { error: `Judul ${document.title} wajib diisi (maksimal 120 karakter).` };
    documentTitles[document.key] = title;
    const values = (parsed as Record<string, unknown>)[document.key];
    if (!Array.isArray(values) || values.length === 0 || values.length > 30) {
      return { error: `Dokumen ${document.title} harus memiliki 1 sampai 30 kondisi.` };
    }
    const conditions: DeathAttachmentCondition[] = [];
    const names = new Set<string>();
    for (const value of values) {
      if (!value || typeof value !== "object" || Array.isArray(value)) return { error: `Kondisi dokumen ${document.title} tidak valid.` };
      const row = value as Record<string, unknown>;
      const id = typeof row.id === "string" ? row.id.trim() : "";
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const status = typeof row.status === "string" ? row.status : "";
      const instruction = typeof row.instruction === "string" ? row.instruction.trim() : "";
      if (typeof row.active !== "boolean") return { error: `Status aktif untuk kondisi ${name || "baru"} tidak valid.` };
      const active = row.active === true;
      if (!id || id.length > 64 || usedIds.has(id)) return { error: "ID kondisi tidak valid atau duplikat. Muat ulang halaman." };
      if (!name || name.length > 120) return { error: `Nama kondisi ${document.title} wajib diisi (maksimal 120 karakter).` };
      if (!isDeathConditionStatus(status)) return { error: `Pilih status Valid, BTL, atau TDP untuk ${name}.` };
      if (instruction.length > 1000) return { error: `Arahan kondisi ${name} maksimal 1.000 karakter.` };
      if (status !== "VALID" && active && !instruction) return { error: `Arahan untuk kondisi ${name} wajib diisi.` };
      const normalizedName = name.toLocaleLowerCase("id-ID");
      if (names.has(normalizedName)) return { error: `Nama kondisi ${name} terduplikasi pada ${document.title}.` };
      names.add(normalizedName);
      usedIds.add(id);
      conditions.push({ id, name, status, instruction, active, sortOrder: conditions.length });
    }
    if (!conditions.some((condition) => condition.active && condition.status === "VALID")) {
      return { error: `Dokumen ${document.title} harus memiliki sedikitnya satu kondisi Valid yang aktif.` };
    }
    conditionsByDocument[document.key] = conditions;
  }

  return { data: { opening, closing, documentTitles, conditionsByDocument, version: rawVersion } };
}

export async function saveDeathScenarioConfig(
  _previous: DeathScenarioFormState,
  formData: FormData,
): Promise<DeathScenarioFormState> {
  const actor = await requireDeathScenarioManager();
  const parsed = readPayload(formData);
  if ("error" in parsed) return parsed;
  const current = await getDeathScenarioConfig();
  if (current.version !== parsed.data.version) {
    return { error: "Ada mentor lain yang lebih dulu mengubah konfigurasi. Muat ulang sebelum menyimpan." };
  }

  const beforeState = JSON.parse(JSON.stringify(current)) as Prisma.InputJsonValue;
  const nextConfig = {
    opening: parsed.data.opening,
    closing: parsed.data.closing,
    documentTitles: parsed.data.documentTitles,
    conditionsByDocument: parsed.data.conditionsByDocument,
  };
  const afterState = JSON.parse(JSON.stringify(nextConfig)) as Prisma.InputJsonValue;

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const update = await tx.capilDeathScenarioConfig.updateMany({
        where: { key: DEATH_SCENARIO_KEY, version: parsed.data.version },
        data: {
          opening: parsed.data.opening,
          closing: parsed.data.closing,
          documentTitles: JSON.parse(JSON.stringify(parsed.data.documentTitles)) as Prisma.InputJsonValue,
          conditionsByDocument: JSON.parse(JSON.stringify(parsed.data.conditionsByDocument)) as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });
      if (update.count !== 1) return false;
      await tx.capilDeathScenarioAuditLog.create({
        data: {
          id: randomUUID(),
          scenarioKey: DEATH_SCENARIO_KEY,
          actorUserId: Number(actor.id),
          actorName: actor.name?.trim() || "Pengguna",
          actorEmail: actor.email ?? "",
          beforeState,
          afterState,
        },
      });
      return true;
    }, { isolationLevel: "ReadCommitted" });
    if (!saved) return { error: "Ada mentor lain yang lebih dulu mengubah konfigurasi. Muat ulang sebelum menyimpan." };
  } catch (error) {
    console.error("Gagal menyimpan konfigurasi verifikasi kematian:", error);
    return { error: "Konfigurasi gagal disimpan. Periksa koneksi database lalu coba lagi." };
  }

  revalidatePath("/capil");
  return { success: "Konfigurasi kondisi lampiran berhasil disimpan.", version: parsed.data.version + 1 };
}
