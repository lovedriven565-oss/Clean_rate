"use client";

import type { LucideIcon } from "lucide-react";
import {
  AppWindow,
  Building2,
  Check,
  ChevronDown,
  HardHat,
  Home,
  Sofa,
  Sparkles,
  ListFilter,
  MapPin,
  Search,
  SlidersHorizontal,
  Wallet,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/primitives";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import type { Category, CategoryId } from "@/lib/types";

export type SortKey = "relevance" | "rating" | "reviews" | "price" | "experience";

const sortOptions: { key: SortKey; label: string }[] = [
  { key: "relevance", label: "По релевантности" },
  { key: "rating", label: "По рейтингу" },
  { key: "reviews", label: "По отзывам" },
  { key: "price", label: "По цене" },
  { key: "experience", label: "По опыту" },
];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Home,
  Building2,
  Sofa,
  AppWindow,
  HardHat,
  Sparkles,
};

function categoryIcon(name: string): LucideIcon {
  return CATEGORY_ICONS[name] ?? Sparkles;
}

interface RatingToolbarProps {
  categories: Category[];
  query: string;
  onQueryChange: (value: string) => void;
  activeCategory: CategoryId | "all";
  onCategoryChange: (value: CategoryId | "all") => void;
  activeCity: string;
  onCityChange: (value: string) => void;
  cities: string[];
  sortKey: SortKey;
  onSortChange: (value: SortKey) => void;
  verifiedOnly: boolean;
  onVerifiedChange: (value: boolean) => void;
  priceMax: number | "all";
  onPriceMaxChange: (value: number | "all") => void;
  priceOptions: { value: number; label: string }[];
  hasActiveFilters: boolean;
  onReset: () => void;
  count: number;
}

export function RatingToolbar({
  categories,
  query,
  onQueryChange,
  activeCategory,
  onCategoryChange,
  activeCity,
  onCityChange,
  cities,
  sortKey,
  onSortChange,
  verifiedOnly,
  onVerifiedChange,
  priceMax,
  onPriceMaxChange,
  priceOptions,
  hasActiveFilters,
  onReset,
  count,
}: RatingToolbarProps) {
  const searchControl = (
    <div className="relative flex-1">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Найти компанию по названию..."
        aria-label="Найти компанию по названию"
        className="h-11 pl-10"
      />
    </div>
  );

  const cityControl = (
    <Select
      value={activeCity}
      onChange={onCityChange}
      label="Город"
      icon={<MapPin className="h-4 w-4" />}
      options={[
        { value: "all", label: "Все города" },
        ...cities.map((city) => ({ value: city, label: city })),
      ]}
      className="max-sm:col-span-2 sm:w-52"
    />
  );

  const sortControl = (
    <Select
      value={sortKey}
      onChange={(v) => onSortChange(v as SortKey)}
      label="Сортировка"
      icon={<SlidersHorizontal className="h-4 w-4" />}
      options={sortOptions.map((opt) => ({
        value: opt.key,
        label: opt.label,
      }))}
      className="max-sm:col-span-2 sm:w-48"
    />
  );

  const priceControl = priceOptions.length > 0 && (
    <Select
      value={priceMax === "all" ? "all" : String(priceMax)}
      onChange={(v) => onPriceMaxChange(v === "all" ? "all" : Number(v))}
      label="Цена"
      icon={<Wallet className="h-4 w-4" />}
      options={[
        { value: "all", label: "Любая цена" },
        ...priceOptions.map((opt) => ({ value: String(opt.value), label: opt.label })),
      ]}
      className="max-sm:col-span-2 sm:w-44"
    />
  );

  const verifiedControl = (
    <button
      onClick={() => onVerifiedChange(!verifiedOnly)}
      className={cn(
        "inline-flex min-h-11 sm:min-h-9 items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
        verifiedOnly
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card text-muted-foreground hover:text-foreground"
      )}
    >
      <Check className={cn("h-3.5 w-3.5", !verifiedOnly && "opacity-0")} />
      Только проверенные
    </button>
  );

  const resetControl = hasActiveFilters && (
    <button
      onClick={onReset}
      className="inline-flex min-h-11 sm:min-h-9 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <X className="h-3.5 w-3.5" />
      Сбросить
    </button>
  );

  return (
    <div className="flex flex-col gap-4 border-b border-border bg-card/50 py-4 backdrop-blur-sm sm:py-5">
      <div className="container">
        {/* Top: count */}
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <ListFilter className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">{count}</span>
            <span>
              {" "}
              компан
              {count % 10 === 1 && count % 100 !== 11
                ? "ия"
                : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 > 20)
                ? "ии"
                : "ий"}
            </span>
          </span>
        </div>

        {/* Mobile: поиск виден сразу, вторичные фильтры собраны в одну шторку,
            чтобы первые компании не уходили на второй экран. */}
        <div className="sm:hidden">
          {searchControl}
          <details className="group mt-3 overflow-hidden rounded-control border border-border bg-card/90">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden />
                Фильтры и сортировка
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                {hasActiveFilters ? "есть активные" : "по умолчанию"}
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
              </span>
            </summary>
            <div className="grid grid-cols-2 gap-2 border-t border-border/70 px-3 py-3">
              {cityControl}
              {sortControl}
              {priceControl}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-3 py-3">
              {verifiedControl}
              {resetControl}
            </div>
          </details>
        </div>

        {/* Desktop: фильтры остаются в одной приборной строке. */}
        <div className="hidden gap-3 sm:flex sm:flex-row">
          {searchControl}
          {cityControl}
          {sortControl}
          {priceControl}
        </div>

        {/* Row 2: category pills */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => onCategoryChange("all")}
            className={cn(
              "min-h-11 sm:min-h-9 shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              activeCategory === "all"
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            Все
          </button>
          {categories.map((category) => {
            const Icon = categoryIcon(category.icon);
            return (
              <button
                key={category.id}
                onClick={() => onCategoryChange(category.id)}
                className={cn(
                  "inline-flex min-h-11 sm:min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  activeCategory === category.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {category.name}
              </button>
            );
          })}
        </div>

        {/* Desktop secondary row */}
        <div className="mt-3 hidden flex-wrap items-center gap-3 sm:flex">
          {verifiedControl}
          {resetControl}
        </div>
      </div>
    </div>
  );
}
