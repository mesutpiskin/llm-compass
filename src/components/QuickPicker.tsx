import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Code2,
  Coins,
  Cpu,
  DollarSign,
  Film,
  Sparkles,
  Swords,
  Trophy,
  Wallet,
} from "lucide-react";
import { useI18n } from "../i18n";
import {
  getCostAnalogy,
  getHardwareAnalogy,
  getWizardRecommendations,
  type WizardGoal,
} from "../lib/eli5";
import { formatPrice, getDomainScore } from "../lib/scoring";
import type { HardwareProfile, ModelRecord } from "../types";

interface QuickPickerProps {
  models: ModelRecord[];
  hardwareProfiles: HardwareProfile[];
  simpleMode: boolean;
  onSelectModel: (m: ModelRecord) => void;
  onOpenVersus: (a: ModelRecord, b: ModelRecord) => void;
}

const GOALS: { id: WizardGoal; icon: typeof Code2; labelKey: string }[] = [
  { id: "coding", icon: Code2, labelKey: "wizard.goalCoding" },
  { id: "finance", icon: DollarSign, labelKey: "wizard.goalFinance" },
  { id: "video", icon: Film, labelKey: "wizard.goalVideo" },
  { id: "local", icon: Cpu, labelKey: "wizard.goalLocal" },
  { id: "budget", icon: Wallet, labelKey: "wizard.goalBudget" },
];

export function QuickPicker({
  models,
  hardwareProfiles,
  simpleMode,
  onSelectModel,
  onOpenVersus,
}: QuickPickerProps) {
  const { t, locale } = useI18n();
  const [goal, setGoal] = useState<WizardGoal>("coding");
  const [collapsed, setCollapsed] = useState(false);

  const recs = getWizardRecommendations(models, goal, hardwareProfiles);

  const cards = [
    {
      badge: t("wizard.bestOverall"),
      icon: Trophy,
      accent: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50",
      model: recs.bestOverall,
    },
    {
      badge: t("wizard.bestValue"),
      icon: Sparkles,
      accent: "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50",
      model: recs.bestValue,
    },
    {
      badge: t("wizard.cheapest"),
      icon: Coins,
      accent: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50",
      model: recs.cheapest,
    },
    {
      badge: t("wizard.bestLocal"),
      icon: Cpu,
      accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50",
      model: recs.bestLocal,
    },
  ];

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t("wizard.title")}
          </h2>
          {!collapsed && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {t("wizard.subtitle")}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenVersus(recs.bestOverall, recs.bestValue)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-600 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-transform hover:scale-[1.02] hover:from-sky-500 hover:to-indigo-500"
          >
            <Swords className="h-3.5 w-3.5" />
            {t("wizard.pitInRing")}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            {collapsed ? (
              <>
                {t("wizard.show")} <ChevronDown className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                {t("wizard.hide")} <ChevronUp className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-3 space-y-3">
          {/* Goal Pills */}
          <div className="flex flex-wrap gap-1.5">
            {GOALS.map(({ id, icon: Icon, labelKey }) => (
              <button
                key={id}
                type="button"
                onClick={() => setGoal(id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  goal === id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t(labelKey)}
              </button>
            ))}
          </div>

          {/* 4 Instant Podium Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(({ badge, icon: Icon, accent, model }) => (
              <button
                key={badge}
                type="button"
                onClick={() => onSelectModel(model)}
                className="group flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3 text-left transition-all hover:border-zinc-400 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${accent}`}
                    >
                      <Icon className="h-3 w-3" />
                      {badge}
                    </span>
                    <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100 tabular">
                      {getDomainScore(model, goal === "budget" ? "value" : goal === "local" ? "overall" : goal).toFixed(1)}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-zinc-900 group-hover:text-sky-600 dark:text-zinc-50 dark:group-hover:text-sky-400">
                    {model.name}{" "}
                    <span className="text-xs font-normal text-zinc-500">
                      · {model.provider}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                    {model.summary.tagline}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-zinc-200/60 pt-2 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  <span className="truncate">
                    {simpleMode
                      ? getCostAnalogy(model, locale)
                      : `${formatPrice(model.pricing.inputPer1M)} / ${formatPrice(model.pricing.outputPer1M)}`}
                  </span>
                  <span className="shrink-0 font-medium text-zinc-700 dark:text-zinc-300">
                    {model.openWeight
                      ? simpleMode
                        ? getHardwareAnalogy(model, locale).split("(")[0].trim()
                        : "Open-Weight"
                      : "API"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
