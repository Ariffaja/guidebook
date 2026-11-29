export type DafdukServiceKey = "pindah-keluar" | "pindah-datang";

export type DafdukService = {
  key: DafdukServiceKey;
  icon: string;
  title: string;
  tag: string;
  description?: string;
  footer: { icon: string; label: string };
  /** Nama lengkap untuk notifikasi sementara. */
  toastName: string;
};

export const dafdukServices: DafdukService[] = [
  {
    key: "pindah-keluar",
    icon: "outbox",
    title: "Pindah Keluar",
    tag: "SKPWNI",
    footer: { icon: "fact_check", label: "Verifikasi Kartu Keluarga & KTP Pemohon" },
    toastName: "Pindah Keluar (SKPWNI)",
  },
  {
    key: "pindah-datang",
    icon: "move_to_inbox",
    title: "Pindah Datang",
    tag: "Penerimaan",
    footer: { icon: "qr_code_scanner", label: "Validasi SKPWNI & Penerbitan KK Baru" },
    toastName: "Pindah Datang (Penerimaan)",
  },
];
