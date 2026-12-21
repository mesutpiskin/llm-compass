import type { HardwareProfile, ModelRecord } from "../types";
import { getMinQ4MemoryGB } from "./hardwareEngine";
import { getBlendedCostPer1M, getOverallScore, getValueScore } from "./scoring";
import type { Locale } from "../i18n";

export function getCostAnalogy(model: ModelRecord, locale: Locale): string {
  const blended = getBlendedCostPer1M(model);
  if (locale === "tr") {
    if (blended <= 0.12) return "Neredeyse bedava (çerez parası)";
    if (blended <= 0.5) return "Çok ucuz (günlük kahveden az)";
    if (blended <= 2.5) return "Dengeli (standart iş modeli)";
    if (blended <= 8) return "Orta-üst (kalite odaklı)";
    return "Lüks sınıf (en zor işler için)";
  }
  if (blended <= 0.12) return "Practically free (pennies per book)";
  if (blended <= 0.5) return "Dirt cheap (pocket change)";
  if (blended <= 2.5) return "Balanced everyday pricing";
  if (blended <= 8) return "Premium tier (high craft)";
  return "Luxury flagship (save for hard tasks)";
}

export function getHardwareAnalogy(model: ModelRecord, locale: Locale): string {
  if (!model.openWeight) {
    return locale === "tr" ? "Sadece bulut (API)" : "Cloud API only";
  }
  const vram = getMinQ4MemoryGB(model);
  if (!vram) return locale === "tr" ? "Sunucu gerekir" : "Server needed";

  if (locale === "tr") {
    if (vram <= 8) return "Herhangi bir laptopta çalışır";
    if (vram <= 16) return "Orta seviye GPU / Mac 24GB";
    if (vram <= 23) return "Oyuncu PC (RTX 4090) / Mac 32–48GB";
    if (vram <= 40) return "RTX 5090 / MacBook Pro 48GB";
    if (vram <= 104) return "Güçlü Mac Studio 128GB / 1x H100";
    if (vram <= 420) return "Mac Studio 512GB / 4x H100";
    return "Veri merkezi kümesi (8x H200)";
  }
  if (vram <= 8) return "Runs on almost any laptop";
  if (vram <= 16) return "Mid-range GPU or 24GB Mac";
  if (vram <= 23) return "Gaming PC (RTX 4090) or 48GB Mac";
  if (vram <= 40) return "RTX 5090 or 48GB MacBook Pro";
  if (vram <= 104) return "128GB Mac Studio or 1x H100";
  if (vram <= 420) return "512GB Mac Studio or 4x H100";
  return "Datacenter rack (8x H200)";
}

export function getFighterTitle(model: ModelRecord, locale: Locale): string {
  const b = model.benchmarks;
  const blended = getBlendedCostPer1M(model);
  if (b.coding >= 97) return locale === "tr" ? "Kodlama Şampiyonu" : "Grandmaster Coder";
  if (b.video >= 94) return locale === "tr" ? "Video & Çoklu Medya Kralı" : "Multimodal Titan";
  if (b.reasoning >= 96) return locale === "tr" ? "Derin Düşünür" : "Deep Reasoner";
  if (model.openWeight && (getMinQ4MemoryGB(model) ?? 999) <= 24 && b.coding >= 82) {
    return locale === "tr" ? "Lokal Ev Bilgisayarı Kralı" : "Local Home-Lab King";
  }
  if (model.openWeight && b.coding >= 90) {
    return locale === "tr" ? "Açık Kaynak Ağır Siklet" : "Open-Weight Heavyweight";
  }
  if (blended <= 0.25 && getOverallScore(model) >= 82) {
    return locale === "tr" ? "Fiyat / Performans Canavarı" : "Budget Destroyer";
  }
  if (b.finance >= 91) return locale === "tr" ? "Finans & Quant Uzmanı" : "Quant Specialist";
  return locale === "tr" ? "Çok Yönlü Savaşçı" : "All-Round Contender";
}

export type WizardGoal = "coding" | "finance" | "video" | "local" | "budget";

export interface WizardRecommendation {
  bestOverall: ModelRecord;
  bestValue: ModelRecord;
  cheapest: ModelRecord;
  bestLocal: ModelRecord;
}

export function getWizardRecommendations(
  models: ModelRecord[],
  goal: WizardGoal,
  _profiles?: HardwareProfile[]
): WizardRecommendation {
  const openLocal = models.filter(
    (m) => m.openWeight && (getMinQ4MemoryGB(m) ?? 999) <= 38
  );

  const scoreForGoal = (m: ModelRecord) => {
    if (goal === "coding") return m.benchmarks.coding * 0.7 + m.benchmarks.agentic * 0.3;
    if (goal === "finance") return m.benchmarks.finance * 0.7 + m.benchmarks.reasoning * 0.3;
    if (goal === "video") return m.benchmarks.video;
    if (goal === "budget") return getValueScore(m);
    return getOverallScore(m);
  };

  // 1. Best Overall (pure top capability for the goal)
  const sortedAll = [...models].sort((a, b) => scoreForGoal(b) - scoreForGoal(a));
  const bestOverall = sortedAll[0];

  // 2. Price / Performance (sweet spot: strong capability >= 82 with low blended cost)
  const minSweetSpot = goal === "video" ? 80 : 84;
  const sweetPool = models.filter((m) => scoreForGoal(m) >= minSweetSpot && m.id !== bestOverall.id);
  const valuePool = sweetPool.length ? sweetPool : models;
  const sortedValue = [...valuePool].sort(
    (a, b) =>
      scoreForGoal(b) / (1 + Math.log10(getBlendedCostPer1M(b) * 18 + 1) * 0.32) -
      scoreForGoal(a) / (1 + Math.log10(getBlendedCostPer1M(a) * 18 + 1) * 0.32)
  );
  const bestValue = sortedValue[0];

  // 3. Cheapest Capable (lowest API price among models that still perform solidly on the goal)
  const minCapable = goal === "video" ? 75 : 75;
  const cheapPool = models.filter(
    (m) => scoreForGoal(m) >= minCapable && m.id !== bestOverall.id && m.id !== bestValue.id
  );
  const sortedCheapest = [...(cheapPool.length ? cheapPool : models)].sort((a, b) => {
    const costDiff = getBlendedCostPer1M(a) - getBlendedCostPer1M(b);
    if (Math.abs(costDiff) > 0.005) return costDiff;
    return scoreForGoal(b) - scoreForGoal(a);
  });
  const cheapest = sortedCheapest[0];

  // 4. Best Local / Free (best open-weight model fitting <= 38GB consumer/prosumer hardware)
  const sortedLocal = [...(openLocal.length ? openLocal : models.filter((m) => m.openWeight))].sort(
    (a, b) => scoreForGoal(b) - scoreForGoal(a)
  );
  const bestLocal = sortedLocal[0];

  return {
    bestOverall,
    bestValue,
    cheapest,
    bestLocal,
  };
}
