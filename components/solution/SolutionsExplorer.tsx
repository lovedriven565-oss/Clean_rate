"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { PillTabs } from "@/components/ui/PillTabs";
import { Input } from "@/components/ui/primitives";
import type { SolutionProblemType, SolutionSurface } from "@/lib/types";
import {
  PROBLEM_TYPES,
  PROBLEM_TYPE_LABELS,
  SURFACES,
  SURFACE_LABELS,
  isProblemType,
  isSurface,
} from "@/lib/solutions/meta";

const TABS_CLASS = "no-scrollbar -mx-4 flex-nowrap overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0";

export type SolutionFilterItem = {
  id: string;
  problemType: SolutionProblemType;
  surface: SolutionSurface;
  searchText: string;
};

type ExplorerProps = {
  solutions: SolutionFilterItem[];
  typeCounts: Partial<Record<SolutionProblemType, number>>;
  surfaceCounts: Partial<Record<SolutionSurface, number>>;
};

export function SolutionsExplorer({ solutions, typeCounts, surfaceCounts }: ExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [activeType, setActiveType] = useState<SolutionProblemType | "all">("all");
  const [activeSurface, setActiveSurface] = useState<SolutionSurface | "all">("all");
  const [query, setQuery] = useState("");

  // URL-фасеты читаем после монтирования, чтобы фильтры не выпадали
  // из SSR в Suspense fallback и не сдвигали каталог при гидратации.
  useEffect(() => {
    const timeout = globalThis.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const typeParam = params.get("type");
      const surfaceParam = params.get("surface");
      if (isProblemType(typeParam)) setActiveType(typeParam);
      if (isSurface(surfaceParam)) setActiveSurface(surfaceParam);
    }, 0);
    return () => globalThis.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const reset = document.querySelector<HTMLElement>("[data-solutions-reset]");
    if (!reset) return;

    const onReset = () => {
      setQuery("");
      setActiveType("all");
      setActiveSurface("all");
      router.replace(pathname, { scroll: false });
    };
    reset.addEventListener("click", onReset);
    return () => reset.removeEventListener("click", onReset);
  }, [pathname, router]);

  const availableTypes = useMemo(() => PROBLEM_TYPES.filter((t) => solutions.some((s) => s.problemType === t)), [solutions]);
  const availableSurfaces = useMemo(() => SURFACES.filter((s) => solutions.some((sol) => sol.surface === s)), [solutions]);

  const filtered = useMemo(
    () => {
      const normalized = query.trim().toLowerCase();
      return solutions.filter((solution) => {
        const matchesFacets = (activeType === "all" || solution.problemType === activeType) && (activeSurface === "all" || solution.surface === activeSurface);
        if (!matchesFacets) return false;
        if (!normalized) return true;
        return normalized.split(/\s+/).every((token) => solution.searchText.includes(token));
      });
    },
    [solutions, activeType, activeSurface, query]
  );
  const filteredIds = useMemo(() => filtered.map((solution) => solution.id), [filtered]);

  // Карточки остаются серверным HTML: фильтр только скрывает/показывает готовые
  // элементы и не заставляет React заново монтировать десятки карточек на mobile.
  useEffect(() => {
    const visible = new Set(filteredIds);
    document.querySelectorAll<HTMLElement>("[data-solution-item]").forEach((element) => {
      element.hidden = !visible.has(element.dataset.solutionId ?? "");
    });
    const empty = document.querySelector<HTMLElement>("[data-solutions-empty]");
    if (empty) empty.hidden = filteredIds.length > 0;
  }, [filteredIds]);

  function update(key: "type" | "surface", value: string | null) {
    if (key === "type") setActiveType(isProblemType(value) ? value : "all");
    else setActiveSurface(isSurface(value) ? value : "all");

    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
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
              meta: String(typeCounts[type] ?? 0),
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
              meta: String(surfaceCounts[surface] ?? 0),
            })),
          ]}
        />
      </div>

      <h2 className="sr-only">Список протоколов</h2>
      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {filtered.length} из {solutions.length} решений
      </p>
    </div>
  );
}
