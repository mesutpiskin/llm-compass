import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Gauge,
  HardDrive,
  Heart,
  Download,
  Lock,
  Terminal,
  Unlock,
  X,
} from "lucide-react";
import { useI18n } from "../i18n";
import {
  QUANT_PRESETS,
  estimateQuantMemory,
  evaluateHardwareFit,
  type FitStatus,
} from "../lib/hardwareEngine";
import {
  formatArchitectureBadge,
  formatCompactNumber,
  formatContext,
  formatPrice,
} from "../lib/scoring";
import type {
  HardwareProfile,
  HarnessRef,
  ModelRecord,
  ProviderRef,
} from "../types";

interface ModelDetailModalProps {
  model: ModelRecord;
  providers: ProviderRef[];
  harnesses: HarnessRef[];
  hardwareProfiles: HardwareProfile[];
  onClose: () => void;
}

type ModalTab = "overview" | "hardware" | "usage";

const CONTEXT_OPTIONS = [8192, 16384, 32768, 65536, 131072];

function statusStyle(status: FitStatus): string {
  switch (status) {
    case "comfortable":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400";
    case "tight":
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400";
    case "offload":
      return "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400";
    case "no-fit":
      return "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400";
  }
}

export function ModelDetailModal({
  model,
  providers,
  harnesses,
  hardwareProfiles,
  onClose,
}: ModelDetailModalProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<ModalTab>("overview");
  const [inputMillions, setInputMillions] = useState(10);
  const [outputMillions, setOutputMillions] = useState(3);
  const [contextTokens, setContextTokens] = useState(16384);
  const [selectedQuantId, setSelectedQuantId] = useState(
    model.localRuntime?.recommendedQuant || "Q4_K_M"
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const providerMap = useMemo(
    () => new Map(providers.map((p) => [p.id, p])),
    [providers]
  );
  const harnessMap = useMemo(
    () => new Map(harnesses.map((h) => [h.id, h])),
    [harnesses]
  );

  const selectedQuant =
    QUANT_PRESETS.find((q) => q.id === selectedQuantId) ?? QUANT_PRESETS[4];

  const monthlyCost =
    inputMillions * model.pricing.inputPer1M +
    outputMillions * model.pricing.outputPer1M;

  const monthlyCachedCost =
    model.pricing.cachedInputPer1M != null
      ? inputMillions * 0.7 * model.pricing.cachedInputPer1M +
        inputMillions * 0.3 * model.pricing.inputPer1M +
        outputMillions * model.pricing.outputPer1M
      : null;

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const snippets = useMemo(() => {
    const list: { id: string; title: string; code: string }[] = [];

    if (model.openRouterId) {
      list.push({
        id: "openrouter-curl",
        title: "OpenRouter (OpenAI-compatible cURL)",
        code: `curl https://openrouter.ai/api/v1/chat/completions \\
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${model.openRouterId}",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`,
      });
    }

    if (model.openWeight) {
      if (model.localRuntime?.ollamaTag) {
        list.push({
          id: "ollama",
          title: "Ollama (Local CLI)",
          code: `ollama run ${model.localRuntime.ollamaTag}`,
        });
      }
      if (model.huggingFaceId) {
        list.push({
          id: "vllm",
          title: "vLLM (OpenAI-compatible Local Server)",
          code: `vllm serve ${model.huggingFaceId} ${model.localRuntime?.vllmFlag ?? "--max-model-len 32768"}`,
        });
        list.push({
          id: "llamacpp",
          title: "llama.cpp (Local GGUF Server)",
          code: `llama-server -hf ${model.huggingFaceId} --ctx-size 32768 --port 8080`,
        });
      }
      if (model.localRuntime?.mlxRepo) {
        list.push({
          id: "mlx",
          title: "Apple Silicon MLX (macOS)",
          code: `mlx_lm.generate --model ${model.localRuntime.mlxRepo} --prompt "Explain MoE routing"`,
        });
      }
    }
    return list;
  }, [model]);

  const domainRows = [
    { key: "coding", label: t("domains.coding"), value: model.benchmarks.coding },
    { key: "reasoning", label: t("domains.reasoning"), value: model.benchmarks.reasoning },
    { key: "finance", label: t("domains.finance"), value: model.benchmarks.finance },
    { key: "video", label: t("domains.video"), value: model.benchmarks.video },
    { key: "agentic", label: t("domains.agentic"), value: model.benchmarks.agentic },
    { key: "multilingual", label: "Multilingual", value: model.benchmarks.multilingual },
  ];

  const metricPills = [
    { label: "SWE-bench Verified", value: model.benchmarks.metrics?.sweBenchVerified, suffix: "%" },
    { label: "LiveCodeBench", value: model.benchmarks.metrics?.liveCodeBench, suffix: "%" },
    { label: "GPQA Diamond", value: model.benchmarks.metrics?.gpqaDiamond, suffix: "%" },
    { label: "AIME", value: model.benchmarks.metrics?.aime, suffix: "%" },
    { label: "FinBench", value: model.benchmarks.metrics?.finBench, suffix: "%" },
    { label: "Video-MME", value: model.benchmarks.metrics?.videoMME, suffix: "%" },
    { label: "Arena Elo", value: model.benchmarks.metrics?.arenaElo, suffix: "" },
  ].filter((m) => m.value != null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                {model.name}
              </h2>
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {model.provider}
              </span>
              {model.openWeight ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Unlock className="h-3 w-3" />
                  {t("table.openWeight")} · {model.license}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                  <Lock className="h-3 w-3" />
                  {t("table.closed")}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {model.summary.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-mono">{formatArchitectureBadge(model)}</span>
              <span>·</span>
              <span className="font-mono">{formatContext(model.contextWindow)} ctx</span>
              <span>·</span>
              <span className="font-mono">
                {formatPrice(model.pricing.inputPer1M)} / {formatPrice(model.pricing.outputPer1M)} per 1M
              </span>
              {model.huggingFaceId && (
                <a
                  href={`https://huggingface.co/${model.huggingFaceId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-sky-600 hover:underline dark:text-sky-400"
                >
                  Hugging Face <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <a
                href={model.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-zinc-600 hover:underline dark:text-zinc-300"
              >
                Docs <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("modal.close")}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex items-center gap-1 border-b border-zinc-200 bg-zinc-50/70 px-5 pt-2 dark:border-zinc-800 dark:bg-zinc-950/40">
          {(
            [
              { id: "overview", label: t("modal.tabOverview"), icon: Gauge },
              { id: "hardware", label: t("modal.tabHardware"), icon: Cpu },
              { id: "usage", label: t("modal.tabUsage"), icon: Terminal },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-50"
                  : "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {tab === "overview" && (
            <>
              {/* Best for & Tradeoffs */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                    {t("modal.bestFor")}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                    {model.summary.bestFor.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    {t("modal.tradeoffs")}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                    {model.summary.tradeoffs.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Domain Capability Bars */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t("modal.domainScores")}
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {domainRows.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800"
                    >
                      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        {row.label}
                      </span>
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div
                            className={`h-full rounded-full ${
                              row.value >= 90
                                ? "bg-emerald-500"
                                : row.value >= 80
                                ? "bg-sky-500"
                                : row.value >= 70
                                ? "bg-amber-500"
                                : "bg-zinc-400"
                            }`}
                            style={{ width: `${row.value}%` }}
                          />
                        </div>
                        <span className="w-7 text-right font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular">
                          {row.value > 0 ? row.value : "—"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Public Metrics */}
              {metricPills.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {t("modal.publicMetrics")}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {metricPills.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-950/50"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          {m.label}
                        </div>
                        <div className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular">
                          {m.value}
                          {m.suffix}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {t("modal.methodology")}: {model.benchmarks.methodology}
                    {model.benchmarks.sources?.length
                      ? ` · Sources: ${model.benchmarks.sources.join(", ")}`
                      : ""}
                  </p>
                </div>
              )}

              {/* Interactive Monthly Cost Calculator */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  {t("modal.costCalcTitle")}
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                      {t("modal.costCalcInput")}: <strong className="font-mono text-zinc-900 dark:text-zinc-100">{inputMillions}M</strong>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={200}
                      value={inputMillions}
                      onChange={(e) => setInputMillions(Number(e.target.value))}
                      className="mt-1.5 w-full accent-zinc-900 dark:accent-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                      {t("modal.costCalcOutput")}: <strong className="font-mono text-zinc-900 dark:text-zinc-100">{outputMillions}M</strong>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={outputMillions}
                      onChange={(e) => setOutputMillions(Number(e.target.value))}
                      className="mt-1.5 w-full accent-zinc-900 dark:accent-sky-400"
                    />
                  </div>
                  <div className="flex flex-col justify-center rounded-lg bg-white px-3 py-2 border border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {t("modal.costCalcTotal")}
                    </div>
                    <div className="font-mono text-lg font-bold text-zinc-900 dark:text-zinc-50 tabular">
                      ${monthlyCost.toFixed(2)}
                    </div>
                    {monthlyCachedCost != null && (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono tabular">
                        {t("modal.costCalcCached")}: ${monthlyCachedCost.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "hardware" && (
            <>
              {!model.openWeight ? (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center dark:border-zinc-800 dark:bg-zinc-950/60">
                  <Lock className="mx-auto h-7 w-7 text-zinc-400" />
                  <h3 className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {t("hw.closedNoticeTitle")}
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
                    {t("hw.closedNoticeBody")}
                  </p>
                </div>
              ) : (
                <>
                  {/* Hugging Face & Architecture Info Card */}
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        {t("hw.hfCardTitle")}
                      </h3>
                      {model.huggingFaceId && (
                        <a
                          href={`https://huggingface.co/${model.huggingFaceId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
                        >
                          {model.huggingFaceId}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="text-[10px] uppercase text-zinc-500">{t("hw.architecture")}</div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {formatArchitectureBadge(model)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="text-[10px] uppercase text-zinc-500">{t("hw.license")}</div>
                        <div className="mt-0.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {model.license}
                        </div>
                      </div>
                      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="flex items-center gap-1 text-[10px] uppercase text-zinc-500">
                          <Download className="h-3 w-3" /> {t("hw.downloads")}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular">
                          {formatCompactNumber(model.huggingFaceStats?.downloads)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="flex items-center gap-1 text-[10px] uppercase text-zinc-500">
                          <Heart className="h-3 w-3" /> {t("hw.likes")}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular">
                          {formatCompactNumber(model.huggingFaceStats?.likes)}
                          {model.huggingFaceStats?.safetensorsSizeGB
                            ? ` · ${model.huggingFaceStats.safetensorsSizeGB} GB`
                            : ""}
                        </div>
                      </div>
                    </div>

                    {(model.architecture.notes || model.localRuntime?.ggufNote) && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {model.localRuntime?.ggufNote ?? model.architecture.notes}
                      </p>
                    )}
                  </div>

                  {/* Quantization Matrix */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        {t("hw.quantMatrixTitle")}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-zinc-500 dark:text-zinc-400">{t("hw.contextLength")}:</span>
                        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                          {CONTEXT_OPTIONS.map((ctx) => (
                            <button
                              key={ctx}
                              type="button"
                              onClick={() => setContextTokens(ctx)}
                              className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                                contextTokens === ctx
                                  ? "bg-white font-semibold text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
                                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
                              }`}
                            >
                              {formatContext(ctx)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                            <th className="px-3 py-2">{t("hw.quantCol")}</th>
                            <th className="px-3 py-2">{t("hw.formatCol")}</th>
                            <th className="px-3 py-2">{t("hw.weightsCol")}</th>
                            <th className="px-3 py-2">{t("hw.kvCol")}</th>
                            <th className="px-3 py-2">{t("hw.totalVramCol")}</th>
                            <th className="px-3 py-2">{t("hw.qualityCol")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                          {QUANT_PRESETS.map((q) => {
                            const mem = estimateQuantMemory(model, q, contextTokens);
                            if (!mem) return null;
                            const isSelected = q.id === selectedQuant.id;
                            return (
                              <tr
                                key={q.id}
                                onClick={() => setSelectedQuantId(q.id)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected
                                    ? "bg-sky-50/70 dark:bg-sky-950/30"
                                    : "hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                                }`}
                              >
                                <td className="px-3 py-2 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                                  {q.label}
                                </td>
                                <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                                  {q.format}
                                </td>
                                <td className="px-3 py-2 font-mono tabular text-zinc-700 dark:text-zinc-300">
                                  {mem.weightsGB} GB
                                </td>
                                <td className="px-3 py-2 font-mono tabular text-zinc-500 dark:text-zinc-400">
                                  +{(mem.kvCacheGB + mem.overheadGB).toFixed(1)} GB
                                </td>
                                <td className="px-3 py-2 font-mono font-semibold tabular text-zinc-900 dark:text-zinc-100">
                                  {mem.totalGB} GB
                                </td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                                      q.qualityTier === "recommended"
                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                                        : q.qualityTier === "lossless" || q.qualityTier === "near-lossless"
                                        ? "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400"
                                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                                    }`}
                                  >
                                    {q.qualityTier}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Hardware Compatibility & Estimated Speed */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        {t("hw.compatTitle")}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-1 font-mono text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                        <HardDrive className="h-3.5 w-3.5" />
                        {selectedQuant.label} · {formatContext(contextTokens)} ctx
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                            <th className="px-3 py-2">{t("hw.deviceCol")}</th>
                            <th className="px-3 py-2">{t("hw.memoryCol")}</th>
                            <th className="px-3 py-2">{t("hw.fitCol")}</th>
                            <th className="px-3 py-2 text-right">{t("hw.speedCol")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                          {hardwareProfiles.map((hw) => {
                            const ev = evaluateHardwareFit(
                              model,
                              selectedQuant,
                              hw,
                              contextTokens
                            );
                            if (!ev) return null;
                            const statusKey =
                              ev.status === "comfortable"
                                ? "hw.statusComfortable"
                                : ev.status === "tight"
                                ? "hw.statusTight"
                                : ev.status === "offload"
                                ? "hw.statusOffload"
                                : "hw.statusNoFit";
                            return (
                              <tr
                                key={hw.id}
                                className={
                                  ev.status === "no-fit" ? "opacity-50" : ""
                                }
                              >
                                <td className="px-3 py-2">
                                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                                    {hw.name}
                                  </div>
                                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                    {hw.bandwidthGBs.toLocaleString()} GB/s · ~${hw.approxPriceUSD.toLocaleString()}
                                  </div>
                                </td>
                                <td className="px-3 py-2 font-mono tabular text-zinc-700 dark:text-zinc-300">
                                  {ev.memory.totalGB} / {hw.memoryGB} GB
                                </td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${statusStyle(
                                      ev.status
                                    )}`}
                                  >
                                    {t(statusKey)}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold tabular text-zinc-900 dark:text-zinc-100">
                                  {ev.estimatedTokPerSec
                                    ? `~${ev.estimatedTokPerSec} tok/s`
                                    : "—"}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {t("hw.speedDisclaimer")}
                    </p>
                  </div>
                </>
              )}
            </>
          )}

          {tab === "usage" && (
            <>
              {/* Providers */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t("usage.providersTitle")}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {model.ecosystem.providers.map((pid) => {
                    const p = providerMap.get(pid);
                    if (!p) return null;
                    return (
                      <a
                        key={p.id}
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600"
                      >
                        <span>{p.name}</span>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] uppercase text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                          {p.type}
                        </span>
                        <ExternalLink className="h-3 w-3 text-zinc-400" />
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* Harnesses */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t("usage.harnessesTitle")}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {model.ecosystem.harnesses.map((hid) => {
                    const h = harnessMap.get(hid);
                    if (!h) return null;
                    return (
                      <a
                        key={h.id}
                        href={h.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200 dark:hover:border-zinc-600"
                      >
                        <span>{h.name}</span>
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                          {h.category}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* Quick-Start Snippets */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t("usage.quickstartTitle")}
                </h3>
                <div className="space-y-3">
                  {snippets.map((s) => (
                    <div
                      key={s.id}
                      className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-950">
                        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          {s.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(s.id, s.code)}
                          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        >
                          {copiedId === s.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              {t("usage.copied")}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              {t("usage.copy")}
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto bg-zinc-950 p-3 font-mono text-xs text-zinc-100">
                        <code>{s.code}</code>
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
