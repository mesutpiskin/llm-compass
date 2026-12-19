import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = process.cwd();
const checkOnly = process.argv.includes("--check");

const readJson = (relPath) =>
  JSON.parse(fs.readFileSync(path.join(root, relPath), "utf8"));

const schema = readJson("data/schema/model.schema.json");
const providers = readJson("data/providers.json");
const harnesses = readJson("data/harnesses.json");
const hardwareProfiles = readJson("data/hardware/profiles.json");

const providerIds = new Set(providers.map((p) => p.id));
const harnessIds = new Set(harnesses.map((h) => h.id));

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

const modelsDir = path.join(root, "data/models");
const files = fs
  .readdirSync(modelsDir)
  .filter((f) => f.endsWith(".json"))
  .sort();

const allModels = [];
const seenIds = new Set();
let errors = 0;

for (const file of files) {
  const rel = `data/models/${file}`;
  const records = readJson(rel);
  if (!Array.isArray(records)) {
    console.error(`[ERROR] ${rel}: root must be an array`);
    errors++;
    continue;
  }

  for (const [idx, model] of records.entries()) {
    const label = `${rel}[${idx}] (${model?.id ?? "unknown"})`;
    if (!validate(model)) {
      console.error(`[SCHEMA ERROR] ${label}:`);
      for (const err of validate.errors ?? []) {
        console.error(`  - ${err.instancePath || "/"} ${err.message}`);
      }
      errors++;
    }

    if (seenIds.has(model.id)) {
      console.error(`[DUPLICATE ID] ${label}`);
      errors++;
    }
    seenIds.add(model.id);

    for (const pid of model.ecosystem?.providers ?? []) {
      if (!providerIds.has(pid)) {
        console.error(`[REF ERROR] ${label}: unknown provider "${pid}"`);
        errors++;
      }
    }

    for (const hid of model.ecosystem?.harnesses ?? []) {
      if (!harnessIds.has(hid)) {
        console.error(`[REF ERROR] ${label}: unknown harness "${hid}"`);
        errors++;
      }
    }

    if (model.openWeight && (!model.architecture?.totalParamsB || !model.architecture?.activeParamsB)) {
      console.error(`[OPEN-WEIGHT ERROR] ${label}: open-weight models must specify totalParamsB & activeParamsB`);
      errors++;
    }

    allModels.push(model);
  }
}

if (errors > 0) {
  console.error(`\nDatabase validation failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `Validated ${allModels.length} models across ${files.length} provider files (${providers.length} providers, ${harnesses.length} harnesses, ${hardwareProfiles.length} hardware profiles).`
);

if (!checkOnly) {
  const outDir = path.join(root, "src/generated");
  fs.mkdirSync(outDir, { recursive: true });
  const catalog = {
    generatedAt: new Date().toISOString(),
    models: allModels,
    providers,
    harnesses,
    hardwareProfiles,
  };
  fs.writeFileSync(
    path.join(outDir, "catalog.json"),
    JSON.stringify(catalog, null, 2) + "\n"
  );
  console.log("Wrote compiled catalog to src/generated/catalog.json");
}
