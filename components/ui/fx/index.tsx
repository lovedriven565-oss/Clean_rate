"use client";

import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";

/** Карточка с подсветкой фона и границы под курсором (позиция в motion values, без ререндеров). */
export function SpotlightCard({ children, className }: { children: ReactNode; className?: string }) {
  const x = useMotionValue(-999);
  const y = useMotionValue(-999);
  const fill = useMotionTemplate`radial-gradient(380px circle at ${x}px ${y}px, hsl(var(--brand) / 0.13), transparent 70%)`;
  const edge = useMotionTemplate`radial-gradient(220px circle at ${x}px ${y}px, hsl(var(--brand) / 0.95), transparent 70%)`;

  function onMove(e: PointerEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  }

  return (
    <div onPointerMove={onMove} className={cn("data-surface group/spot relative isolate overflow-hidden rounded-panel", className)}>
      <motion.div
        aria-hidden
        style={{ background: fill }}
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
      />
      <motion.div
        aria-hidden
        style={{ background: edge }}
        className="fx-edge pointer-events-none absolute inset-0 z-20 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
      />
      {children}
    </div>
  );
}
