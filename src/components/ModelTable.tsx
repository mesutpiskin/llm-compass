import {
  ArrowDown,
  ArrowUp,
  Cpu,
  FileText,
  Film,
  Image as ImageIcon,
  Mic,
  Lock,
  Swords,
  Unlock,
} from "lucide-react";
import { useI18n } from "../i18n";
import {
  getCostAnalogy,
  getFighterTitle,
  getHardwareAnalogy,
} from "../lib/eli5";
import {
  getMinQ4MemoryGB,
  getSmallestFittingHardware,
} from "../lib/hardwareEngine";
import {
  formatArchitectureBadge,
  formatContext,
  formatPrice,
  getBlendedCostPer1M,
  getDomainScore,
} from "../lib/scoring";
import type { HardwareProfile, Modality, ModelRecord, TaskDomain } from "../types";

export type SortKey = "score" | "cost" | "context" | "vram" | "release";
export type SortDir = "asc" | "desc";

interface ModelTableProps {
  models: ModelRecord[];
  domain: TaskDomain;
  simpleMode: boolean;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  onSelectModel: (model: ModelRecord) => void;
  onChallengeModel: (model: ModelRecord) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  hardwareProfiles: HardwareProfile[];
  onResetFilters: () => void;
}

function ModalityBadge({ mod }: { mod: Modality }) {
  const icons: Record<Modality, { icon: typeof FileText; label: string }> = {
    text: { icon: FileText, label: "Text" },
    image: { icon: ImageIcon, label: "Image" },
    video: { icon: Film, label: "Video" },
    audio: { icon: Mic, label: "Audio" },
    file: { icon: FileText, label: "File" },
  };
  if (mod === "text" || mod === "file") return null;
  const { icon: Icon, label } = icons[mod];
  return (
    <span
      title={label}
      className="inline-flex items-center rounded bg-zinc-100 p-1 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
    >
      <Icon className="h-3 w-3" />
    </span>
  );
}

function scoreColor(score: number): string {
  if (score >= 90) return "bg-emerald-500";
  if (score >= 80) return "bg-sky-500";
  if (score >= 70) return "bg-amber-500";
  return "bg-zinc-400";
}

export function ModelTable({
  models,
  domain,
  simpleMode,
  sortKey,
  sortDir,
  onSort,
  onSelectModel,
  onChallengeModel,
  compareIds,
  onToggleCompare,
  hardwareProfiles,
  onResetFilters,
}: ModelTableProps) {
  const { t, locale } = useI18n();

  const SortIndicator = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return null;
    return sortDir === "desc" ? (
      <ArrowDown className="h-3 w-3 inline ml-1" />
    ) : (
      <ArrowUp className="h-3 w-3 inline ml-1" />
    );
  };

  if (models.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("table.noResults")}</p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-3 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {t("table.resetFilters")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
              <th className="w-10 px-3 py-2.5 text-center">{t("table.rank")}</th>
              <th className="px-3 py-2.5">{t("table.model")}</th>
              <th className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onSort("score")}
                  className="inline-flex items-center hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {t(`domains.${domain}`)}
                  <SortIndicator col="score" />
                </button>
              </th>
              {!simpleMode && (
                <th className="hidden xl:table-cell px-3 py-2.5">{t("table.domains")}</th>
              )}
              <th className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onSort("cost")}
                  className="inline-flex items-center hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {t("table.pricing")}
                  <SortIndicator col="cost" />
                </button>
              </th>
              <th className="hidden md:table-cell px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onSort("context")}
                  className="inline-flex items-center hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {t("table.context")}
                  <SortIndicator col="context" />
                </button>
              </th>
              <th className="hidden sm:table-cell px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onSort("vram")}
                  className="inline-flex items-center hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {t("table.local")}
                  <SortIndicator col="vram" />
                </button>
              </th>
              <th className="w-16 px-2 py-2.5 text-right">VS</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800/80">
            {models.map((model, idx) => {
              const score = getDomainScore(model, domain);
              const blended = getBlendedCostPer1M(model);
              const minVram = getMinQ4MemoryGB(model);
              const minHw = getSmallestFittingHardware(model, hardwareProfiles);
              const isCompared = compareIds.includes(model.id);

              return (
                <tr
                  key={model.id}
                  onClick={() => onSelectModel(model)}
                  className="group cursor-pointer transition-colors hover:bg-zinc-50/90 dark:hover:bg-zinc-800/50"
                >
                  {/* Rank & Compare checkbox */}
                  <td
                    className="px-3 py-3 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-mono text-xs font-medium text-zinc-400 tabular">
                        {idx + 1}
                      </span>
                      <input
                        type="checkbox"
                        checked={isCompared}
                        disabled={!isCompared && compareIds.length >= 3}
                        onChange={() => onToggleCompare(model.id)}
                        title="Compare"
                        className="h-3.5 w-3.5 rounded border-zinc-300 text-sky-600 focus:ring-sky-500 disabled:opacity-30 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </div>
                  </td>

                  {/* Model Name, Provider, Access & Architecture / Simple Nickname */}
                  <td className="px-3 py-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-zinc-900 group-hover:text-sky-600 dark:text-zinc-50 dark:group-hover:text-sky-400">
                          {model.name}
                        </span>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {model.provider}
                        </span>
                        {model.openWeight ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                            <Unlock className="h-2.5 w-2.5" />
                            {t("table.openWeight")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                            <Lock className="h-2.5 w-2.5" />
                            {t("table.closed")}
                          </span>
                        )}
                      </div>
                      {simpleMode ? (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          <span className="font-medium text-sky-600 dark:text-sky-400">
                            {getFighterTitle(model, locale)}
                          </span>
                          {" · "}
                          <span className="line-clamp-1 inline">{model.summary.bestFor[0]}</span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                          <span className="font-mono">{formatArchitectureBadge(model)}</span>
                          <span>·</span>
                          <span>{model.license}</span>
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Active Domain Score */}
                  <td className="px-3 py-3 w-36">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-50 tabular">
                        {score > 0 ? score.toFixed(1) : "—"}
                      </span>
                      <div className="h-2 w-16 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all ${scoreColor(score)}`}
                          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Mini 4-domain matrix (Geek mode) */}
                  {!simpleMode && (
                    <td className="hidden xl:table-cell px-3 py-3">
                      <div className="flex items-center gap-1.5 font-mono text-xs tabular">
                        <span title="Coding" className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {model.benchmarks.coding}
                        </span>
                        <span title="Reasoning" className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {model.benchmarks.reasoning}
                        </span>
                        <span title="Finance" className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {model.benchmarks.finance}
                        </span>
                        <span title="Video" className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {model.benchmarks.video > 0 ? model.benchmarks.video : "—"}
                        </span>
                      </div>
                    </td>
                  )}

                  {/* Pricing */}
                  <td className="px-3 py-3">
                    {simpleMode ? (
                      <div className="text-xs">
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          {getCostAnalogy(model, locale)}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-400 tabular">
                          {formatPrice(model.pricing.inputPer1M)} / {formatPrice(model.pricing.outputPer1M)}
                        </div>
                      </div>
                    ) : (
                      <div className="font-mono text-xs tabular">
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">
                          {formatPrice(model.pricing.inputPer1M)}
                          <span className="text-zinc-400"> / </span>
                          {formatPrice(model.pricing.outputPer1M)}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {t("table.blended")}: {formatPrice(blended)}
                        </div>
                      </div>
                    )}
                  </td>

                  {/* Context & Modalities */}
                  <td className="hidden md:table-cell px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300 tabular">
                        {formatContext(model.contextWindow)}
                      </span>
                      <div className="flex items-center gap-1">
                        {model.modalities.input.map((mod) => (
                          <ModalityBadge key={mod} mod={mod} />
                        ))}
                      </div>
                    </div>
                  </td>

                  {/* Local Hardware Footprint */}
                  <td className="hidden sm:table-cell px-3 py-3">
                    {simpleMode ? (
                      <span className="text-xs text-zinc-700 dark:text-zinc-300">
                        {getHardwareAnalogy(model, locale)}
                      </span>
                    ) : model.openWeight && minVram ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular">
                          <Cpu className="h-3 w-3" />
                          ~{minVram} GB
                        </span>
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {minHw ? minHw.shortName : "Cluster"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-400 dark:text-zinc-500">
                        {t("table.apiOnly")}
                      </span>
                    )}
                  </td>

                  {/* Quick VS Ring action */}
                  <td
                    className="px-2 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onChallengeModel(model)}
                      title={t("arena.vsButton")}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-sky-500 dark:hover:bg-sky-950/40 dark:hover:text-sky-400"
                    >
                      <Swords className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
        {t("table.clickHint")}
      </p>
    </div>
  );
}
