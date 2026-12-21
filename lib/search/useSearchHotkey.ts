"use client";

import { useEffect, useRef } from "react";
import { isEditableTarget, isSearchHotkey } from "@/lib/search/hotkey";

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
