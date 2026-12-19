export type TaskDomain =
  | "overall"
  | "coding"
  | "reasoning"
  | "finance"
  | "video"
  | "agentic"
  | "value";

export type Modality = "text" | "image" | "audio" | "video" | "file";

export interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
  cachedInputPer1M: number | null;
  source: string;
  updatedAt: string;
}

export interface ModelArchitecture {
  type: "dense" | "moe" | "hybrid" | "proprietary";
  totalParamsB: number | null;
  activeParamsB: number | null;
  defaultPrecision?: string;
  kvCacheFactor?: number;
  notes?: string;
}

export interface ModelBenchmarks {
  coding: number;
  reasoning: number;
  finance: number;
  video: number;
  agentic: number;
  multilingual: number;
  metrics?: {
    sweBenchVerified?: number | null;
    liveCodeBench?: number | null;
    gpqaDiamond?: number | null;
    aime?: number | null;
    finBench?: number | null;
    videoMME?: number | null;
    arenaElo?: number | null;
  };
  methodology: string;
  sources?: string[];
}

export interface HuggingFaceStats {
  downloads: number | null;
  likes: number | null;
  safetensorsSizeGB: number | null;
  detectedLicense: string | null;
  syncedAt: string | null;
}

export interface LocalRuntimeInfo {
  recommendedQuant: string;
  ollamaTag: string | null;
  mlxRepo: string | null;
  vllmFlag: string | null;
  ggufNote: string | null;
}

export interface ModelRecord {
  id: string;
  name: string;
  provider: string;
  family: string;
  releaseDate: string;
  openWeight: boolean;
  license: string;
  status: "active" | "preview" | "legacy";
  openRouterId: string | null;
  huggingFaceId: string | null;
  officialUrl: string;
  contextWindow: number;
  maxOutputTokens: number;
  modalities: {
    input: Modality[];
    output: string[];
  };
  architecture: ModelArchitecture;
  pricing: ModelPricing;
  benchmarks: ModelBenchmarks;
  huggingFaceStats: HuggingFaceStats | null;
  localRuntime: LocalRuntimeInfo | null;
  ecosystem: {
    providers: string[];
    harnesses: string[];
  };
  summary: {
    tagline: string;
    bestFor: string[];
    tradeoffs: string[];
  };
}

export interface ProviderRef {
  id: string;
  name: string;
  type: "direct" | "cloud" | "gateway" | "inference" | "local";
  url: string;
}

export interface HarnessRef {
  id: string;
  name: string;
  category: "coding-agent" | "ide" | "local-engine" | "gateway";
  url: string;
}

export interface HardwareProfile {
  id: string;
  name: string;
  shortName: string;
  category: "apple-silicon" | "consumer-gpu" | "workstation-gpu" | "datacenter-gpu";
  memoryGB: number;
  usableMemoryGB: number;
  bandwidthGBs: number;
  supportsFP8: boolean;
  approxPriceUSD: number;
  notes: string;
}

export interface CatalogData {
  generatedAt: string;
  models: ModelRecord[];
  providers: ProviderRef[];
  harnesses: HarnessRef[];
  hardwareProfiles: HardwareProfile[];
}
