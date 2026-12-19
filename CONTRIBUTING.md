# Contributing to LLM Compass

Thank you for helping keep **LLM Compass** accurate and useful for the community!

## Adding or Updating a Model

1. Open the relevant provider file in `data/models/<provider>.json` (or create a new file for a new provider).
2. Add or update the model entry following `data/schema/model.schema.json`.
   - Include `openRouterId` when available so `npm run db:sync` can refresh pricing and context windows automatically.
   - For open-weight models, include `huggingFaceId`, `architecture.totalParamsB`, and `architecture.activeParamsB` so the local hardware sizing engine can calculate VRAM and speed accurately.
   - Ensure every provider ID in `ecosystem.providers` exists in `data/providers.json` and every harness ID in `ecosystem.harnesses` exists in `data/harnesses.json`.
3. Optionally enrich live metadata from official APIs:
   ```bash
   npm run db:sync
   ```
4. Validate your changes:
   ```bash
   npm run db:validate
   npm run build
   ```
5. Open a Pull Request describing the model and benchmark sources.

## Adding a Hardware Profile

Add an entry to `data/hardware/profiles.json` with realistic `memoryGB`, `usableMemoryGB`, and `bandwidthGBs` specifications.

## Adding a UI Language (i18n)

1. Copy `src/i18n/locales/en.json` to `src/i18n/locales/<code>.json` and translate the values.
2. Register the new locale in `src/i18n/index.tsx`.
3. Verify with `npm run build`.
