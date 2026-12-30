import type { DafdukCondition, DafdukDocumentDefinition, DafdukScenarioConfig } from "./dafdukVillageData";

export const DAFDUK_ARRIVAL_KEY = "dafduk-pindah-datang";

export const dafdukArrivalDocuments: DafdukDocumentDefinition[] = [
  { key: "skpwni", title: "Surat Keterangan Pindah WNI (SKPWNI)", icon: "description" },
  { key: "ktp", title: "KTP Pemohon", icon: "badge" },
  { key: "kk", title: "Kartu Keluarga Pemohon", icon: "badge" },
  { key: "alamat", title: "Bukti Kepemilikan Rumah", icon: "home_work" },
  { key: "akta", title: "Akta Nikah (Opsional)", icon: "favorite", optional: true },
];

const conditions = (key: string, rows: [string, string, "VALID" | "BTL" | "TDP", string][]): DafdukCondition[] =>
  rows.map(([id, name, status, instruction], sortOrder) => ({
    id: `${key}-${id}`,
    name,
    description: "",
    status,
    instruction,
    active: true,
    sortOrder,
  }));

export const defaultDafdukArrivalConfig: DafdukScenarioConfig = {
  opening: "Terima kasih telah menggunakan layanan Plavon Dukcapil.",
  closing: "Terima kasih.",
  documentTitles: {
    skpwni: "Surat Keterangan Pindah WNI (SKPWNI)",
    ktp: "KTP Pemohon",
    kk: "Kartu Keluarga Pemohon",
    alamat: "Bukti Kepemilikan Rumah",
    akta: "Akta Nikah (Opsional)",
  },
  conditionsByDocument: {
    skpwni: conditions("datang-skpwni", [
      ["asli", "Asli", "VALID", ""],
      ["fotokopi", "Fotocopy", "BTL", "Mohon melampirkan SKPWNI asli dari daerah asal. Fotokopi SKPWNI belum dapat diproses."],
      ["tidak-ada", "Tidak ada", "BTL", "Mohon melampirkan SKPWNI yang diterbitkan oleh daerah asal."],
    ]),
    ktp: conditions("datang-ktp", [
      ["asli", "Asli / terbaca jelas", "VALID", ""],
      ["buram", "Buram / tidak terbaca", "BTL", "Mohon mengunggah kembali KTP-el pemohon dengan kualitas gambar yang jelas dan seluruh informasi terbaca."],
      ["fotokopi", "Fotocopy", "BTL", "Mohon mengunggah KTP-el asli atau dokumen digital resmi, bukan fotokopi."],
      ["bukan-pemohon", "Bukan milik pemohon", "TDP", "Mohon mengunggah KTP-el yang sesuai dengan identitas pemohon."],
    ]),
    kk: conditions("datang-kk", [
      ["asli", "Asli / terbaca jelas", "VALID", ""],
      ["buram", "Buram / tidak terbaca", "BTL", "Mohon mengunggah kembali Kartu Keluarga asli dengan kualitas gambar yang jelas dan seluruh informasi terbaca."],
      ["fotokopi", "Fotocopy", "BTL", "Mohon mengunggah Kartu Keluarga asli, bukan fotokopi."],
      ["bukan-pemohon", "Bukan milik pemohon", "TDP", "Mohon mengunggah Kartu Keluarga yang sesuai dengan identitas pemohon."],
    ]),
    alamat: conditions("datang-alamat", [
      ["shm-valid", "SHM atas nama pemohon atau anggota keluarga", "VALID", ""],
      ["shm-btl", "SHM belum balik nama", "BTL", "Mohon melampirkan dokumen pendukung kepemilikan rumah, seperti AJB atau surat keterangan waris."],
      ["pbb-valid", "PBB atas nama pemohon atau anggota keluarga", "VALID", ""],
      ["pbb-btl", "PBB belum balik nama", "BTL", "Mohon melampirkan bukti peralihan hak atau surat keterangan desa/kelurahan untuk PBB."],
      ["pernyataan", "Surat pernyataan tidak keberatan alamat rumah digunakan", "VALID", ""],
      ["tidak-ada", "Tidak ada", "BTL", "Mohon melampirkan bukti kepemilikan rumah atau surat persetujuan penggunaan alamat dari pemilik rumah."],
    ]),
    akta: conditions("datang-akta", [
      ["dilampirkan", "Akta nikah dilampirkan", "VALID", ""],
    ]),
  },
  version: 1,
};