export type DafdukConditionStatus = "VALID" | "BTL" | "TDP";
export type DafdukDocumentKey = "kk" | "alamat" | "akta" | "skpwni" | "ktp";
export type DafdukVillageDocumentKey = "kk" | "alamat";
export type DafdukDocumentDefinition = { key: DafdukDocumentKey; title: string; icon: string; optional?: boolean };
export type DafdukScenarioConfig = {
  opening: string;
  closing: string;
  documentTitles: Partial<Record<DafdukDocumentKey, string>>;
  conditionsByDocument: Partial<Record<DafdukDocumentKey, DafdukCondition[]>>;
  version: number;
};
export type DafdukCondition = {
  id: string;
  name: string;
  description: string;
  status: DafdukConditionStatus;
  instruction: string;
  active: boolean;
  sortOrder: number;
};
export type DafdukVillageConfig = {
  opening: string;
  closing: string;
  documentTitles: Record<DafdukVillageDocumentKey, string>;
  conditionsByDocument: Record<DafdukVillageDocumentKey, DafdukCondition[]>;
  version: number;
};
export const DAFDUK_VILLAGE_KEY = "dafduk-dalam-desa";
export const dafdukVillageDocuments: { key: DafdukVillageDocumentKey; title: string; icon: string }[] = [
  { key: "kk", title: "Kartu Keluarga Pemohon", icon: "badge" },
  { key: "alamat", title: "Bukti Kepemilikan Rumah", icon: "home" },
];
const rows = (key: DafdukDocumentKey, entries: [string, string, DafdukConditionStatus, string][]): DafdukCondition[] =>
  entries.map(([id, name, status, instruction], sortOrder) => ({ id: `${key}-${id}`, name, description: "", status, instruction, active: true, sortOrder }));
export const defaultDafdukVillageConfig: DafdukVillageConfig = {
  opening: "Terima kasih telah menggunakan layanan Plavon Dukcapil.",
  closing: "Terima kasih.",
  documentTitles: { kk: "Kartu Keluarga Pemohon", alamat: "Bukti Kepemilikan Rumah" },
  conditionsByDocument: {
    kk: rows("kk", [
      ["asli", "Asli / terbaca jelas", "VALID", ""],
      ["buram", "Buram / tidak terbaca", "BTL", "Mohon mengunggah kembali foto atau hasil pindai Kartu Keluarga asli dengan kualitas gambar yang jelas dan seluruh informasi dapat terbaca."],
      ["fotokopi", "Fotocopy", "BTL", "Mohon unggah foto atau hasil pindai Kartu Keluarga asli. Dokumen fotokopi tidak dapat digunakan untuk verifikasi."],
      ["bukan-pemohon", "Bukan milik pemohon", "TDP", "Permohonan tidak dapat diproses karena Kartu Keluarga yang dilampirkan bukan milik pemohon."],
    ]),
    alamat: rows("alamat", [
      ["shm-valid", "SHM atas nama pemohon atau anggota keluarga", "VALID", ""],
      ["shm-btl", "SHM belum balik nama", "BTL", "Mohon lampirkan bukti peralihan/penguasaan rumah seperti AJB atau surat keterangan waris. Jika tidak tersedia, lampirkan surat pernyataan tidak keberatan dari pemilik sertifikat bermeterai Rp10.000."],
      ["pbb-valid", "PBB atas nama pemohon atau anggota keluarga", "VALID", ""],
      ["pbb-btl", "PBB belum balik nama", "BTL", "Mohon lampirkan bukti peralihan hak atau surat keterangan desa/kelurahan. Jika tidak tersedia, lampirkan surat pernyataan tidak keberatan dari pihak yang namanya tercantum pada PBB."],
      ["pernyataan", "Surat pernyataan tidak keberatan alamat rumah digunakan", "VALID", ""],
      ["akta-nikah", "Akta nikah", "VALID", ""],
      ["tidak-ada", "Tidak ada", "BTL", "Mohon lampirkan bukti kepemilikan/penguasaan rumah atau surat pernyataan tidak keberatan penggunaan alamat rumah bermeterai Rp10.000."],
    ]),
  },
  version: 1,
};
export function isDafdukConditionStatus(value: string): value is DafdukConditionStatus {
  return value === "VALID" || value === "BTL" || value === "TDP";
}




