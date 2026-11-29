"use client";

import { useRouter } from "next/navigation";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Icon from "@/components/ui/Icon";
import PageIntro from "@/components/ui/PageIntro";
import StepNavigation from "@/components/ui/StepNavigation";

const classifications = [
  {
    key: "dalam-desa-kelurahan",
    icon: "person_pin_circle",
    title: "Dalam Satu Desa / Kelurahan",
  },
  {
    key: "antar-desa-kelurahan",
    icon: "alt_route",
    title: "Antar Desa / Kelurahan",
  },
  {
    key: "antar-kecamatan",
    icon: "location_city",
    title: "Antar Kecamatan",
  },
  {
    key: "antar-kabupaten-kota",
    icon: "location_on",
    title: "Antar Kabupaten / Kota",
  },
  {
    key: "antar-provinsi",
    icon: "public",
    title: "Antar Provinsi",
  },
];

export default function PindahKeluarClassification() {
  const router = useRouter();

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col pb-12">
      <Breadcrumb
        items={[
          { label: "Pendaftaran Kependudukan", onClick: () => router.push("/dafduk") },
          { label: "Pindah Keluar" },
          { label: "Pilih Klasifikasi Pindah" },
        ]}
      />

      <PageIntro
        icon="holiday_village"
        pill="Klasifikasi Perpindahan Penduduk"
        title="Pilih Klasifikasi Pindah"
      />

      <div className="mx-auto mb-8 flex w-full max-w-[720px] flex-col gap-2.5" aria-label="Pilihan klasifikasi perpindahan">
        {classifications.map((item) => (
          <button
            key={item.key}
            type="button"
            data-route-href={`/dafduk/pindah-keluar/klasifikasi/${item.key}`}
            onClick={() => router.push(`/dafduk/pindah-keluar/klasifikasi/${item.key}`)}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border-2 border-[#dfe3e8] bg-white px-3 py-2.5 text-left shadow-sm transition-all duration-200 hover:z-10 hover:scale-[1.01] hover:border-[#0056B3] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3] sm:px-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e6e8ea] text-[#424752] transition-colors group-hover:bg-[#d7e2ff] group-hover:text-[#003F87]">
              <Icon name={item.icon} className="text-[21px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold text-[#191c1e]">{item.title}</span>
            </span>
            <Icon
              name="arrow_forward"
              className="shrink-0 text-[17px] text-[#424752] transition-transform group-hover:translate-x-1 group-hover:text-[#003F87]"
            />
          </button>
        ))}
      </div>

      <StepNavigation back={{ label: "Kembali ke Pilih Layanan", href: "/dafduk" }} />
    </div>
  );
}
