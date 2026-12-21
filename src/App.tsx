import { useEffect, useMemo, useState } from "react";
import catalogRaw from "./generated/catalog.json";
import { I18nProvider, useI18n } from "./i18n";
import { Header } from "./components/Header";
import { QuickPicker } from "./components/QuickPicker";
import { FilterBar, type AccessFilter } from "./components/FilterBar";
import { ModelTable, type SortDir, type SortKey } from "./components/ModelTable";
import { ModelDetailModal } from "./components/ModelDetailModal";
import { CompareModal } from "./components/CompareModal";
import { VersusArenaModal } from "./components/VersusArenaModal";
import { fitsOnHardware, getMinQ4MemoryGB } from "./lib/hardwareEngine";
import { getBlendedCostPer1M, getDomainScore } from "./lib/scoring";
import type { CatalogData, ModelRecord, TaskDomain } from "./types";

const catalog = catalogRaw as unknown as CatalogData;

function CompassApp() {
  const { t } = useI18n();
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("llm-compass-theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [simpleMode, setSimpleMode] = useState(() => {
    const saved = localStorage.getItem("llm-compass-simple");
    return saved === "true";
  });

  const [domain, setDomain] = useState<TaskDomain>("overall");
  const [access, setAccess] = useState<AccessFilter>("all");
  const [search, setSearch] = useState("");
  const [hardwareId, setHardwareId] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedModel, setSelectedModel] = useState<ModelRecord | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [arenaFighters, setArenaFighters] = useState<{
    a?: ModelRecord | null;
    b?: ModelRecord | null;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("llm-compass-theme", dark ? "dark" : "light");
  }, [dark]);

  const handleToggleSimple = (next: boolean) => {
    setSimpleMode(next);
    localStorage.setItem("llm-compass-simple", String(next));
  };

  const selectedHardware = useMemo(
    () => catalog.hardwareProfiles.find((h) => h.id === hardwareId) ?? null,
    [hardwareId]
  );

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = catalog.models.filter((m) => {
      if (access === "open" && !m.openWeight) return false;
      if (access === "closed" && m.openWeight) return false;

      if (selectedHardware && !fitsOnHardware(m, selectedHardware)) {
        return false;
      }

      if (q) {
        const haystack = [
          m.name,
          m.provider,
          m.family,
          m.license,
          m.id,
          m.huggingFaceId ?? "",
          ...m.ecosystem.harnesses,
          ...m.ecosystem.providers,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let diff = 0;
      if (sortKey === "score") {
        diff = getDomainScore(a, domain) - getDomainScore(b, domain);
      } else if (sortKey === "cost") {
        diff = getBlendedCostPer1M(a) - getBlendedCostPer1M(b);
      } else if (sortKey === "context") {
        diff = a.contextWindow - b.contextWindow;
      } else if (sortKey === "vram") {
        const va = getMinQ4MemoryGB(a) ?? 999999;
        const vb = getMinQ4MemoryGB(b) ?? 999999;
        diff = va - vb;
      } else if (sortKey === "release") {
        diff = a.releaseDate.localeCompare(b.releaseDate);
      }
      return sortDir === "desc" ? -diff : diff;
    });

    return list;
  }, [access, domain, search, selectedHardware, sortDir, sortKey]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "cost" || key === "vram" ? "asc" : "desc");
    }
  };

  const handleDomainChange = (next: TaskDomain) => {
    setDomain(next);
    setSortKey("score");
    setSortDir("desc");
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 3
        ? [...prev, id]
        : prev
    );
  };

  const compareModels = useMemo(
    () => catalog.models.filter((m) => compareIds.includes(m.id)),
    [compareIds]
  );

  const handleOpenCompare = () => {
    if (compareModels.length === 2) {
      setArenaFighters({ a: compareModels[0], b: compareModels[1] });
    } else if (compareModels.length >= 3) {
      setShowCompare(true);
    }
  };

  const handleChallengeModel = (model: ModelRecord) => {
    const rival =
      catalog.models.find(
        (m) => m.id !== model.id && m.id === "anthropic/claude-fable-5.2"
      ) ??
      catalog.models.find((m) => m.id !== model.id && m.id === "openai/gpt-6.3-astra") ??
      catalog.models.find((m) => m.id !== model.id);
    setArenaFighters({ a: model, b: rival ?? null });
  };

  const resetFilters = () => {
    setAccess("all");
    setSearch("");
    setHardwareId("");
    setDomain("overall");
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        dark={dark}
        onToggleDark={() => setDark((d) => !d)}
        simpleMode={simpleMode}
        onToggleSimpleMode={handleToggleSimple}
        onOpenArena={() => setArenaFighters({})}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <QuickPicker
          models={catalog.models}
          hardwareProfiles={catalog.hardwareProfiles}
          simpleMode={simpleMode}
          onSelectModel={setSelectedModel}
          onOpenVersus={(a, b) => setArenaFighters({ a, b })}
        />

        <FilterBar
          domain={domain}
          onDomainChange={handleDomainChange}
          access={access}
          onAccessChange={setAccess}
          search={search}
          onSearchChange={setSearch}
          hardwareId={hardwareId}
          onHardwareChange={setHardwareId}
          hardwareProfiles={catalog.hardwareProfiles}
          shownCount={filteredModels.length}
          totalCount={catalog.models.length}
          compareIds={compareIds}
          onOpenCompare={handleOpenCompare}
          onClearCompare={() => setCompareIds([])}
        />

        <ModelTable
          models={filteredModels}
          domain={domain}
          simpleMode={simpleMode}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={handleSort}
          onSelectModel={setSelectedModel}
          onChallengeModel={handleChallengeModel}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
          hardwareProfiles={catalog.hardwareProfiles}
          onResetFilters={resetFilters}
        />
      </main>

      <footer className="mt-10 border-t border-zinc-200/80 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <div className="mx-auto max-w-7xl space-y-1 px-4 sm:px-6">
          <p>{t("footer.openSource")}</p>
          <p className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px]">
            <span>
              {t("footer.lastSynced")}: {catalog.generatedAt.slice(0, 10)}
            </span>
            <span>·</span>
            <a
              href="https://github.com/mesutpiskin/llm-compass/blob/main/CONTRIBUTING.md"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-zinc-900 dark:hover:text-zinc-200"
            >
              {t("footer.addModel")}
            </a>
          </p>
        </div>
      </footer>

      {selectedModel && (
        <ModelDetailModal
          model={selectedModel}
          providers={catalog.providers}
          harnesses={catalog.harnesses}
          hardwareProfiles={catalog.hardwareProfiles}
          onClose={() => setSelectedModel(null)}
        />
      )}

      {arenaFighters && (
        <VersusArenaModal
          models={catalog.models}
          hardwareProfiles={catalog.hardwareProfiles}
          initialA={arenaFighters.a}
          initialB={arenaFighters.b}
          onClose={() => setArenaFighters(null)}
        />
      )}

      {showCompare && compareModels.length >= 2 && (
        <CompareModal
          models={compareModels}
          onRemove={(id) => {
            const next = compareIds.filter((c) => c !== id);
            setCompareIds(next);
            if (next.length < 2) setShowCompare(false);
          }}
          onClose={() => setShowCompare(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <CompassApp />
    </I18nProvider>
  );
}
