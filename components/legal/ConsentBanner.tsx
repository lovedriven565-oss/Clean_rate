"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { readConsent, writeConsent, type ConsentValue } from "@/lib/consent";

/**
 * Баннер согласия на внешнюю аналитику. До выбора загружаются только технически
 * необходимые (Zero-PII) события платформы; Яндекс Метрика и Cloudflare Web
 * Analytics подключаются только после «Принять».
 */
export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = () => setVisible(readConsent() === null);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(show, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = globalThis.setTimeout(show, 1200);
    return () => globalThis.clearTimeout(id);
  }, []);

  if (!visible) return null;

  const choose = (value: ConsentValue) => {
    writeConsent(value);
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Согласие на аналитику"
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-border bg-card shadow-[0_-8px_24px_hsl(var(--shadow-tint)/0.10)]"
    >
      <div className="container flex flex-col items-start gap-2 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-4">
        <div className="flex min-w-0 items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden />
          <p className="text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
            <span className="sm:hidden">Счётчики — только с согласия. </span>
            <span className="hidden sm:inline">
              Мы используем обезличенную статистику без cookies и идентификаторов.
              Внешние счётчики (Яндекс Метрика, Cloudflare Web Analytics, Google Tag
              Manager) включаются только с вашего согласия.{" "}
            </span>
            <Link href="/privacy" prefetch={false} className="font-semibold text-teal hover:underline">
              Подробнее
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => choose("essential")}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3 text-xs sm:min-h-11 sm:px-5 sm:text-sm font-semibold text-foreground transition-colors hover:border-ink/40"
          >
            <span className="sm:hidden">Необходимые</span><span className="hidden sm:inline">Только необходимые</span>
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="inline-flex min-h-11 items-center rounded-full bg-ink px-3 text-xs sm:min-h-11 sm:px-5 sm:text-sm font-semibold text-ink-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            Принять
          </button>
        </div>
      </div>
    </div>
  );
}
