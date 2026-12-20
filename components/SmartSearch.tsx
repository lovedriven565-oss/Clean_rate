"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Home, Loader2, Search, Sparkles, Wrench } from "lucide-react";
import { Input } from "@/components/ui/primitives";
import { useRegion } from "@/components/providers/RegionProvider";
import { cn } from "@/lib/utils";
import { isEditableTarget, isSearchHotkey } from "@/lib/search/hotkey";
import { buildAssistantHref, type AssistantTiming } from "@/lib/assistant/engine";
import type { SearchIntent } from "@/lib/types";
import type { SearchResponse } from "@/app/api/search/route";

export const SEARCH_KEYSHORTCUTS = "/ Control+K Meta+K";

/**
 * Глобальный хоткей поиска (`/`, `⌘K`, `Ctrl+K`). Поиск на hero (`primary`) слушает в capture-фазе
 * и забирает событие, только пока он в кадре (onTrigger → true); иначе событие доходит до NavSearch.
 */
export function useSearchHotkey(onTrigger: () => boolean, primary = false) {
  const triggerRef = useRef(onTrigger);
  useEffect(() => {
    triggerRef.current = onTrigger;
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return;
      if (!isSearchHotkey(event, isEditableTarget(event.target))) return;
      if (triggerRef.current()) event.preventDefault();
    }
    const target: Window | Document = primary ? window : document;
    target.addEventListener("keydown", onKeyDown as EventListener, primary);
    return () => target.removeEventListener("keydown", onKeyDown as EventListener, primary);
  }, [primary]);
}

/** Клавиша-подсказка в стиле Linear. */
export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      aria-hidden
      className={cn(
        "inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[6px] border border-border bg-muted/70 px-1.5 font-data text-[11px] font-medium text-muted-foreground shadow-[inset_0_-1px_0_hsl(var(--border))]",
        className
      )}
    >
      {children}
    </kbd>
  );
}

export type Segment = "auto" | SearchIntent;

export const SEGMENTS: { value: Segment; label: string; icon: typeof Home }[] = [
  { value: "b2c", label: "Для дома", icon: Home },
  { value: "b2b", label: "Для бизнеса", icon: Briefcase },
  { value: "pro", label: "Для профи", icon: Wrench },
];

export const QUICK_CHIPS = ["Диван", "Матрас", "После ремонта", "Окна", "Химия"];

/** Примеры для чипов «Спросить ИИ» в hero (режим `bare` + `ask`). */
export const ASSISTANT_EXAMPLE_CHIPS = [
  "Вино на диване",
  "Запах в холодильнике",
  "Окна без разводов",
  "Духовка от жира",
];

/** Режим hero: вместо перехода на /rating запрос уходит ИИ-технологу, ответ показывается на месте. */
export type AskAssistant = (query: string) => void;

export const TRIAGE_CHIPS: { value: AssistantTiming; label: string; defaultQuery: string }[] = [
  { value: "fresh", label: "Свежее пятно", defaultQuery: "Свежее пятно на диване" },
  { value: "dried", label: "Уже высохло", defaultQuery: "Засохшее пятно на обивке" },
  { value: "washed", label: "Замывали мылом/Ванишем", defaultQuery: "Пятно замывали мылом, остался развод" },
];

const DEBOUNCE_MS = 200;

// Рекламный креатив нужен только после ответа поискового API; не входит в первоначальный бандл поиска.
const LazyAdCreative = dynamic(() => import("@/components/ads/AdCreative").then((module) => module.AdCreative), { ssr: false });

export function routeForIntent(intent: SearchIntent, query: string): string {
  if (intent === "b2b") return `/rating?q=${encodeURIComponent(query)}&intent=b2b`;
  if (intent === "pro") return `/brands?q=${encodeURIComponent(query)}`;
  return `/rating?q=${encodeURIComponent(query)}`;
}

export function routeForTarget(target: SearchResponse["target"], intent: SearchIntent, query: string): string {
  if (!target) return routeForIntent(intent, query);
  if (target.kind === "solution") return `/solutions/${target.slug}`;
  if (target.kind === "brand") return `/brands/${target.slug}`;
  if (target.kind === "category") {
    return intent === "b2b" ? `/rating?category=${target.slug}&intent=b2b` : `/rating?category=${target.slug}`;
  }
  return routeForIntent(intent, query);
}

export function assistantHrefFor(query: string, timing?: AssistantTiming): string {
  return buildAssistantHref(query, timing);
}

/** Общая логика умного поиска — используется полноразмерным SmartSearch и компактным NavSearch */
export function useSmartSearch({ ask, setQuery: setQueryExternal }: { ask?: AskAssistant; setQuery?: (value: string) => void } = {}) {
  const router = useRouter();
  const { countryCode } = useRegion();
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment>("auto");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const suppressSuggestionsRef = useRef(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    // Устаревшие запросы отменяем: запоздавший ответ не перезапишет актуальную выдачу.
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(false);
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&country=${encodeURIComponent(countryCode)}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("search failed");
        const data: SearchResponse = await response.json();
        setResult(data);
        if (!suppressSuggestionsRef.current) setOpen(true);
        setHighlightedIndex(-1);
      } catch {
        if (!controller.signal.aborted) {
          setResult(null);
          setError(true);
          if (!suppressSuggestionsRef.current) setOpen(true); // иначе сообщение об ошибке недостижимо — панель не откроется
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, countryCode]);

  const effectiveIntent: SearchIntent = segment === "auto" ? result?.intent ?? "b2c" : segment;

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      setHighlightedIndex(-1);
      router.push(href);
    },
    [router]
  );

  const showCompanies = effectiveIntent !== "pro" && (result?.companies.length ?? 0) > 0;
  const showBrands = (result?.brands.length ?? 0) > 0;
  const showSolutions = (result?.solutions.length ?? 0) > 0;
  const hasResults = showCompanies || showBrands || showSolutions;

  const assistantHref = assistantHrefFor(query);
  const flatItems = [
    ...(showSolutions ? result!.solutions.map((s) => ({ href: `/solutions/${s.slug}` })) : []),
    ...(showCompanies ? result!.companies.map((c) => ({ href: `/companies/${c.slug}` })) : []),
    ...(showBrands ? result!.brands.map((b) => ({ href: `/brands/${b.slug}` })) : []),
    // Консультант — всегда последний пункт подсказок: доступен с клавиатуры и без выдачи
    ...(query.trim() ? [{ href: assistantHref }] : []),
  ];

  function handleQueryChange(value: string) {
    suppressSuggestionsRef.current = false;
    setQueryExternal?.(value);
    setQuery(value);
    if (!value.trim()) {
      setResult(null);
      setLoading(false);
      setError(false);
      setOpen(false);
      setHighlightedIndex(-1);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (highlightedIndex >= 0 && flatItems[highlightedIndex]) {
      const href = flatItems[highlightedIndex].href;
      if (ask && href === assistantHref) {
        suppressSuggestionsRef.current = true;
        setOpen(false);
        setHighlightedIndex(-1);
        ask(trimmed);
      } else navigate(href);
      return;
    }
    if (ask) {
      suppressSuggestionsRef.current = true;
      setOpen(false);
      setHighlightedIndex(-1);
      ask(trimmed);
      return;
    }
    navigate(routeForTarget(result?.target ?? null, effectiveIntent, trimmed));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || flatItems.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((i) => (i + 1) % flatItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((i) => (i <= 0 ? flatItems.length - 1 : i - 1));
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return {
    query,
    setQuery,
    segment,
    setSegment,
    result,
    loading,
    error,
    open,
    setOpen,
    effectiveIntent,
    navigate,
    showCompanies,
    showBrands,
    showSolutions,
    hasResults,
    highlightedIndex,
    assistantIndex: flatItems.length - 1,
    assistantHref,
    handleQueryChange,
    handleSubmit,
    handleKeyDown,
  };
}

export function SmartSearch({ bare = false, ask, setQuery: setQueryExternal }: { bare?: boolean; ask?: AskAssistant; setQuery?: (value: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [flash, setFlash] = useState(false);
  const search = useSmartSearch({ ask, setQuery: setQueryExternal });
  const { query, segment, setSegment, loading, open, setOpen, handleQueryChange, handleSubmit, handleKeyDown } = search;

  useSearchHotkey(() => {
    const input = inputRef.current;
    const rect = input?.getBoundingClientRect();
    if (!input || !rect || rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) return false;
    input.focus();
    input.select();
    setFlash(true);
    return true;
  }, true);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(false), 700);
    return () => clearTimeout(id);
  }, [flash]);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [setOpen]);

  function handleChip(chip: string) {
    handleQueryChange(chip);
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        className={cn(
          "glass flex w-full items-center gap-2 rounded-full p-1.5 pl-5 transition-shadow duration-300 focus-within:border-brand focus-within:shadow-[0_0_0_4px_hsl(var(--brand)/0.18)]",
          flash && "focus-within:shadow-[0_0_0_6px_hsl(var(--brand)/0.32)]"
        )}
      >
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Input
          ref={inputRef}
          aria-keyshortcuts={SEARCH_KEYSHORTCUTS}
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onFocus={() => query.trim() && setOpen(true)}
          onKeyDown={handleKeyDown}
          type="search"
          aria-label="Умный поиск и ИИ-технолог по платформе"
          placeholder="Вино на диване"
          className="h-11 min-w-0 flex-1 border-transparent bg-transparent px-0 text-[15px] shadow-none focus:border-transparent"
        />
        {loading && <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />}
        {!query && <Kbd className="hidden md:inline-flex">/</Kbd>}
        <button
          type="submit"
          aria-label={ask ? "Спросить ИИ-технолога" : "Найти"}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand px-3.5 text-sm font-semibold text-brand-foreground transition-transform active:scale-[0.98] sm:px-5"
        >
          <span className="sm:hidden">{ask ? "Спросить" : "Найти"}</span>
          <span className="hidden sm:inline">{ask ? "Спросить ИИ" : "Найти"}</span>
          <ArrowRight className="hidden size-4 sm:block" aria-hidden />
        </button>
      </form>

      {!bare && (
      <div className="mt-3 flex flex-wrap items-center gap-1.5 px-1">
        {SEGMENTS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setSegment((current) => (current === value ? "auto" : value))}
            className={cn(
              "inline-flex min-h-11 items-center sm:min-h-9 gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors",
              segment === value
                ? "border-transparent bg-primary text-primary-foreground"
                : "border-border/70 bg-card/70 text-muted-foreground hover:border-primary/30 hover:text-foreground"
            )}
            aria-pressed={segment === value}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {label}
          </button>
        ))}
        <span aria-hidden className="mx-1 hidden h-5 w-px bg-border sm:block" />
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => handleChip(chip)}
            className="min-h-11 rounded-full sm:min-h-9 border border-border/70 bg-card/60 px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
          >
            {chip}
          </button>
        ))}
      </div>
      )}

      {!bare && ask && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 px-1">
          <span className="mr-0.5 inline-flex items-center gap-1 font-data text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3 w-3" aria-hidden />
            Примеры:
          </span>
          {ASSISTANT_EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQueryExternal?.(chip);
                ask(chip);
              }}
              className="min-h-11 rounded-full sm:min-h-9 border border-primary/25 bg-primary/[0.06] px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Экспресс-триаж состояния пятна для ИИ-технолога в 1 клик */}
      {!bare && (
      <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
        <span className="mr-0.5 font-data text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Триаж пятна:
        </span>
        {TRIAGE_CHIPS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() =>
              search.navigate(assistantHrefFor(query.trim() || item.defaultQuery, item.value))
            }
            className="inline-flex min-h-11 items-center sm:min-h-8 gap-1 rounded-full border border-border/80 bg-card/75 px-3 text-xs font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => search.navigate(search.assistantHref)}
          className="inline-flex min-h-11 items-center sm:min-h-8 gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          ИИ-технолог
        </button>
      </div>
      )}

      {open && query.trim() && <SearchSuggestions search={search} ask={ask} />}
    </div>
  );
}

/** Общая выпадающая панель подсказок — переиспользуется полноразмерным и компактным поиском */
export function SearchSuggestions({ search, ask, className }: { search: ReturnType<typeof useSmartSearch>; ask?: AskAssistant; className?: string }) {
  const {
    result,
    loading,
    error,
    hasResults,
    showSolutions,
    showCompanies,
    showBrands,
    navigate,
    highlightedIndex,
    assistantIndex,
    assistantHref,
    query,
  } = search;

  let cursor = 0;
  return (
    <div
      className={cn(
        "glass absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 max-h-[70vh] overflow-y-auto rounded-panel p-2 shadow-lg",
        className
      )}
    >
      {!hasResults && !loading && error && (
        <p className="px-4 pb-2 pt-4 text-center text-sm text-muted-foreground">
          Подсказки не загрузились — проверьте соединение. «Enter» всё равно откроет результаты поиска.
        </p>
      )}
      {!hasResults && !loading && !error && (
        <p className="px-4 pb-2 pt-4 text-center text-sm text-muted-foreground">
          Готового протокола не нашли. Нажмите «Enter», чтобы посмотреть все результаты, или спросите консультанта.
        </p>
      )}

      {showSolutions && (
        <SuggestionGroup title="Решения">
          {result!.solutions.map((s) => {
            const index = cursor++;
            return (
              <SuggestionItem
                key={s.slug}
                label={s.title}
                meta={s.audience === "b2b" ? "Для бизнеса" : s.audience === "b2c" ? "Сделай сам / мастер" : "Универсально"}
                icon={Sparkles}
                highlighted={index === highlightedIndex}
                onClick={() => navigate(`/solutions/${s.slug}`)}
              />
            );
          })}
        </SuggestionGroup>
      )}

      {showCompanies && (
        <SuggestionGroup title="Компании">
          {result!.companies.map((c) => {
            const index = cursor++;
            return (
              <SuggestionItem
                key={c.slug}
                label={c.name}
                meta={c.city}
                icon={Home}
                highlighted={index === highlightedIndex}
                onClick={() => navigate(`/companies/${c.slug}`)}
              />
            );
          })}
        </SuggestionGroup>
      )}

      {showBrands && (
        <SuggestionGroup title="Бренды">
          {result!.brands.map((b) => {
            const index = cursor++;
            return (
              <SuggestionItem
                key={b.slug}
                label={b.name}
                meta={b.tagline}
                icon={Wrench}
                highlighted={index === highlightedIndex}
                onClick={() => navigate(`/brands/${b.slug}`)}
              />
            );
          })}
        </SuggestionGroup>
      )}

      {result?.sponsoredAd && (
        <div className="mt-1 px-1 pb-1">
          <LazyAdCreative ad={result.sponsoredAd} />
        </div>
      )}

      <button
        type="button"
        onClick={() => (ask ? ask(query.trim()) : navigate(assistantHref))}
        className={cn(
          "group mt-1 flex w-full items-center gap-3 rounded-control border border-primary/20 bg-primary/[0.05] px-3 py-2.5 text-left text-sm transition-colors hover:border-primary/35 hover:bg-primary/10",
          highlightedIndex === assistantIndex && "border-primary/35 bg-primary/10"
        )}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand text-brand-foreground">
          <Sparkles className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-foreground">Спросить ИИ-консультанта</span>
          <span className="block truncate text-xs text-muted-foreground">
            «{query.trim()}»: ответ строго по проверенным протоколам
          </span>
        </span>
        {highlightedIndex === assistantIndex ? (
          <Kbd>↵</Kbd>
        ) : (
          <ArrowRight
            className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        )}
      </button>
      <p aria-hidden className="hidden items-center justify-end gap-1.5 px-2 pb-0.5 pt-2 text-[11px] text-muted-foreground md:flex">
        <Kbd className="h-5 min-w-5">↑</Kbd>
        <Kbd className="h-5 min-w-5">↓</Kbd>
        навигация
        <Kbd className="ml-2 h-5 min-w-5">↵</Kbd>
        открыть
      </p>
    </div>
  );
}

function SuggestionGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1 last:mb-0">
      <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/80">
        {title}
      </p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

function SuggestionItem({
  label,
  meta,
  icon: Icon,
  onClick,
  highlighted,
}: {
  label: string;
  meta?: string;
  icon: typeof Home;
  onClick: () => void;
  highlighted?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/70",
        highlighted && "bg-muted/70"
      )}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">{label}</span>
        {meta && <span className="block truncate text-xs text-muted-foreground">{meta}</span>}
      </span>
      {highlighted && <Kbd>↵</Kbd>}
    </button>
  );
}
