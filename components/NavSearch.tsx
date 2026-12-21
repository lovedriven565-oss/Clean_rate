"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { SEARCH_KEYSHORTCUTS, useSearchHotkey } from "@/lib/search/useSearchHotkey";
import { useViewportContainedPanel } from "@/lib/search/useViewportContainedPanel";
import { cn } from "@/lib/utils";

function NavSearchLoadingPanel() {
  const panelRef = useViewportContainedPanel<HTMLDivElement>();
  return (
    <div ref={panelRef} className="glass absolute left-0 top-[calc(100%+0.75rem)] z-40 flex h-16 w-[min(92vw,26rem)] items-center justify-center rounded-panel p-3 shadow-xl">
      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Загрузка поиска" />
    </div>
  );
}

const LazyNavSearchPanel = dynamic(
  () => import("@/components/NavSearchPanel").then((module) => module.NavSearchPanel),
  {
    ssr: false,
    loading: () => <NavSearchLoadingPanel />,
  }
);

/**
 * Компактная кнопка поиска в Navbar. Тяжёлая логика подсказок, рекламных карточек
 * и assistant-маршрутов подгружается только после реального открытия панели.
 */
export function NavSearch({ className, yieldToInlineSearch = false }: { className?: string; yieldToInlineSearch?: boolean }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useSearchHotkey(() => {
    if (yieldToInlineSearch && window.matchMedia("(min-width: 1024px)").matches) return false;
    setPanelOpen(true);
    return true;
  });

  useEffect(() => {
    if (!panelOpen) return;
    function onClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPanelOpen(false);
      }
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setPanelOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [panelOpen]);

  function closePanel() {
    setPanelOpen(false);
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setPanelOpen((value) => !value)}
        aria-label={panelOpen ? "Закрыть поиск" : "Поиск по платформе"}
        aria-expanded={panelOpen}
        aria-keyshortcuts={SEARCH_KEYSHORTCUTS}
        title="Поиск: / или Ctrl+K"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/35 hover:text-primary"
      >
        {panelOpen ? <X className="h-4.5 w-4.5" /> : <Search className="h-4.5 w-4.5" />}
      </button>

      {panelOpen && <LazyNavSearchPanel onClose={closePanel} />}
    </div>
  );
}
