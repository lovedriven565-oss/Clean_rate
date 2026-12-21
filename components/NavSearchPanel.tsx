"use client";

import { useEffect, useRef } from "react";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/primitives";
import { SearchSuggestions, useSmartSearch } from "@/components/SmartSearch";
import { useViewportContainedPanel } from "@/lib/search/useViewportContainedPanel";

/** Полноценная панель умного поиска. Загружается только после открытия NavSearch. */
export function NavSearchPanel({ onClose }: { onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useViewportContainedPanel<HTMLDivElement>();
  const search = useSmartSearch({ onNavigate: onClose });
  const { query, loading, open, setOpen, handleQueryChange, handleSubmit, handleKeyDown } = search;

  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  return (
    <div ref={panelRef} className="glass absolute left-0 top-[calc(100%+0.75rem)] z-40 w-[min(92vw,26rem)] rounded-panel p-3 shadow-xl">
      <form
        onSubmit={(event) => {
          handleSubmit(event);
          onClose();
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onFocus={() => query.trim() && setOpen(true)}
          onKeyDown={handleKeyDown}
          type="search"
          aria-label="Умный поиск по платформе"
          placeholder="Диван, офис 500 м², Kiehl..."
          className="h-11 pl-10 pr-4"
        />
        {loading && (
          <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </form>

      {open && query.trim() && (
        <SearchSuggestions search={search} className="static mt-2 shadow-none" />
      )}
    </div>
  );
}
