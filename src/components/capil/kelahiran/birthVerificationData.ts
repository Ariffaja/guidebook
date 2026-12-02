/** Data pemeriksaan lampiran fisik kelahiran NIK Bayi Kecil. */
export type ImageCondition = "jelas" | "buram" | "salah_unggah";

export type ConditionOption<T extends string> = { value: T; label: string };

export type VerificationDocument = {
  id: number;
  icon: string;
  /** Judul lengkap di kartu dokumen. */
  title: string;
  /** Judul ringkas untuk daftar masalah pada template arahan. */
  shortTitle: string;
  /** Label pada checklist panel hasil. */
  checklistLabel: string;
  imageOptions: ConditionOption<ImageCondition>[];
  /** Arahan khusus jika kondisi lampiran dipilih sebagai buram. */
  blurredIssue?: string;
};

/** Satu pilihan lampiran fisik per dokumen. Nilai "" berarti belum diperiksa. */
export type DocumentSelection = {
  image: ImageCondition | "";
};

function imageOptions(jelas: string, buram: string, salahUnggah: string): ConditionOption<ImageCondition>[] {
  return [
    { value: "jelas", label: jelas },
    { value: "buram", label: buram },
    { value: "salah_unggah", label: salahUnggah },
  ];
}

function ktpOptions(salahUnggah: string): ConditionOption<ImageCondition>[] {
  return imageOptions(
    "Nomor NIK terbaca jelas",
    "Nomor NIK buram / tidak terbaca",
    salahUnggah,
  );
}

const ktpBlurredIssue = "Nomor NIK buram atau tidak terbaca.";

export const birthVerificationDocuments: VerificationDocument[] = [
  {
    id: 1,
    icon: "family_restroom",
    title: "KK Pemohon",
    shortTitle: "KK Pemohon",
    checklistLabel: "KK Pemohon",
    imageOptions: imageOptions(
      "Fisik Asli Jelas & Terbaca Penuh",
      "Foto Buram / Terpotong / Fotokopi",
      "Salah Berkas / Rusak / Tidak Valid",
    ),
  },
  {
    id: 2,
    icon: "id_card",
    title: "KTP Pemohon",
    shortTitle: "KTP Pemohon",
    checklistLabel: "KTP Pemohon",
    imageOptions: ktpOptions("Lampiran bukan KTP Pemohon"),
    blurredIssue: ktpBlurredIssue,
  },
  {
    id: 3,
    icon: "local_hospital",
    title: "Surat Keterangan Kelahiran dari Dokter/Bidan/Penolong Kelahiran",
    shortTitle: "Surat Keterangan Kelahiran",
    checklistLabel: "Ket. Kelahiran Dokter/Bidan",
    imageOptions: imageOptions(
      "Surat Resmi Bertanda Tangan & Stempel",
      "Tanda Tangan / Stempel Samar",
      "Bukan Surat Kelahiran / Form Kosong",
    ),
  },
  {
    id: 4,
    icon: "male",
    title: "KTP Ayah",
    shortTitle: "KTP Ayah",
    checklistLabel: "KTP Ayah",
    imageOptions: ktpOptions("Lampiran keliru / tertukar KTP Ibu"),
    blurredIssue: ktpBlurredIssue,
  },
  {
    id: 5,
    icon: "female",
    title: "KTP Ibu",
    shortTitle: "KTP Ibu",
    checklistLabel: "KTP Ibu",
    imageOptions: ktpOptions("Bukan dokumen identitas Ibu"),
    blurredIssue: ktpBlurredIssue,
  },
  {
    id: 6,
    icon: "visibility",
    title: "KTP Saksi",
    shortTitle: "KTP Saksi",
    checklistLabel: "KTP Saksi",
    imageOptions: ktpOptions("Lampiran saksi hilang / bukan KTP"),
    blurredIssue: ktpBlurredIssue,
  },
  {
    id: 7,
    icon: "menu_book",
    title: "Kutipan Nikah / Akta Perkawinan Orang Tua",
    shortTitle: "Kutipan Nikah / Akta Perkawinan",
    checklistLabel: "Kutipan Nikah / Akta Perkawinan",
    imageOptions: imageOptions(
      "Kutipan / Akta Asli Jelas & Terbaca",
      "Dokumen Buram / Tidak Terbaca",
      "Dokumen Tidak Ada / Salah Berkas",
    ),
  },
];
