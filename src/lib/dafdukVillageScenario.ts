import type { Prisma } from "@/generated/prisma";
import { defaultDafdukVillageConfig, dafdukVillageDocuments, DAFDUK_VILLAGE_KEY, isDafdukConditionStatus, type DafdukCondition, type DafdukDocumentKey, type DafdukScenarioConfig, type DafdukVillageConfig } from "@/components/dafduk/dafdukVillageData";
import { prisma } from "@/lib/prisma";
import { dafdukRegionDefinitions, getDefaultDafdukRegionConfig, type DafdukRegion } from "@/components/dafduk/dafdukRegionData";
import { dafdukArrivalDocuments, defaultDafdukArrivalConfig, DAFDUK_ARRIVAL_KEY } from "@/components/dafduk/dafdukArrivalData";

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

export async function getDafdukRegionConfig(region: DafdukRegion): Promise<DafdukScenarioConfig> {
  const definition = dafdukRegionDefinitions[region];
  const defaults = getDefaultDafdukRegionConfig(definition);
  let row = await prisma.dafdukScenarioConfig.findUnique({ where: { key: definition.scenarioKey } });
  if (!row) {
    try {
      row = await prisma.dafdukScenarioConfig.create({
        data: {
          key: definition.scenarioKey,
          opening: defaults.opening,
          closing: defaults.closing,
          documentTitles: JSON.parse(JSON.stringify(defaults.documentTitles)) as Prisma.InputJsonValue,
          conditionsByDocument: JSON.parse(JSON.stringify(defaults.conditionsByDocument)) as Prisma.InputJsonValue,
          version: 1,
        },
      });
    } catch {
      row = await prisma.dafdukScenarioConfig.findUnique({ where: { key: definition.scenarioKey } });
      if (!row) throw new Error(`Konfigurasi verifikasi ${definition.label} belum tersedia.`);
    }
  }
  const titles = row.documentTitles && typeof row.documentTitles === "object" && !Array.isArray(row.documentTitles) ? row.documentTitles as Record<string, Prisma.JsonValue> : {};
  const source = row.conditionsByDocument && typeof row.conditionsByDocument === "object" && !Array.isArray(row.conditionsByDocument) ? row.conditionsByDocument as Record<string, Prisma.JsonValue> : {};
  const documentTitles: Partial<Record<DafdukDocumentKey, string>> = {};
  const conditionsByDocument: Partial<Record<DafdukDocumentKey, DafdukCondition[]>> = {};
  for (const doc of definition.documents) {
    const title = titles[doc.key];
    documentTitles[doc.key] = typeof title === "string" && title.trim() ? title.trim() : defaults.documentTitles[doc.key] ?? doc.title;
    const list = source[doc.key];
    const normalized = Array.isArray(list) ? list.flatMap((value): DafdukCondition[] => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return [];
      const item = value as Record<string, Prisma.JsonValue>;
      if (typeof item.id !== "string" || typeof item.name !== "string" || typeof item.status !== "string" || !isDafdukConditionStatus(item.status) || typeof item.instruction !== "string" || typeof item.active !== "boolean" || typeof item.sortOrder !== "number") return [];
      return [{ id: item.id, name: item.name, description: typeof item.description === "string" ? item.description : "", status: item.status, instruction: item.instruction, active: item.active, sortOrder: item.sortOrder }];
    }) : defaults.conditionsByDocument[doc.key] ?? [];
    conditionsByDocument[doc.key] = normalized.sort((first, second) => first.sortOrder - second.sortOrder);
  }
  return { opening: row.opening, closing: row.closing, documentTitles, conditionsByDocument, version: row.version };
}


export async function getDafdukArrivalConfig(): Promise<DafdukScenarioConfig> {
  let row = await prisma.dafdukScenarioConfig.findUnique({ where: { key: DAFDUK_ARRIVAL_KEY } });
  if (!row) {
    try {
      row = await prisma.dafdukScenarioConfig.create({
        data: {
          key: DAFDUK_ARRIVAL_KEY,
          opening: defaultDafdukArrivalConfig.opening,
          closing: defaultDafdukArrivalConfig.closing,
          documentTitles: JSON.parse(JSON.stringify(defaultDafdukArrivalConfig.documentTitles)) as Prisma.InputJsonValue,
          conditionsByDocument: JSON.parse(JSON.stringify(defaultDafdukArrivalConfig.conditionsByDocument)) as Prisma.InputJsonValue,
          version: 1,
        },
      });
    } catch {
      row = await prisma.dafdukScenarioConfig.findUnique({ where: { key: DAFDUK_ARRIVAL_KEY } });
      if (!row) throw new Error("Konfigurasi verifikasi Pindah Datang belum tersedia.");
    }
  }
  const titles = row.documentTitles && typeof row.documentTitles === "object" && !Array.isArray(row.documentTitles) ? row.documentTitles as Record<string, Prisma.JsonValue> : {};
  const source = row.conditionsByDocument && typeof row.conditionsByDocument === "object" && !Array.isArray(row.conditionsByDocument) ? row.conditionsByDocument as Record<string, Prisma.JsonValue> : {};
  const documentTitles: Partial<Record<DafdukDocumentKey, string>> = {};
  const conditionsByDocument: Partial<Record<DafdukDocumentKey, DafdukCondition[]>> = {};
  for (const doc of dafdukArrivalDocuments) {
    const title = titles[doc.key];
    documentTitles[doc.key] = typeof title === "string" && title.trim() ? title.trim() : defaultDafdukArrivalConfig.documentTitles[doc.key] ?? doc.title;
    const list = source[doc.key];
    const normalized = Array.isArray(list) ? list.flatMap((value): DafdukCondition[] => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return [];
      const item = value as Record<string, Prisma.JsonValue>;
      if (typeof item.id !== "string" || typeof item.name !== "string" || typeof item.status !== "string" || !isDafdukConditionStatus(item.status) || typeof item.instruction !== "string" || typeof item.active !== "boolean" || typeof item.sortOrder !== "number") return [];
      return [{ id: item.id, name: item.name, description: typeof item.description === "string" ? item.description : "", status: item.status, instruction: item.instruction, active: item.active, sortOrder: item.sortOrder }];
    }) : defaultDafdukArrivalConfig.conditionsByDocument[doc.key] ?? [];
    conditionsByDocument[doc.key] = normalized.sort((first, second) => first.sortOrder - second.sortOrder);
  }
  return { opening: row.opening, closing: row.closing, documentTitles, conditionsByDocument, version: row.version };
}