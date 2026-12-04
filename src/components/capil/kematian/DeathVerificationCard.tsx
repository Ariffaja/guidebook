import Icon from "@/components/ui/Icon";
import type { DeathAttachmentCondition, DeathDocumentSelection, DeathVerificationDocument } from "./deathVerificationData";
import type { DeathDocumentResult } from "./deathVerificationLogic";

const badgeConfig: Record<DeathDocumentResult, { label: string; badge: string }> = {
  pending: { label: "Belum Dipilih", badge: "bg-[#eceef0] text-[#424752]" },
  VALID: { label: "Valid", badge: "bg-[#90efef] text-[#006e6e]" },
  BTL: { label: "BTL", badge: "bg-[#ffdbcc] text-[#722b00]" },
  TDP: { label: "TDP", badge: "bg-[#ffdad6] text-[#93000a]" },
};

type DeathVerificationCardProps = {
  document: DeathVerificationDocument;
  conditions: DeathAttachmentCondition[];
  selection: DeathDocumentSelection;
  result: DeathDocumentResult;
  onChange: (next: DeathDocumentSelection) => void;
};

/** Satu dokumen dengan kondisi yang dikelola mentor. */
export default function DeathVerificationCard({ document: doc, conditions, selection, result, onChange }: DeathVerificationCardProps) {
  const badge = badgeConfig[result];
  const activeConditions = conditions.filter((condition) => condition.active);

  return (
    <section className="rounded-lg border border-[#e4e8ed] bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#eceef0] pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#e6e8ea] text-[#003F87]">
            <Icon name={doc.icon} className="text-[19px]" />
          </span>
          <h2 className="text-sm font-bold text-[#191c1e]">{doc.id}. {doc.title}</h2>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${badge.badge}`}>{badge.label}</span>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-1.5">
        <legend className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#59616d]">Kondisi lampiran fisik</legend>
        {activeConditions.map((condition) => {
          const selected = selection.conditionId === condition.id;
          return (
            <label key={condition.id} className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-[12px] leading-snug transition-colors ${selected ? "border-[#9db6d4] bg-[#f2f6fb] text-[#191c1e]" : "border-[#e7eaee] bg-white text-[#424752] hover:border-[#b8c9df]"}`}>
              <input type="radio" name={`death-condition-${doc.key}`} value={condition.id} checked={selected} onChange={() => onChange({ conditionId: condition.id })} className="h-4 w-4 shrink-0 accent-[#0056B3]" />
              <span className="min-w-0 flex-1">{condition.name}</span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${condition.status === "TDP" ? "bg-red-100 text-red-800" : condition.status === "BTL" ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
                {condition.status}
              </span>
            </label>
          );
        })}
        {activeConditions.length === 0 && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">Belum ada kondisi aktif untuk dokumen ini. Hubungi mentor Capil.</p>}
      </fieldset>
    </section>
  );
}
