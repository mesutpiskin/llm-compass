# LLM Compass

An open-source, schema-validated guide to **open-weight and proprietary language models** — helping engineers compare models by task capability and API cost, and helping local-AI builders size quantization, VRAM/RAM requirements, and estimated tokens/sec on real hardware.

**Live Demo:** [https://mesutpiskin.github.io/llm-compass/](https://mesutpiskin.github.io/llm-compass/)

## Features

- **Task-Oriented Ranking**: Rank open-weight and closed models across **All-Round**, **Coding & Dev**, **Reasoning**, **Finance**, **Video & Multimodal**, **Agentic & Tools**, and **Best Value** (capability-per-dollar).
- **Local Hardware & Quantization Sizing Engine**: Click any open-weight model to inspect its Hugging Face stats, Dense vs. MoE architecture, quantization memory matrix (`BF16`, `FP8`, `Q8_0`, `Q6_K`, `Q4_K_M`, `IQ4_XS`, `Q3_K_M`, `IQ2_XXS`), target context length, and estimated single-stream `tok/s` across Apple Silicon, consumer GPUs, workstations, and H100/H200 nodes.
- **"Runs on My Hardware" Filter**: Filter the main table to models that actually fit on your GPU or Mac unified memory.
- **How to Use & Ecosystem**: See supported API providers (`OpenRouter`, `Bedrock`, `Vertex`, `Together`, `Fireworks`, `Groq`, etc.), coding/local harnesses (`Claude Code`, `Codex CLI`, `OpenCode`, `Cursor`, `Cline`, `Aider`, `Ollama`, `vLLM`, `llama.cpp`, `MLX`, `LM Studio`), and copy-ready quickstart commands.
- **Side-by-Side Comparison & Cost Calculator**: Compare up to 3 models side-by-side and estimate monthly API spend (with prompt caching).
- **Multi-Language UI (i18n)**: English default with Turkish (`TR`) included; adding new locales requires only a JSON file in `src/i18n/locales/`.

## Extensible Database Architecture

Instead of fragile web scraping or a hardcoded monolith, models live in structured, human-editable JSON files validated against a formal JSON Schema:

```
data/
├── schema/model.schema.json   # Draft 2020-12 JSON Schema
├── models/<provider>.json     # Per-provider model records
├── providers.json             # Normalized API provider registry
├── harnesses.json             # Normalized agent/IDE/runtime registry
└── hardware/profiles.json     # Consumer & datacenter hardware specs
```

### Live Metadata Sync (No Scraping)

Run `npm run db:sync` to enrich pricing, context windows, and Hugging Face statistics (`downloads`, `likes`, `safetensors` size, license) directly from the official public **OpenRouter** and **Hugging Face** APIs.

## Local Development

```bash
npm install
npm run dev
```

### Useful Scripts

- `npm run db:validate` — Validate every model against `data/schema/model.schema.json` and check referential integrity.
- `npm run db:sync` — Refresh live API pricing, context lengths, and Hugging Face stats.
- `npm run db:build` — Validate and compile `src/generated/catalog.json`.
- `npm run build` — Build the static production bundle into `dist/`.

## Contributing

Contributions are very welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for instructions on adding models, hardware profiles, harnesses, or UI translations.

## License

MIT — see [LICENSE](LICENSE).
