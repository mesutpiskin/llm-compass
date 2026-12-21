import { useEffect, useMemo, useState } from "react";
import {
  Code2,
  Coins,
  Cpu,
  Gamepad2,
  RotateCcw,
  Swords,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useI18n } from "../i18n";
import {
  QUANT_PRESETS,
  evaluateHardwareFit,
} from "../lib/hardwareEngine";
import {
  getCostAnalogy,
  getFighterTitle,
  getHardwareAnalogy,
} from "../lib/eli5";
import {
  formatPrice,
  getBlendedCostPer1M,
  getOverallScore,
  getValueScore,
} from "../lib/scoring";
import type { HardwareProfile, ModelRecord } from "../types";
import {
  GraphicsContestCanvas,
  type ContestScene,
} from "./GraphicsContestCanvas";

interface VersusArenaModalProps {
  models: ModelRecord[];
  hardwareProfiles: HardwareProfile[];
  initialA?: ModelRecord | null;
  initialB?: ModelRecord | null;
  onClose: () => void;
}

type ArenaMode = "overall" | "coding" | "graphics" | "cost" | "speed";

const PRESETS: { label: string; a: string; b: string }[] = [
  { label: "Fable 5.2 vs GPT-6.3 Astra", a: "anthropic/claude-fable-5.2", b: "openai/gpt-6.3-astra" },
  { label: "Qwen4 35B (Local) vs Sonnet 5.5", a: "qwen/qwen4-35b-a3b", b: "anthropic/claude-sonnet-5.5" },
  { label: "DeepSeek V4 Pro vs Gemini 4 Carbon", a: "deepseek/deepseek-v4-pro-0813", b: "google/gemini-4-carbon" },
  { label: "Amazon Ergo vs GLM 5.4", a: "amazon/ergo-1.0", b: "z-ai/glm-5.4" },
];

const SAMPLE_STREAM =
  "function solveOrbitalPhysics(bodies, dt) { const G = 6.674e-11; for (const a of bodies) { for (const b of bodies) { if (a === b) continue; const dx = b.x - a.x; const dy = b.y - a.y; const dist = Math.hypot(dx, dy) + 1e-4; const f = (G * a.m * b.m) / (dist * dist); a.vx += (f * dx / dist / a.m) * dt; a.vy += (f * dy / dist / a.m) * dt; } } return bodies; } // All unit tests passing cleanly with zero regressions.";

export function VersusArenaModal({
  models,
  hardwareProfiles,
  initialA,
  initialB,
  onClose,
}: VersusArenaModalProps) {
  const { t, locale } = useI18n();

  const [idA, setIdA] = useState(
    initialA?.id ??
      models.find((m) => m.id === "anthropic/claude-fable-5.2")?.id ??
      models[0].id
  );
  const [idB, setIdB] = useState(
    initialB?.id ??
      models.find((m) => m.id === "openai/gpt-6.3-astra")?.id ??
      models[1]?.id ??
      models[0].id
  );
  const [mode, setMode] = useState<ArenaMode>("overall");
  const [scene, setScene] = useState<ContestScene>("arcade");
  const [hardwareId, setHardwareId] = useState("mac-m4-pro-48gb");
  const [fightKey, setFightKey] = useState(0);
  const [codeTick, setCodeTick] = useState(0);
  const [streamCharsA, setStreamCharsA] = useState(0);
  const [streamCharsB, setStreamCharsB] = useState(0);

  const fighterA = useMemo(
    () => models.find((m) => m.id === idA) ?? models[0],
    [idA, models]
  );
  const fighterB = useMemo(
    () => models.find((m) => m.id === idB) ?? models[1] ?? models[0],
    [idB, models]
  );

  const selectedHw = useMemo(
    () => hardwareProfiles.find((h) => h.id === hardwareId) ?? hardwareProfiles[2],
    [hardwareId, hardwareProfiles]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Animated coding duel progress
  useEffect(() => {
    if (mode !== "coding") return;
    setCodeTick(0);
    const id = setInterval(() => {
      setCodeTick((prev) => (prev >= 100 ? 100 : prev + 5));
    }, 80);
    return () => clearInterval(id);
  }, [mode, idA, idB, fightKey]);

  // Real-time token speed race
  const q4 = QUANT_PRESETS.find((q) => q.id === "Q4_K_M")!;
  const evalA = fighterA.openWeight
    ? evaluateHardwareFit(fighterA, q4, selectedHw, 8192)
    : null;
  const evalB = fighterB.openWeight
    ? evaluateHardwareFit(fighterB, q4, selectedHw, 8192)
    : null;

  const speedA = fighterA.openWeight
    ? evalA?.estimatedTokPerSec ?? 0
    : Math.round(75 + (100 - fighterA.benchmarks.reasoning) * 1.1);
  const speedB = fighterB.openWeight
    ? evalB?.estimatedTokPerSec ?? 0
    : Math.round(75 + (100 - fighterB.benchmarks.reasoning) * 1.1);

  useEffect(() => {
    if (mode !== "speed") return;
    setStreamCharsA(0);
    setStreamCharsB(0);
    const id = setInterval(() => {
      setStreamCharsA((prev) =>
        speedA <= 0 ? 0 : Math.min(SAMPLE_STREAM.length, prev + Math.max(1, Math.round(speedA * 0.28)))
      );
      setStreamCharsB((prev) =>
        speedB <= 0 ? 0 : Math.min(SAMPLE_STREAM.length, prev + Math.max(1, Math.round(speedB * 0.28)))
      );
    }, 70);
    return () => clearInterval(id);
  }, [mode, speedA, speedB, fightKey]);

  const rounds = [
    { label: t("domains.coding"), a: fighterA.benchmarks.coding, b: fighterB.benchmarks.coding },
    { label: t("domains.reasoning"), a: fighterA.benchmarks.reasoning, b: fighterB.benchmarks.reasoning },
    { label: t("domains.finance"), a: fighterA.benchmarks.finance, b: fighterB.benchmarks.finance },
    { label: t("domains.video"), a: fighterA.benchmarks.video, b: fighterB.benchmarks.video },
    { label: t("domains.agentic"), a: fighterA.benchmarks.agentic, b: fighterB.benchmarks.agentic },
    { label: t("domains.value"), a: getValueScore(fighterA), b: getValueScore(fighterB) },
  ];

  const totalA = getOverallScore(fighterA);
  const totalB = getOverallScore(fighterB);
  const winner =
    Math.abs(totalA - totalB) < 0.4 ? null : totalA > totalB ? fighterA : fighterB;

  const costA = Math.max(0.01, getBlendedCostPer1M(fighterA));
  const costB = Math.max(0.01, getBlendedCostPer1M(fighterB));
  const tokensPer10A = 10 / costA;
  const tokensPer10B = 10 / costB;

  const triggerReplay = () => setFightKey((k) => k + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-2.5 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        key={fightKey}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Arena Banner */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-950 px-5 py-3.5 text-white dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-rose-500">
              <Swords className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight sm:text-base">
                {t("arena.title")}
              </h2>
              <p className="hidden sm:block text-[11px] text-zinc-400">
                {t("arena.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerReplay}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("arena.fightBtn")}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Iconic Presets Strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200 bg-zinc-50 px-5 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mr-1">
            {t("arena.presets")}:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setIdA(p.a);
                setIdB(p.b);
                triggerReplay();
              }}
              className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 hover:border-sky-400 hover:text-sky-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-sky-500"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Fighter Selection Ring Header */}
          <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
            {/* Blue Corner */}
            <div className="rounded-xl border-2 border-sky-500/40 bg-sky-50/40 p-3.5 dark:bg-sky-950/20">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                <span>{t("arena.cornerA")}</span>
                <span className="font-mono">{totalA} PTS</span>
              </div>
              <select
                value={fighterA.id}
                onChange={(e) => {
                  setIdA(e.target.value);
                  triggerReplay();
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-bold text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.provider})
                  </option>
                ))}
              </select>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold text-sky-700 dark:text-sky-300">
                  {getFighterTitle(fighterA, locale)}
                </span>
                <span>{getHardwareAnalogy(fighterA, locale)}</span>
              </div>
            </div>

            {/* Animated VS Slam Badge */}
            <div className="flex flex-col items-center justify-center">
              <div className="animate-vs-slam flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-indigo-600 to-rose-500 text-base font-black tracking-tighter text-white shadow-lg">
                VS
              </div>
            </div>

            {/* Red Corner */}
            <div className="rounded-xl border-2 border-rose-500/40 bg-rose-50/40 p-3.5 dark:bg-rose-950/20">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <span>{t("arena.cornerB")}</span>
                <span className="font-mono">{totalB} PTS</span>
              </div>
              <select
                value={fighterB.id}
                onChange={(e) => {
                  setIdB(e.target.value);
                  triggerReplay();
                }}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-bold text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.provider})
                  </option>
                ))}
              </select>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold text-rose-700 dark:text-rose-300">
                  {getFighterTitle(fighterB, locale)}
                </span>
                <span>{getHardwareAnalogy(fighterB, locale)}</span>
              </div>
            </div>
          </div>

          {/* Arena Mode Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "overall", icon: Trophy, label: t("arena.modeOverall") },
                { id: "coding", icon: Code2, label: t("arena.modeCoding") },
                { id: "graphics", icon: Gamepad2, label: t("arena.modeGraphics") },
                { id: "cost", icon: Coins, label: t("arena.modeCost") },
                { id: "speed", icon: Zap, label: t("arena.modeSpeed") },
              ] as const
            ).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  mode === id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* MODE 1: OVERALL CHAMPIONSHIP */}
          {mode === "overall" && (
            <div className="space-y-4 animate-ring-shake">
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
                {rounds.map((r) => {
                  const aWins = r.a > r.b + 0.5;
                  const bWins = r.b > r.a + 0.5;
                  return (
                    <div key={r.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-mono font-bold tabular ${
                            aWins ? "text-sky-600 dark:text-sky-400" : "text-zinc-500"
                          }`}
                        >
                          {r.a > 0 ? r.a.toFixed(0) : "—"}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                          {r.label}
                        </span>
                        <span
                          className={`font-mono font-bold tabular ${
                            bWins ? "text-rose-600 dark:text-rose-400" : "text-zinc-500"
                          }`}
                        >
                          {r.b > 0 ? r.b.toFixed(0) : "—"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="flex justify-end h-2.5 overflow-hidden rounded-l-full bg-zinc-200 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-l-full bg-sky-500 transition-all duration-700"
                            style={{ width: `${r.a}%` }}
                          />
                        </div>
                        <div className="flex justify-start h-2.5 overflow-hidden rounded-r-full bg-zinc-200 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-r-full bg-rose-500 transition-all duration-700"
                            style={{ width: `${r.b}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Referee Verdict */}
              <div className="rounded-xl border border-amber-300/60 bg-amber-50/60 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      {winner ? `${t("arena.winner")}: ${winner.name}` : t("arena.draw")}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-zinc-600 dark:text-zinc-300">
                    {costA < costB
                      ? `${fighterA.name} is ${(costB / costA).toFixed(1)}x cheaper`
                      : costB < costA
                      ? `${fighterB.name} is ${(costA / costB).toFixed(1)}x cheaper`
                      : "Same API price"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300">
                  <strong>{fighterA.name}:</strong> {getCostAnalogy(fighterA, locale)} ·{" "}
                  <strong>{fighterB.name}:</strong> {getCostAnalogy(fighterB, locale)}.
                </p>
              </div>
            </div>
          )}

          {/* MODE 2: CODING DUEL */}
          {mode === "coding" && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t("arena.codingSubtitle")}
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { m: fighterA, color: "sky", border: "border-sky-500/40" },
                  { m: fighterB, color: "rose", border: "border-rose-500/40" },
                ].map(({ m, color, border }) => {
                  const pct = Math.min(m.benchmarks.coding, codeTick);
                  const passedTests = Math.round((pct / 100) * 12);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border ${border} bg-zinc-950 p-4 text-zinc-100 space-y-3`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">{m.name}</span>
                        <span className="font-mono text-xs text-emerald-400">
                          {passedTests}/12 tests passed
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${
                            color === "sky" ? "bg-sky-500" : "bg-rose-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="space-y-1 font-mono text-[11px] text-zinc-400">
                        <div>
                          {codeTick > 15 ? "✓" : "…"} Parsing multi-file repo context ({m.benchmarks.coding}/100)
                        </div>
                        <div>
                          {codeTick > 45 ? "✓" : "…"} Generating clean minimal diff patch
                        </div>
                        <div>
                          {codeTick > 75
                            ? m.benchmarks.coding >= 85
                              ? "✓ Zero edge-case regressions (SWE-bench tier)"
                              : "△ Minor edge-case retry needed"
                            : "… Running unit test suite..."}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-zinc-800 pt-2 text-[11px] font-mono text-zinc-400">
                        <span>SWE-bench: {m.benchmarks.metrics?.sweBenchVerified ?? "—"}%</span>
                        <span>LiveCode: {m.benchmarks.metrics?.liveCodeBench ?? "—"}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 3: GAME & GRAPHICS CONTEST */}
          {mode === "graphics" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t("arena.graphicsSubtitle")}
                </p>
                <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                  {(
                    [
                      { id: "arcade", label: t("arena.sceneArcade") },
                      { id: "neon", label: t("arena.sceneNeon") },
                      { id: "ui", label: t("arena.sceneUi") },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScene(s.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        scene === s.id
                          ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <GraphicsContestCanvas
                  model={fighterA}
                  scene={scene}
                  accentHex="#38bdf8"
                  cornerLabel={t("arena.cornerA")}
                />
                <GraphicsContestCanvas
                  model={fighterB}
                  scene={scene}
                  accentHex="#f43f5e"
                  cornerLabel={t("arena.cornerB")}
                />
              </div>
            </div>
          )}

          {/* MODE 4: $10 COST BOUT */}
          {mode === "cost" && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t("arena.costSubtitle")}
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { m: fighterA, tok10: tokensPer10A, color: "bg-sky-500", border: "border-sky-500/40" },
                  { m: fighterB, tok10: tokensPer10B, color: "bg-rose-500", border: "border-rose-500/40" },
                ].map(({ m, tok10, color, border }) => {
                  const maxTok = Math.max(tokensPer10A, tokensPer10B, 1);
                  const books = Math.round(tok10 * 10); // ~100K tokens ≈ 1 novel
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border ${border} bg-zinc-50/70 p-4 dark:bg-zinc-950/60 space-y-2.5`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                          {m.name}
                        </span>
                        <span className="font-mono text-xs text-zinc-500">
                          {formatPrice(m.pricing.inputPer1M)} / {formatPrice(m.pricing.outputPer1M)}
                        </span>
                      </div>
                      <div className="font-mono text-2xl font-black text-zinc-900 dark:text-zinc-50 tabular">
                        {tok10 >= 10 ? tok10.toFixed(1) : tok10.toFixed(2)}M{" "}
                        <span className="text-xs font-normal text-zinc-500">tokens / $10</span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                        <div
                          className={`h-full rounded-full ${color} transition-all duration-700`}
                          style={{ width: `${Math.max(4, (tok10 / maxTok) * 100)}%` }}
                        />
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        ≈ <strong>{books.toLocaleString()}</strong> full novels ·{" "}
                        {getCostAnalogy(m, locale)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 5: LOCAL SPEED RACE */}
          {mode === "speed" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t("arena.speedSubtitle")}
                </p>
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                  <Cpu className="h-3.5 w-3.5 text-zinc-400" />
                  <select
                    value={hardwareId}
                    onChange={(e) => setHardwareId(e.target.value)}
                    className="bg-transparent text-xs font-medium text-zinc-800 focus:outline-none dark:text-zinc-200"
                  >
                    {hardwareProfiles.map((hw) => (
                      <option key={hw.id} value={hw.id} className="dark:bg-zinc-900">
                        {hw.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { m: fighterA, spd: speedA, chars: streamCharsA, border: "border-sky-500/40", text: "text-sky-400" },
                  { m: fighterB, spd: speedB, chars: streamCharsB, border: "border-rose-500/40", text: "text-rose-400" },
                ].map(({ m, spd, chars, border, text }) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border ${border} bg-zinc-950 p-4 text-zinc-100 space-y-2.5`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{m.name}</span>
                      <span className={`font-mono text-xs font-bold ${text}`}>
                        {spd > 0
                          ? `~${spd} tok/s ${m.openWeight ? "(Local Q4)" : "(Cloud API)"}`
                          : "Exceeds VRAM on this device"}
                      </span>
                    </div>
                    <div className="h-28 overflow-hidden rounded-lg bg-zinc-900 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-300">
                      {spd > 0 ? (
                        <>
                          {SAMPLE_STREAM.slice(0, chars)}
                          <span className="animate-pulse text-white">▍</span>
                        </>
                      ) : (
                        <span className="text-zinc-500">
                          Too large for {selectedHw.name}. Pick larger hardware (e.g. Mac 128GB / 512GB or H100) to race this model locally.
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
