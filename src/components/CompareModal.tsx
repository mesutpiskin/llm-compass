import { X } from "lucide-react";
import { useI18n } from "../i18n";
import { getMinQ4MemoryGB } from "../lib/hardwareEngine";
import {
  formatArchitectureBadge,
  formatContext,
  formatPrice,
  getBlendedCostPer1M,
  getOverallScore,
  getValueScore,
} from "../lib/scoring";
import type { ModelRecord } from "../types";

interface CompareModalProps {
  models: ModelRecord[];
  onRemove: (id: string) => void;
  onClose: () => void;
}

export function CompareModal({ models, onRemove, onClose }: CompareModalProps) {
  const { t } = useI18n();

  const rows: { label: string; render: (m: ModelRecord) => string }[] = [
    { label: t("domains.overall"), render: (m) => `${getOverallScore(m)} / 100` },
    { label: t("domains.coding"), render: (m) => `${m.benchmarks.coding}` },
    { label: t("domains.reasoning"), render: (m) => `${m.benchmarks.reasoning}` },
    { label: t("domains.finance"), render: (m) => `${m.benchmarks.finance}` },
    { label: t("domains.video"), render: (m) => (m.benchmarks.video > 0 ? `${m.benchmarks.video}` : "—") },
    { label: t("domains.agentic"), render: (m) => `${m.benchmarks.agentic}` },
    { label: t("domains.value"), render: (m) => `${getValueScore(m)} / 100` },
    {
      label: t("table.pricing"),
      render: (m) => `${formatPrice(m.pricing.inputPer1M)} / ${formatPrice(m.pricing.outputPer1M)}`,
    },
    { label: t("table.blended"), render: (m) => `${formatPrice(getBlendedCostPer1M(m))} / 1M` },
    { label: t("table.context"), render: (m) => formatContext(m.contextWindow) },
    { label: t("hw.architecture"), render: (m) => formatArchitectureBadge(m) },
    { label: t("hw.license"), render: (m) => m.license },
    {
      label: t("table.local"),
      render: (m) => {
        const mem = getMinQ4MemoryGB(m);
        return mem ? `~${mem} GB (Q4_K_M)` : t("table.apiOnly");
      },
    },
    {
      label: "Modalities",
      render: (m) => m.modalities.input.join(", "),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
            {t("compare.title")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-auto p-5">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="py-2 pr-4 font-semibold text-zinc-500 dark:text-zinc-400">
                  {t("compare.metric")}
                </th>
                {models.map((m) => (
                  <th key={m.id} className="px-3 py-2 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                          {m.name}
                        </div>
                        <div className="text-[11px] font-normal text-zinc-500">
                          {m.provider}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(m.id)}
                        className="text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        {t("compare.remove")}
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-4 font-medium text-zinc-600 dark:text-zinc-400">
                    {row.label}
                  </td>
                  {models.map((m) => (
                    <td
                      key={m.id}
                      className="px-3 py-2.5 font-mono text-zinc-900 dark:text-zinc-100 tabular"
                    >
                      {row.render(m)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
