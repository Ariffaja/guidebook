import type { Prisma } from "@/generated/prisma";
import { defaultDafdukVillageConfig, dafdukVillageDocuments, DAFDUK_VILLAGE_KEY, isDafdukConditionStatus, type DafdukCondition, type DafdukDocumentKey, type DafdukVillageConfig } from "@/components/dafduk/dafdukVillageData";
import { prisma } from "@/lib/prisma";

export async function getDafdukVillageConfig(): Promise<DafdukVillageConfig> {
  let row = await prisma.dafdukScenarioConfig.findUnique({ where: { key: DAFDUK_VILLAGE_KEY } });
  if (!row) {
    try {
      row = await prisma.dafdukScenarioConfig.create({
        data: {
          key: DAFDUK_VILLAGE_KEY,
          opening: defaultDafdukVillageConfig.opening,
          closing: defaultDafdukVillageConfig.closing,
          documentTitles: JSON.parse(JSON.stringify(defaultDafdukVillageConfig.documentTitles)) as Prisma.InputJsonValue,
          conditionsByDocument: JSON.parse(JSON.stringify(defaultDafdukVillageConfig.conditionsByDocument)) as Prisma.InputJsonValue,
          version: 1,
        },
      });
    } catch {
      row = await prisma.dafdukScenarioConfig.findUnique({ where: { key: DAFDUK_VILLAGE_KEY } });
      if (!row) throw new Error("Konfigurasi verifikasi Dafduk belum tersedia.");
    }
  }
  const titles = row.documentTitles && typeof row.documentTitles === "object" && !Array.isArray(row.documentTitles) ? row.documentTitles as Record<string, Prisma.JsonValue> : {};
  const source = row.conditionsByDocument && typeof row.conditionsByDocument === "object" && !Array.isArray(row.conditionsByDocument) ? row.conditionsByDocument as Record<string, Prisma.JsonValue> : {};
  const conditionsByDocument = Object.fromEntries(dafdukVillageDocuments.map(({ key }) => {
    const list = source[key];
    const normalized: DafdukCondition[] = Array.isArray(list) ? list.flatMap((value): DafdukCondition[] => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return [];
      const item = value as Record<string, Prisma.JsonValue>;
      if (typeof item.id !== "string" || typeof item.name !== "string" || typeof item.status !== "string" || !isDafdukConditionStatus(item.status) || typeof item.instruction !== "string" || typeof item.active !== "boolean" || typeof item.sortOrder !== "number") return [];
      return [{ id: item.id, name: item.name, description: typeof item.description === "string" ? item.description : "", status: item.status, instruction: item.instruction, active: item.active, sortOrder: item.sortOrder }];
    }) : defaultDafdukVillageConfig.conditionsByDocument[key];
    return [key, normalized.sort((a,b) => a.sortOrder - b.sortOrder)];
  })) as Record<DafdukDocumentKey, DafdukCondition[]>;
  const documentTitles = Object.fromEntries(dafdukVillageDocuments.map(({ key }) => {
    const title = titles[key];
    return [key, typeof title === "string" && title.trim() ? title.trim() : defaultDafdukVillageConfig.documentTitles[key]];
  })) as Record<DafdukDocumentKey, string>;
  return { opening: row.opening, closing: row.closing, documentTitles, conditionsByDocument, version: row.version };
}

