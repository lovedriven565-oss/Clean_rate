"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Держит абсолютно позиционированную dropdown-панель внутри viewport по горизонтали.
 * Центрируем относительно anchor, но clamp'им в безопасные поля: на узком mobile
 * кнопка находится слишком близко к правому краю, и CSS-only right/center неизбежно
 * даёт clipping или horizontal scroll.
 */
export function useViewportContainedPanel<T extends HTMLElement>() {
  const panelRef = useRef<T>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const anchor = panel.offsetParent instanceof HTMLElement ? panel.offsetParent : panel.parentElement;
    if (!anchor) return;

    function updatePosition() {
      if (!panel || !anchor) return;
      const anchorRect = anchor.getBoundingClientRect();
      const panelWidth = panel.getBoundingClientRect().width;
      const margin = 8;
      const maxLeft = Math.max(margin, window.innerWidth - panelWidth - margin);
      const centeredLeft = anchorRect.left + anchorRect.width / 2 - panelWidth / 2;
      const viewportLeft = Math.min(Math.max(centeredLeft, margin), maxLeft);
      panel.style.left = `${viewportLeft - anchorRect.left}px`;
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, []);

  return panelRef;
}
