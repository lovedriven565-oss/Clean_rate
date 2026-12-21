"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn, nextRadioIndex } from "@/lib/utils";

export interface PillOption {
  id: string;
  label: string;
  meta?: string;
}

/**
 * Лёгкие radio-pills без motion-layout: на страницах каталога анимированное
 * перемещение подложки не оправдывает загрузку animation-библиотеки.
 */
export function PillTabs({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: PillOption[];
  value: string | null;
  onChange: (id: string) => void;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = options.findIndex((option) => option.id === value);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const next = nextRadioIndex(event.key, index, options.length);
    if (next === null) return;
    event.preventDefault();
    refs.current[next]?.focus();
    onChange(options[next].id);
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0",
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = index === selectedIndex;
        return (
          <button
            key={option.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (selectedIndex < 0 && index === 0) ? 0 : -1}
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "relative inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors active:scale-[0.98]",
              selected
                ? "border-transparent text-brand-foreground"
                : "border-border bg-card hover:border-brand/60",
            )}
          >
            {selected && (
              <span
                aria-hidden
                className="absolute inset-0 rounded-full bg-brand shadow-[0_8px_22px_-10px_hsl(var(--brand)/0.8)]"
              />
            )}
            <span className="relative">{option.label}</span>
            {option.meta && (
              <span className={cn("relative font-mono text-xs tabular-nums", !selected && "text-muted-foreground")}>{option.meta}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
