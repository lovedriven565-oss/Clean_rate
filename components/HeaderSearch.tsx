"use client";

import { useEffect, useRef } from "react";
import { Loader2, Search } from "lucide-react";
import { SearchSuggestions, useSmartSearch } from "@/components/SmartSearch";
import { useSearchHotkey } from "@/lib/search/useSearchHotkey";
import { Input } from "@/components/ui/primitives";

export function HeaderSearch() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const search = useSmartSearch();
  const { query, loading, open, setOpen, handleQueryChange, handleSubmit, handleKeyDown } = search;

  useSearchHotkey(() => {
    const input = inputRef.current;
    if (!input) return false;
    input.focus();
    input.select();
    return true;
  });

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [setOpen]);

  return (
    <div ref={containerRef} className="relative mx-4 hidden min-w-0 max-w-xl flex-1 lg:block">
      <form onSubmit={handleSubmit} role="search" className="flex w-full items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            onFocus={() => query.trim() && setOpen(true)}
            onKeyDown={handleKeyDown}
            type="search"
            aria-label="Поиск по платформе"
            placeholder="Вино на диване, обезжириватель, клинер…"
            className="h-11 rounded-control pl-10 pr-4"
          />
          {loading && (
            <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />
          )}
        </div>
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-control bg-ink px-5 text-sm font-semibold text-ink-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          Найти
        </button>
      </form>

      {open && query.trim() && <SearchSuggestions search={search} className="shadow-xl" />}
    </div>
  );
}
