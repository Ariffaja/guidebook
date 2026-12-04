/** Konfigurasi dan tipe pemeriksaan lampiran fisik untuk alur pencatatan kematian. */
export type DeathDocumentKey =
  | "surat-keterangan-kematian"
  | "ktp-jenazah"
  | "kk-jenazah"
  | "ktp-saksi-1"
  | "ktp-saksi-2"
  | "pelapor";

export type DeathConditionStatus = "VALID" | "BTL" | "TDP";

export type DeathAttachmentCondition = {
  id: string;
  name: string;
  status: DeathConditionStatus;
  instruction: string;
  active: boolean;
  sortOrder: number;
};

export type DeathVerificationDocument = {
  key: DeathDocumentKey;
  id: number;
  icon: string;
  title: string;
  checklistLabel: string;
};

export type DeathScenarioConfig = {
  opening: string;
  closing: string;
  documentTitles: Record<DeathDocumentKey, string>;
  conditionsByDocument: Record<DeathDocumentKey, DeathAttachmentCondition[]>;
  version: number;
};

/** Satu kondisi lampiran yang dipilih operator untuk satu dokumen. */
export type DeathDocumentSelection = { conditionId: string | "" };

export const DEATH_SCENARIO_KEY = "capil-kematian";

export const deathVerificationDocuments: DeathVerificationDocument[] = [
  { key: "surat-keterangan-kematian", id: 1, icon: "description", title: "Surat Keterangan Kematian", checklistLabel: "Ket. Kematian" },
  { key: "ktp-jenazah", id: 2, icon: "badge", title: "KTP Jenazah", checklistLabel: "KTP Jenazah" },
  { key: "kk-jenazah", id: 3, icon: "family_restroom", title: "KK Jenazah", checklistLabel: "KK Jenazah" },
  { key: "ktp-saksi-1", id: 4, icon: "person_check", title: "KTP Saksi 1", checklistLabel: "KTP Saksi 1" },
  { key: "ktp-saksi-2", id: 5, icon: "person_check", title: "KTP Saksi 2", checklistLabel: "KTP Saksi 2" },
  { key: "pelapor", id: 6, icon: "assignment_ind", title: "Pelapor", checklistLabel: "Pelapor" },
];

const validCondition = (id: string): DeathAttachmentCondition => ({
  id: `${id}-valid`, name: "Jelas & Asli", status: "VALID", instruction: "", active: true, sortOrder: 0,
});

function defaultConditions(key: DeathDocumentKey, isKtp: boolean): DeathAttachmentCondition[] {
  return [
    validCondition(key),
    {
      id: `${key}-btl`,
      name: isKtp ? "Nomor NIK buram / tidak terbaca" : "Buram / Tidak Terbaca",
      status: "BTL",
      instruction: isKtp
        ? "Mohon unggah ulang dokumen dengan nomor NIK yang jelas dan terbaca. Batas perbaikan 3x24 jam."
        : "Mohon unggah ulang lampiran dengan foto yang jelas dan terbaca. Batas perbaikan 3x24 jam.",
      active: true,
      sortOrder: 1,
    },
    {
      id: `${key}-tdp`,
      name: "Salah Berkas / Rusak",
      status: "TDP",
      instruction: "Silakan ajukan kembali dengan lampiran fisik yang benar dan sah.",
      active: true,
      sortOrder: 2,
    },
  ];
}

export const defaultDeathScenarioConfig: DeathScenarioConfig = {
  opening: "Yth. Pemohon PLAVON, berikut hasil pemeriksaan berkas Akta Kematian:",
  closing: "Mohon tindak lanjuti sesuai arahan di atas. Terima kasih.",
  version: 1,
  documentTitles: Object.fromEntries(deathVerificationDocuments.map(({ key, title }) => [key, title])) as Record<DeathDocumentKey, string>,
  conditionsByDocument: {
    "surat-keterangan-kematian": defaultConditions("surat-keterangan-kematian", false),
    "ktp-jenazah": defaultConditions("ktp-jenazah", true),
    "kk-jenazah": defaultConditions("kk-jenazah", false),
    "ktp-saksi-1": defaultConditions("ktp-saksi-1", true),
    "ktp-saksi-2": defaultConditions("ktp-saksi-2", true),
    pelapor: defaultConditions("pelapor", false),
  },
};

export function isDeathConditionStatus(value: string): value is DeathConditionStatus {
  return value === "VALID" || value === "BTL" || value === "TDP";
}

export function isDeathDocumentKey(value: string): value is DeathDocumentKey {
  return deathVerificationDocuments.some((document) => document.key === value);
}
