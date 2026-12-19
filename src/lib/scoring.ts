import type { ModelRecord, TaskDomain } from "../types";

export function getBlendedCostPer1M(model: ModelRecord): number {
  return (model.pricing.inputPer1M * 3 + model.pricing.outputPer1M) / 4;
}

export function getOverallScore(model: ModelRecord): number {
  const b = model.benchmarks;
  const score =
    b.coding * 0.26 +
    b.reasoning * 0.26 +
    b.agentic * 0.18 +
    b.finance * 0.14 +
    b.multilingual * 0.1 +
    b.video * 0.06;
  return Number(score.toFixed(1));
}

export function getValueScore(model: ModelRecord): number {
  const overall = getOverallScore(model);
  const blended = Math.max(0.02, getBlendedCostPer1M(model));
  // Smooth capability-per-dollar Pareto score normalized 0–100
  const raw = overall / (1 + Math.log10(blended * 12 + 1) * 0.28);
  return Number(Math.min(99.9, Math.max(10, raw)).toFixed(1));
}

export function getDomainScore(model: ModelRecord, domain: TaskDomain): number {
  switch (domain) {
    case "overall":
      return getOverallScore(model);
    case "value":
      return getValueScore(model);
    case "coding":
      return model.benchmarks.coding;
    case "reasoning":
      return model.benchmarks.reasoning;
    case "finance":
      return model.benchmarks.finance;
    case "video":
      return model.benchmarks.video;
    case "agentic":
      return model.benchmarks.agentic;
  }
}

export function formatContext(tokens: number): string {
  if (tokens >= 1_000_000) {
    const m = tokens / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  return `${Math.round(tokens / 1000)}K`;
}

export function formatPrice(usd: number): string {
  if (usd === 0) return "$0";
  if (usd < 0.1) return `$${usd.toFixed(3)}`;
  if (usd < 10) return `$${usd.toFixed(2)}`;
  return `$${usd.toFixed(0)}`;
}

export function formatCompactNumber(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function formatArchitectureBadge(model: ModelRecord): string {
  const { type, totalParamsB, activeParamsB } = model.architecture;
  if (type === "proprietary" || !totalParamsB) return "Proprietary";
  const fmt = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}T` : `${v}B`);
  if (type === "moe" && activeParamsB && activeParamsB < totalParamsB) {
    return `MoE ${fmt(totalParamsB)} · A${fmt(activeParamsB)}`;
  }
  return `Dense ${fmt(totalParamsB)}`;
}
