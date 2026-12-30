import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import AppLayout from "@/components/layout/AppLayout";
import Breadcrumb from "@/components/ui/Breadcrumb";
import DafdukVillageDynamicVerification from "@/components/dafduk/DafdukVillageDynamicVerification";
import { requireMentorDivision } from "@/lib/mentorAccess";
import { auth } from "../../../../../../auth";
import { getSopAccess } from "@/lib/sopAccess";
import { getDafdukRegionConfig, getDafdukVillageConfig } from "@/lib/dafdukVillageScenario";
import { dafdukRegionDefinitions, type DafdukRegion } from "@/components/dafduk/dafdukRegionData";

const regionLabels: Record<string, string> = { "dalam-desa-kelurahan": "Dalam Satu Desa / Kelurahan", "antar-desa-kelurahan": "Antar Desa / Kelurahan", "antar-kecamatan": "Antar Kecamatan", "antar-kabupaten-kota": "Antar Kabupaten / Kota", "antar-provinsi": "Antar Provinsi" };
type ClassificationPageProps = { params: Promise<{ service: string; region: string }> };
export async function generateMetadata({ params }: ClassificationPageProps): Promise<Metadata> { const { service, region } = await params; const label = service === "pindah-keluar" ? regionLabels[region] : undefined; return { title: label ? `${label} - Pindah Keluar` : "Klasifikasi tidak ditemukan" }; }
export default async function ClassificationPage({ params }: ClassificationPageProps) {
  const { service, region } = await params;
  const label = service === "pindah-keluar" ? regionLabels[region] : undefined;
  if (!label) notFound();
  await requireMentorDivision("dafduk");
  if (service === "pindah-keluar" && region === "dalam-desa-kelurahan") {
    const session = await auth();
    const access = session?.user?.role === "MENTOR" ? await getSopAccess(Number(session.user.id)) : null;
    const canManageConditions = session?.user?.role === "ADMIN" || Boolean(access?.categories.includes("dafduk"));
    const config = await getDafdukVillageConfig();
    return <AppLayout pageLabel="Pendaftaran Kependudukan"><DafdukVillageDynamicVerification config={config} canManageConditions={canManageConditions} /></AppLayout>;
  }
  if (service === "pindah-keluar" && region in dafdukRegionDefinitions) {
    const session = await auth();
    const access = session?.user?.role === "MENTOR" ? await getSopAccess(Number(session.user.id)) : null;
    const canManageConditions = session?.user?.role === "ADMIN" || Boolean(access?.categories.includes("dafduk"));
    const definition = dafdukRegionDefinitions[region as DafdukRegion];
    const config = await getDafdukRegionConfig(definition.region);
    return <AppLayout pageLabel="Pendaftaran Kependudukan"><DafdukVillageDynamicVerification config={config} canManageConditions={canManageConditions} scenarioKey={definition.scenarioKey} scenarioLabel={definition.label} documents={definition.documents} /></AppLayout>;
  }
  return <AppLayout pageLabel="Pendaftaran Kependudukan"><div className="mx-auto w-full max-w-[1080px]"><Breadcrumb items={[{ label: "Pendaftaran Kependudukan" },{ label: "Pindah Keluar" },{ label }]} /><section className="mx-auto mt-12 max-w-2xl rounded-xl border border-[#e0e3e5] bg-white p-8 text-center shadow-sm sm:p-12"><span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-[#e6e8ea] text-[#003F87]"><span className="text-[26px]" aria-hidden="true">✓</span></span><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#0056B3]">Klasifikasi Perpindahan Dipilih</p><h1 className="mb-3 text-2xl font-bold tracking-tight text-[#191c1e] sm:text-[28px]">{label}</h1><p className="mx-auto max-w-lg text-sm leading-relaxed text-[#59616d]">Tahap verifikasi berkas untuk klasifikasi ini belum tersedia.</p><Link href="/dafduk/pindah-keluar" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#003F87] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0056B3]"><span aria-hidden="true">←</span> Kembali ke Klasifikasi Pindah</Link></section></div></AppLayout>;
}
