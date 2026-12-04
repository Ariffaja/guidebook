import type {
  DeathAttachmentCondition,
  DeathDocumentSelection,
  DeathScenarioConfig,
  DeathVerificationDocument,
} from "./deathVerificationData";

export type DeathDocumentResult = "pending" | "VALID" | "BTL" | "TDP";
export type DeathOverallStatus = "menunggu" | "VALID" | "BTL" | "TDP";

export type DeathEvaluation = {
  completedCount: number;
  percent: number;
  status: DeathOverallStatus;
  results: DeathDocumentResult[];
  selectedConditions: (DeathAttachmentCondition | null)[];
};

export const TOTAL_DEATH_DOCUMENTS = 6;

export const DEATH_DIRECTIVE_PLACEHOLDER =
  "[Template arahan pesan perbaikan / tindak lanjut operator akan muncul otomatis sesuai hasil pemeriksaan di sini]";

export function evaluateAll(
  documents: DeathVerificationDocument[],
  selections: DeathDocumentSelection[],
  conditionsByDocument: DeathScenarioConfig["conditionsByDocument"],
): DeathEvaluation {
  const selectedConditions = documents.map((document, index) => {
    const selectedId = selections[index]?.conditionId;
    if (!selectedId) return null;
    return conditionsByDocument[document.key].find((condition) => condition.id === selectedId && condition.active) ?? null;
  });
  const results = selectedConditions.map((condition) => condition?.status ?? "pending");
  const completedCount = results.filter((result) => result !== "pending").length;

  let status: DeathOverallStatus = "menunggu";
  if (completedCount === documents.length) {
    status = results.includes("TDP") ? "TDP" : results.includes("BTL") ? "BTL" : "VALID";
  }

  return {
    completedCount,
    percent: Math.round((completedCount / documents.length) * 100),
    status,
    results,
    selectedConditions,
  };
}

const statusNames = { VALID: "Valid", BTL: "BTL", TDP: "TDP" } as const;

export function buildDirective(
  evaluation: DeathEvaluation,
  documents: DeathVerificationDocument[],
  config: DeathScenarioConfig,
): string {
  if (evaluation.status === "menunggu") return DEATH_DIRECTIVE_PLACEHOLDER;

  const issues = evaluation.selectedConditions.flatMap((condition, index) => {
    if (!condition || condition.status === "VALID") return [];
    const document = documents[index];
    const instruction = condition.instruction.trim();
    return [`${document.title} — [${statusNames[condition.status]}] ${condition.name}${instruction ? `: ${instruction}` : ""}`];
  });
  const overallStatus = evaluation.status === "TDP"
    ? "Hasil pemeriksaan: Tidak Dapat Diproses (TDP)."
    : evaluation.status === "BTL"
      ? "Hasil pemeriksaan: Berkas Tidak Lengkap (BTL)."
      : "Hasil pemeriksaan: Valid.";
  const issueList = issues.length
    ? issues.map((issue, index) => `${index + 1}. ${issue}`).join("\n")
    : "Seluruh lampiran memenuhi kondisi yang dipersyaratkan.";
  const body = `${overallStatus}\n${issueList}`;

  return `${config.opening}\n\n${body}\n\n${config.closing}`;
}
