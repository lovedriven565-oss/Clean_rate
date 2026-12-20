"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SearchX } from "lucide-react";
import { PillTabs } from "@/components/ui/fx";
import { Input } from "@/components/ui/primitives";
import type { Solution, SolutionProblemType, SolutionSurface } from "@/lib/types";
import {
  PROBLEM_TYPES,
  PROBLEM_TYPE_LABELS,
  SURFACES,
  SURFACE_LABELS,
  isProblemType,
  isSurface,
} from "@/lib/solutions/meta";
import { SolutionCard } from "./SolutionCard";

const TABS_CLASS = "no-scrollbar -mx-4 flex-nowrap overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0";

function ExplorerInner({ solutions }: { solutions: Solution[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const typeParam = searchParams.get("type");
  const surfaceParam = searchParams.get("surface");
  const activeType: SolutionProblemType | "all" = isProblemType(typeParam) ? typeParam : "all";
  const activeSurface: SolutionSurface | "all" = isSurface(surfaceParam) ? surfaceParam : "all";
  const [query, setQuery] = useState("");

  const availableTypes = useMemo(() => PROBLEM_TYPES.filter((t) => solutions.some((s) => s.problemType === t)), [solutions]);
  const availableSurfaces = useMemo(() => SURFACES.filter((s) => solutions.some((sol) => sol.surface === s)), [solutions]);

  const filtered = useMemo(
    () => {
      const normalized = query.trim().toLowerCase();
      return solutions.filter((solution) => {
        const matchesFacets = (activeType === "all" || solution.problemType === activeType) && (activeSurface === "all" || solution.surface === activeSurface);
        if (!matchesFacets) return false;
        if (!normalized) return true;
        const haystack = [
          solution.title,
          solution.material ?? "",
          ...solution.searchKeywords,
          ...solution.diySteps.map((step) => step.instruction),
        ].join(" ").toLowerCase();
        return normalized.split(/\s+/).every((token) => haystack.includes(token));
      });
    },
    [solutions, activeType, activeSurface, query]
  );

  function update(key: "type" | "surface", value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div>
      <div className="relative max-w-2xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          type="search"
          aria-label="Найти протокол по задаче"
          placeholder="Найти протокол: соль на обуви, запах, плесень…"
          className="h-12 rounded-full pl-10"
        />
      </div>

      <div className="mt-4 space-y-3">
        <PillTabs
          label="Тип задачи"
          className={TABS_CLASS}
          value={activeType}
          onChange={(id) => update("type", id === "all" ? null : id)}
          options={[
            { id: "all", label: "Все задачи", meta: String(solutions.length) },
            ...availableTypes.map((type) => ({
              id: type,
              label: PROBLEM_TYPE_LABELS[type],
              meta: String(solutions.filter((s) => s.problemType === type).length),
            })),
          ]}
        />
        <PillTabs
          label="Поверхность"
          className={TABS_CLASS}
          value={activeSurface}
          onChange={(id) => update("surface", id === "all" ? null : id)}
          options={[
            { id: "all", label: "Любая поверхность" },
            ...availableSurfaces.map((surface) => ({
              id: surface,
              label: SURFACE_LABELS[surface],
              meta: String(solutions.filter((s) => s.surface === surface).length),
            })),
          ]}
        />
      </div>

      <h2 className="sr-only">Список протоколов</h2>
      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {filtered.length} из {solutions.length} решений
      </p>

      {filtered.length > 0 ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((solution) => (
            <SolutionCard key={solution.id} solution={solution} />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-panel border border-dashed border-border bg-card/50 p-12 text-center">
          <SearchX className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Для этой комбинации решений пока нет.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              router.replace(pathname, { scroll: false });
            }}
            className="text-sm font-semibold text-teal hover:underline"
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </div>
  );
}

function ExplorerFallback({ solutions }: { solutions: Solution[] }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">
        {solutions.length} решений — фильтры по типу задачи и поверхности
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {solutions.map((solution) => (
          <SolutionCard key={solution.id} solution={solution} />
        ))}
      </div>
    </div>
  );
}

export function SolutionsExplorer({ solutions }: { solutions: Solution[] }) {
  return (
    <Suspense fallback={<ExplorerFallback solutions={solutions} />}>
      <ExplorerInner solutions={solutions} />
    </Suspense>
  );
}
