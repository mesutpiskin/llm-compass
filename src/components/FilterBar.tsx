import {
  Brain,
  Code2,
  Cpu,
  DollarSign,
  Film,
  Layers,
  Scale,
  Search,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useI18n } from "../i18n";
import type { HardwareProfile, TaskDomain } from "../types";

export type AccessFilter = "all" | "open" | "closed";

interface FilterBarProps {
  domain: TaskDomain;
  onDomainChange: (d: TaskDomain) => void;
  access: AccessFilter;
  onAccessChange: (a: AccessFilter) => void;
  search: string;
  onSearchChange: (q: string) => void;
  hardwareId: string;
  onHardwareChange: (id: string) => void;
  hardwareProfiles: HardwareProfile[];
  shownCount: number;
  totalCount: number;
  compareIds: string[];
  onOpenCompare: () => void;
  onClearCompare: () => void;
}

const DOMAIN_TABS: { id: TaskDomain; icon: typeof Layers; labelKey: string }[] = [
  { id: "overall", icon: Layers, labelKey: "domains.overall" },
  { id: "coding", icon: Code2, labelKey: "domains.coding" },
  { id: "reasoning", icon: Brain, labelKey: "domains.reasoning" },
  { id: "finance", icon: DollarSign, labelKey: "domains.finance" },
  { id: "video", icon: Film, labelKey: "domains.video" },
  { id: "agentic", icon: Wrench, labelKey: "domains.agentic" },
  { id: "value", icon: Sparkles, labelKey: "domains.value" },
];

export function FilterBar({
  domain,
  onDomainChange,
  access,
  onAccessChange,
  search,
  onSearchChange,
  hardwareId,
  onHardwareChange,
  hardwareProfiles,
  shownCount,
  totalCount,
  compareIds,
  onOpenCompare,
  onClearCompare,
}: FilterBarProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      {/* Task Domain Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {DOMAIN_TABS.map(({ id, icon: Icon, labelKey }) => {
          const active = domain === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onDomainChange(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-900"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(labelKey)}
            </button>
          );
        })}
      </div>

      {/* Filter Controls Row */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Open / Closed segmented filter */}
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {(["all", "open", "closed"] as AccessFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onAccessChange(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  access === key
                    ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                {t(`filters.${key}`)}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("filters.searchPlaceholder")}
              className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-7 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Hardware compatibility filter */}
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
            <Cpu className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <select
              aria-label={t("filters.hardwareLabel")}
              value={hardwareId}
              onChange={(e) => onHardwareChange(e.target.value)}
              className="bg-transparent text-xs font-medium text-zinc-700 focus:outline-none dark:text-zinc-200"
            >
              <option value="" className="dark:bg-zinc-900">
                {t("filters.hardwareAny")}
              </option>
              {hardwareProfiles.map((hw) => (
                <option key={hw.id} value={hw.id} className="dark:bg-zinc-900">
                  {hw.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right side: count & compare action */}
        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular">
            {t("filters.showing", { count: shownCount, total: totalCount })}
          </span>

          {compareIds.length > 0 && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenCompare}
                disabled={compareIds.length < 2}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
              >
                <Scale className="h-3.5 w-3.5" />
                {t("filters.compareSelected", { count: compareIds.length })}
              </button>
              <button
                type="button"
                onClick={onClearCompare}
                className="rounded-md px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                {t("filters.clearCompare")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
