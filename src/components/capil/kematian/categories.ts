export type DeathCategoryKey =
  | "meninggal-rumah-desa"
  | "meninggal-rumah-sakit";

export type DeathCategory = {
  key: DeathCategoryKey;
  icon: string;
  badge: string;
  title: string;
  description: string;
  /** Menandai kategori utama yang ditonjolkan dengan border biru. */
  featured?: boolean;
};

export const deathCategories: DeathCategory[] = [
  {
    key: "meninggal-rumah-desa",
    icon: "home",
    badge: "Rumah / Desa",
    title: "Meninggal di Rumah/Desa",
    description:
      "Panduan pencatatan kematian bagi jenazah yang meninggal di rumah atau wilayah desa/kelurahan.",
    featured: true,
  },
  {
    key: "meninggal-rumah-sakit",
    icon: "local_hospital",
    badge: "Rumah Sakit",
    title: "Meninggal di Rumah Sakit",
    description:
      "Panduan pencatatan kematian bagi jenazah yang meninggal di rumah sakit.",
  },
];
