import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const modelsDir = path.join(root, "data/models");
const today = new Date().toISOString().slice(0, 10);

console.log("Fetching official model catalog from OpenRouter API...");
let openRouterMap = new Map();
try {
  const res = await fetch("https://openrouter.ai/api/v1/models");
  if (res.ok) {
    const json = await res.json();
    for (const item of json.data ?? []) {
      openRouterMap.set(item.id, item);
    }
    console.log(`Loaded ${openRouterMap.size} OpenRouter model records.`);
  }
} catch (err) {
  console.warn("OpenRouter sync skipped:", err.message);
}

async function fetchHuggingFace(repoId) {
  try {
    const res = await fetch(`https://huggingface.co/api/models/${repoId}`);
    if (!res.ok) return null;
    const d = await res.json();
    const sizeBytes = d.safetensors?.totalFileSize ?? null;
    return {
      downloads: typeof d.downloads === "number" ? d.downloads : null,
      likes: typeof d.likes === "number" ? d.likes : null,
      safetensorsSizeGB: sizeBytes ? Number((sizeBytes / 1e9).toFixed(1)) : null,
      detectedLicense: d.cardData?.license ?? null,
      syncedAt: today,
    };
  } catch {
    return null;
  }
}

const files = fs
  .readdirSync(modelsDir)
  .filter((f) => f.endsWith(".json"))
  .sort();

let updatedOR = 0;
let updatedHF = 0;

for (const file of files) {
  const fullPath = path.join(modelsDir, file);
  const models = JSON.parse(fs.readFileSync(fullPath, "utf8"));

  for (const model of models) {
    if (model.openRouterId && openRouterMap.has(model.openRouterId)) {
      const or = openRouterMap.get(model.openRouterId);
      const inp = Number(or.pricing?.prompt ?? 0) * 1e6;
      const out = Number(or.pricing?.completion ?? 0) * 1e6;
      if (inp >= 0 && out >= 0) {
        model.pricing.inputPer1M = Number(inp.toFixed(4));
        model.pricing.outputPer1M = Number(out.toFixed(4));
        model.pricing.updatedAt = today;
      }
      if (or.context_length && or.context_length >= 1024) {
        model.contextWindow = or.context_length;
      }
      if (or.hugging_face_id && !model.huggingFaceId) {
        model.huggingFaceId = or.hugging_face_id;
      }
      updatedOR++;
    }

    if (model.openWeight && model.huggingFaceId) {
      const hfStats = await fetchHuggingFace(model.huggingFaceId);
      if (hfStats) {
        model.huggingFaceStats = hfStats;
        updatedHF++;
      }
    }
  }

  fs.writeFileSync(fullPath, JSON.stringify(models, null, 2) + "\n");
}

console.log(`Sync complete: ${updatedOR} models enriched from OpenRouter, ${updatedHF} open-weight models enriched from Hugging Face.`);
