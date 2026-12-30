import {
  dafdukVillageDocuments,
  defaultDafdukVillageConfig,
  type DafdukCondition,
  type DafdukDocumentDefinition,
  type DafdukDocumentKey,
  type DafdukScenarioConfig,
} from "./dafdukVillageData";

export type DafdukRegion = "antar-desa-kelurahan" | "antar-kecamatan" | "antar-kabupaten-kota" | "antar-provinsi";

export type DafdukRegionDefinition = {
  region: DafdukRegion;
  scenarioKey: string;
  label: string;
  documents: DafdukDocumentDefinition[];
};

const houseProofDocs = dafdukVillageDocuments.map((doc) => ({ ...doc }));
const nationalDocs: DafdukDocumentDefinition[] = [
  { key: "kk", title: "Kartu Keluarga Pemohon", icon: "badge" },
  { key: "akta", title: "Akta Nikah (Opsional)", icon: "favorite", optional: true },
];

export const dafdukRegionDefinitions: Record<DafdukRegion, DafdukRegionDefinition> = {
  "antar-desa-kelurahan": {
    region: "antar-desa-kelurahan",
    scenarioKey: "dafduk-pindah-keluar-antar-desa-kelurahan",
    label: "Antar Desa / Kelurahan",
    documents: houseProofDocs,
  },
  "antar-kecamatan": {
    region: "antar-kecamatan",
    scenarioKey: "dafduk-pindah-keluar-antar-kecamatan",
    label: "Antar Kecamatan",
    documents: houseProofDocs.map((doc) => ({ ...doc })),
  },
  "antar-kabupaten-kota": {
    region: "antar-kabupaten-kota",
    scenarioKey: "dafduk-pindah-keluar-antar-kabupaten-kota",
    label: "Antar Kabupaten / Kota",
    documents: nationalDocs,
  },
  "antar-provinsi": {
    region: "antar-provinsi",
    scenarioKey: "dafduk-pindah-keluar-antar-provinsi",
    label: "Antar Provinsi",
    documents: nationalDocs.map((doc) => ({ ...doc })),
  },
};

function cloneConditions(conditions: DafdukCondition[], prefix: string): DafdukCondition[] {
  return conditions.map((condition) => ({ ...condition, id: `${prefix}-${condition.id}` }));
}

export function getDefaultDafdukRegionConfig(definition: DafdukRegionDefinition): DafdukScenarioConfig {
  const documentTitles: Partial<Record<DafdukDocumentKey, string>> = {};
  const conditionsByDocument: Partial<Record<DafdukDocumentKey, DafdukCondition[]>> = {};
  for (const document of definition.documents) {
    documentTitles[document.key] = document.title;
    if (document.key === "kk") {
      conditionsByDocument.kk = cloneConditions(defaultDafdukVillageConfig.conditionsByDocument.kk, definition.region);
    } else if (document.key === "alamat") {
      conditionsByDocument.alamat = cloneConditions(defaultDafdukVillageConfig.conditionsByDocument.alamat, definition.region);
    } else {
      conditionsByDocument.akta = [
        { id: `${definition.region}-akta-ada`, name: "Akta nikah dilampirkan", description: "", status: "VALID", instruction: "", active: true, sortOrder: 0 },
        { id: `${definition.region}-akta-tidak-ada`, name: "Akta nikah tidak dilampirkan", description: "", status: "VALID", instruction: "", active: true, sortOrder: 1 },
      ];
    }
  }
  return {
    opening: defaultDafdukVillageConfig.opening,
    closing: defaultDafdukVillageConfig.closing,
    documentTitles,
    conditionsByDocument,
    version: 1,
  };
}
