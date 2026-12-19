import type { HardwareProfile, ModelRecord } from "../types";

export interface QuantPreset {
  id: string;
  label: string;
  bitsPerWeight: number;
  qualityTier: "lossless" | "near-lossless" | "recommended" | "compact" | "extreme";
  format: string;
}

export const QUANT_PRESETS: QuantPreset[] = [
  { id: "BF16", label: "BF16 / FP16", bitsPerWeight: 16, qualityTier: "lossless", format: "Safetensors / vLLM" },
  { id: "FP8", label: "FP8", bitsPerWeight: 8.2, qualityTier: "near-lossless", format: "vLLM / SGLang / Hopper+" },
  { id: "Q8_0", label: "Q8_0", bitsPerWeight: 8.5, qualityTier: "near-lossless", format: "GGUF / MLX 8-bit" },
  { id: "Q6_K", label: "Q6_K", bitsPerWeight: 6.6, qualityTier: "near-lossless", format: "GGUF / MLX 6-bit" },
  { id: "Q4_K_M", label: "Q4_K_M", bitsPerWeight: 4.85, qualityTier: "recommended", format: "GGUF / Ollama / MLX 4-bit" },
  { id: "IQ4_XS", label: "IQ4_XS", bitsPerWeight: 4.25, qualityTier: "compact", format: "GGUF imatrix" },
  { id: "Q3_K_M", label: "Q3_K_M", bitsPerWeight: 3.9, qualityTier: "compact", format: "GGUF" },
  { id: "IQ2_XXS", label: "IQ2_XXS", bitsPerWeight: 2.5, qualityTier: "extreme", format: "GGUF imatrix" },
];

export interface MemoryBreakdown {
  weightsGB: number;
  kvCacheGB: number;
  overheadGB: number;
  totalGB: number;
}

export type FitStatus = "comfortable" | "tight" | "offload" | "no-fit";

export interface HardwareEvaluation {
  hardware: HardwareProfile;
  status: FitStatus;
  memory: MemoryBreakdown;
  estimatedTokPerSec: number | null;
}

export function estimateQuantMemory(
  model: ModelRecord,
  quant: QuantPreset,
  contextTokens = 16384
): MemoryBreakdown | null {
  const totalB = model.architecture.totalParamsB;
  if (!model.openWeight || !totalB) return null;

  const activeB = model.architecture.activeParamsB ?? totalB;
  const kvFactor = model.architecture.kvCacheFactor ?? 0.5;

  const weightsGB = (totalB * quant.bitsPerWeight) / 8;

  // Transparent GQA/MLA-adjusted KV cache estimate (FP16 KV cache)
  const kvPer1kTokensGB = Math.min(0.32, Math.max(0.03, Math.sqrt(activeB) * 0.032 * kvFactor));
  const kvCacheGB = (contextTokens / 1000) * kvPer1kTokensGB;

  const overheadGB = Math.max(0.8, weightsGB * 0.06);
  const totalGB = weightsGB + kvCacheGB + overheadGB;

  return {
    weightsGB: Number(weightsGB.toFixed(1)),
    kvCacheGB: Number(kvCacheGB.toFixed(1)),
    overheadGB: Number(overheadGB.toFixed(1)),
    totalGB: Number(totalGB.toFixed(1)),
  };
}

export function evaluateHardwareFit(
  model: ModelRecord,
  quant: QuantPreset,
  hardware: HardwareProfile,
  contextTokens = 16384
): HardwareEvaluation | null {
  const memory = estimateQuantMemory(model, quant, contextTokens);
  if (!memory) return null;

  const activeB = model.architecture.activeParamsB ?? model.architecture.totalParamsB ?? 1;
  const activeBytesGB = (activeB * quant.bitsPerWeight) / 8;

  let status: FitStatus = "no-fit";
  if (memory.totalGB <= hardware.usableMemoryGB * 0.88) {
    status = "comfortable";
  } else if (memory.totalGB <= hardware.usableMemoryGB) {
    status = "tight";
  } else if (memory.totalGB <= hardware.usableMemoryGB * 1.45 && model.architecture.type === "moe") {
    status = "offload";
  }

  let estimatedTokPerSec: number | null = null;
  if (status !== "no-fit") {
    // Bandwidth-bound single-stream decode estimate: tok/s ≈ (BW * efficiency) / active_weights_GB
    let efficiency = 0.72;
    if (hardware.category === "consumer-gpu") efficiency = 0.76;
    if (hardware.category === "workstation-gpu") efficiency = 0.72;
    if (hardware.category === "datacenter-gpu") efficiency = 0.66;
    if (hardware.category === "apple-silicon") efficiency = 0.68;

    // Penalize non-native FP8 on Apple Silicon
    if (quant.id === "FP8" && !hardware.supportsFP8) {
      efficiency *= 0.7;
    }

    // Hybrid CPU/RAM offload drops speed to PCIe/system RAM bandwidth
    if (status === "offload") {
      efficiency = 0.16;
    }

    const rawTps = (hardware.bandwidthGBs * efficiency) / Math.max(activeBytesGB, 0.8);
    // Cap at realistic per-layer kernel launch ceiling
    estimatedTokPerSec = Math.round(Math.min(260, Math.max(2, rawTps)));
  }

  return {
    hardware,
    status,
    memory,
    estimatedTokPerSec,
  };
}

export function getMinQ4MemoryGB(model: ModelRecord): number | null {
  const q4 = QUANT_PRESETS.find((q) => q.id === "Q4_K_M")!;
  const mem = estimateQuantMemory(model, q4, 8192);
  return mem ? mem.totalGB : null;
}

export function getSmallestFittingHardware(
  model: ModelRecord,
  profiles: HardwareProfile[]
): HardwareProfile | null {
  if (!model.openWeight) return null;
  const q4 = QUANT_PRESETS.find((q) => q.id === "Q4_K_M")!;
  const mem = estimateQuantMemory(model, q4, 8192);
  if (!mem) return null;

  const sorted = [...profiles].sort((a, b) => a.memoryGB - b.memoryGB);
  return sorted.find((hw) => mem.totalGB <= hw.usableMemoryGB) ?? null;
}

export function fitsOnHardware(
  model: ModelRecord,
  hardware: HardwareProfile
): boolean {
  if (!model.openWeight) return false;
  const q4 = QUANT_PRESETS.find((q) => q.id === "Q4_K_M")!;
  const evalResult = evaluateHardwareFit(model, q4, hardware, 8192);
  return evalResult !== null && (evalResult.status === "comfortable" || evalResult.status === "tight");
}
