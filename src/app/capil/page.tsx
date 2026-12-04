import type { Metadata } from "next";
import AppLayout from "@/components/layout/AppLayout";
import CapilModule from "@/components/capil/CapilModule";
import { requireMentorDivision } from "@/lib/mentorAccess";
import { auth } from "../../../auth";
import { getSopAccess } from "@/lib/sopAccess";
import { getDeathScenarioConfig } from "@/lib/deathScenario";
import { prisma } from "@/lib/prisma";
import { deathVerificationDocuments } from "@/components/capil/kematian/deathVerificationData";

function summarizeAudit(beforeValue: unknown, afterValue: unknown) {
  const before = beforeValue as { opening?: unknown; closing?: unknown; documentTitles?: Record<string, unknown>; conditionsByDocument?: Record<string, unknown> };
  const after = afterValue as { opening?: unknown; closing?: unknown; documentTitles?: Record<string, unknown>; conditionsByDocument?: Record<string, unknown> };
  const changes: string[] = [];
  if (before.opening !== after.opening) changes.push("kalimat pembuka");
  if (before.closing !== after.closing) changes.push("kalimat penutup");
  const renamedDocuments = deathVerificationDocuments
    .filter(({ key }) => before.documentTitles?.[key] !== after.documentTitles?.[key])
    .map(({ key, title }) => `${title} menjadi ${String(after.documentTitles?.[key] ?? title)}`);
  if (renamedDocuments.length) changes.push(`judul ${renamedDocuments.join(", ")}`);
  const changedDocuments = deathVerificationDocuments
    .filter(({ key }) => JSON.stringify(before.conditionsByDocument?.[key]) !== JSON.stringify(after.conditionsByDocument?.[key]))
    .map(({ title }) => title);
  if (changedDocuments.length) changes.push(`kondisi ${changedDocuments.join(", ")}`);
  return changes.length ? `Mengubah ${changes.join("; ")}` : "Menyimpan konfigurasi kondisi lampiran";
}

export const metadata: Metadata = {
  title: "Pencatatan Sipil - GUIDEBOOK ADMINDUK",
};

export default async function CapilPage() {
  await requireMentorDivision("capil");
  const session = await auth();
  const mentorAccess = session?.user?.role === "MENTOR" ? await getSopAccess(Number(session.user.id)) : null;
  const [deathScenarioConfig, auditRows] = await Promise.all([
    getDeathScenarioConfig(),
    prisma.capilDeathScenarioAuditLog.findMany({
      where: { scenarioKey: "capil-kematian" },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  const deathScenarioAuditLogs = auditRows.map((row) => ({
    actorName: row.actorName,
    actorEmail: row.actorEmail,
    dateLabel: new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(row.createdAt),
    summary: summarizeAudit(row.beforeState, row.afterState),
  }));
  const canManageDeathConditions = session?.user?.role === "ADMIN" || Boolean(mentorAccess?.categories.includes("capil"));
  return (
    <AppLayout pageLabel="Pencatatan Sipil">
      <CapilModule deathScenarioConfig={deathScenarioConfig} deathScenarioAuditLogs={deathScenarioAuditLogs} canManageDeathConditions={canManageDeathConditions} />
    </AppLayout>
  );
}
