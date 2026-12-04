import type { Prisma } from "@/generated/prisma";
import {
  DEATH_SCENARIO_KEY,
  defaultDeathScenarioConfig,
  deathVerificationDocuments,
  isDeathConditionStatus,
  type DeathAttachmentCondition,
  type DeathDocumentKey,
  type DeathScenarioConfig,
} from "@/components/capil/kematian/deathVerificationData";
import { prisma } from "@/lib/prisma";

function normalizeConditions(value: Prisma.JsonValue): DeathScenarioConfig["conditionsByDocument"] {
  const source = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, Prisma.JsonValue>
    : {};

  return Object.fromEntries(deathVerificationDocuments.map(({ key }) => {
    const list = source[key];
    const conditions = Array.isArray(list)
      ? list.flatMap((item): DeathAttachmentCondition[] => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const condition = item as Record<string, Prisma.JsonValue>;
        if (
          typeof condition.id !== "string" ||
          typeof condition.name !== "string" ||
          typeof condition.status !== "string" ||
          !isDeathConditionStatus(condition.status) ||
          typeof condition.instruction !== "string" ||
          typeof condition.active !== "boolean" ||
          typeof condition.sortOrder !== "number"
        ) return [];
        return [{
          id: condition.id,
          name: condition.name,
          status: condition.status,
          instruction: condition.instruction,
          active: condition.active,
          sortOrder: condition.sortOrder,
        }];
      })
      : defaultDeathScenarioConfig.conditionsByDocument[key];
    return [key, conditions.sort((a, b) => a.sortOrder - b.sortOrder)];
  })) as Record<DeathDocumentKey, DeathAttachmentCondition[]>;
}

function normalizeDocumentTitles(value: Prisma.JsonValue): DeathScenarioConfig["documentTitles"] {
  const source = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, Prisma.JsonValue>
    : {};
  return Object.fromEntries(deathVerificationDocuments.map(({ key }) => {
    const title = source[key];
    return [key, typeof title === "string" && title.trim() ? title.trim() : defaultDeathScenarioConfig.documentTitles[key]];
  })) as DeathScenarioConfig["documentTitles"];
}

export async function getDeathScenarioConfig(): Promise<DeathScenarioConfig> {
  let record = await prisma.capilDeathScenarioConfig.findUnique({ where: { key: DEATH_SCENARIO_KEY } });
  if (!record) {
    try {
      record = await prisma.capilDeathScenarioConfig.create({
        data: {
          key: DEATH_SCENARIO_KEY,
          opening: defaultDeathScenarioConfig.opening,
          closing: defaultDeathScenarioConfig.closing,
          documentTitles: JSON.parse(JSON.stringify(defaultDeathScenarioConfig.documentTitles)) as Prisma.InputJsonValue,
          conditionsByDocument: JSON.parse(JSON.stringify(defaultDeathScenarioConfig.conditionsByDocument)) as Prisma.InputJsonValue,
          version: defaultDeathScenarioConfig.version,
        },
      });
    } catch {
      // Dua request pertama dapat mencoba membuat konfigurasi bersamaan.
      record = await prisma.capilDeathScenarioConfig.findUnique({ where: { key: DEATH_SCENARIO_KEY } });
      if (!record) throw new Error("Konfigurasi verifikasi kematian belum tersedia.");
    }
  }

  return {
    opening: record.opening,
    closing: record.closing,
    documentTitles: normalizeDocumentTitles(record.documentTitles),
    conditionsByDocument: normalizeConditions(record.conditionsByDocument),
    version: record.version,
  };
}
