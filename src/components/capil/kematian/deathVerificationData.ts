/** Data pemeriksaan lampiran fisik untuk alur pencatatan kematian. */
export type DeathImageCondition = "jelas" | "buram" | "salah_unggah";

export type ConditionOption<T extends string> = { value: T; label: string };

export type DeathVerificationDocument = {
  id: number;
  icon: string;
  /** Nama dokumen di kartu dan di daftar template arahan. */
  title: string;
  /** Label ringkas pada checklist panel hasil. */
  checklistLabel: string;
  /** Label kondisi lampiran buram yang spesifik untuk dokumen ini. */
  blurredLabel?: string;
  /** Penjelasan bagian dokumen yang wajib terbaca. */
  note?: string;
  /** Pesan perbaikan khusus jika lampiran buram. */
  blurredIssue?: string;
};

/** Satu pilihan lampiran fisik per dokumen. Nilai "" berarti belum diperiksa. */
export type DeathDocumentSelection = {
  image: DeathImageCondition | "";
};

/** Tiga pilihan pemeriksaan lampiran fisik untuk setiap dokumen. */
export const deathImageOptions: ConditionOption<DeathImageCondition>[] = [
  { value: "jelas", label: "Jelas & Asli" },
  { value: "buram", label: "Buram / Tidak Terbaca" },
  { value: "salah_unggah", label: "Salah Berkas / Rusak" },
];

export const deathVerificationDocuments: DeathVerificationDocument[] = [
  {
    id: 1,
    icon: "description",
    title: "Surat Keterangan Kematian",
    checklistLabel: "Ket. Kematian",
  },
  {
    id: 2,
    icon: "badge",
    title: "KTP Jenazah",
    checklistLabel: "KTP Jenazah",
    blurredLabel: "Nomor NIK buram / tidak terbaca",
    blurredIssue: "Nomor NIK buram atau tidak terbaca",
  },
  { id: 3, icon: "family_restroom", title: "KK Jenazah", checklistLabel: "KK Jenazah" },
  {
    id: 4,
    icon: "person_check",
    title: "KTP Saksi 1",
    checklistLabel: "KTP Saksi 1",
    blurredLabel: "Nomor NIK buram / tidak terbaca",
    blurredIssue: "Nomor NIK buram atau tidak terbaca",
  },
  {
    id: 5,
    icon: "person_check",
    title: "KTP Saksi 2",
    checklistLabel: "KTP Saksi 2",
    blurredLabel: "Nomor NIK buram / tidak terbaca",
    blurredIssue: "Nomor NIK buram atau tidak terbaca",
  },
  { id: 6, icon: "assignment_ind", title: "Pelapor", checklistLabel: "Pelapor" },
];
