"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUpRight, Menu, Search, Sparkles, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { NavSearch } from "@/components/NavSearch";
import { RegionSelector } from "@/components/RegionSelector";
import { useRegion } from "@/components/providers/RegionProvider";
import { isAdVisibleInCountry } from "@/lib/ads/presentation";
import { cn } from "@/lib/utils";
import type { CountryCode } from "@/lib/markets";
import type { EligibleAd } from "@/lib/types";

/**
 * Шапка в стиле Lovable: тонкий промо-бар, первый этаж с широкой строкой поиска,
 * второй этаж — полоса разделов платформы (на десктопе). Консультант доступен
 * и из поиска («Спросить ИИ-консультанта»), и отдельной кнопкой.
 */

// Десктопная строка поиска — отдельный client-chunk. Статичный placeholder держит ширину шапки,
// а мобильный viewport вообще не выполняет логику подсказок до реального открытия поиска.
const LazyHeaderSearch = dynamic(() => import("@/components/HeaderSearch").then((module) => module.HeaderSearch), {
  loading: () => <HeaderSearchPlaceholder />,
});

function HeaderSearchPlaceholder() {
  return (
    <div aria-hidden className="mx-4 hidden min-w-0 max-w-xl flex-1 lg:block">
      <div className="flex w-full items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <div className="flex h-11 items-center rounded-control border border-border bg-card pl-10 pr-4 text-sm text-muted-foreground">
            Вино на диване, обезжириватель, клинер…
          </div>
        </div>
        <div className="inline-flex h-11 shrink-0 items-center rounded-control bg-ink px-5 text-sm font-semibold text-ink-foreground">
          Найти
        </div>
      </div>
    </div>
  );
}

function subscribeDesktopSearch(onChange: () => void) {
  const media = window.matchMedia("(min-width: 1024px)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const navLinks = [
  { href: "/solutions", label: "Как убрать", match: ["/solutions"] },
  { href: "/sredstva", label: "Химия", match: ["/sredstva"] },
  { href: "/tekhnika", label: "Техника", match: ["/tekhnika"] },
  { href: "/ceny", label: "Цены", match: ["/ceny"] },
  { href: "/pered-novym-godom", label: "Новый год", match: ["/pered-novym-godom", "/novyj-god", "/zima"] },
  { href: "/#videolab", label: "Видеоразборы", match: [] },
  { href: "/#cleaners", label: "Клинеры рядом", match: [] },
  { href: "/rating", label: "Рейтинг", match: ["/rating", "/companies"] },
  { href: "/brands", label: "Бренды и средства", match: ["/brands", "/for-brands"] },
];

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

function formatEndsAt(ts: number): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(ts));
}

export function Navbar({ promoAds }: { promoAds?: Partial<Record<CountryCode, EligibleAd | null>> }) {
  const pathname = usePathname();
  const { countryCode } = useRegion();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 24, () => false);
  const desktopSearch = useSyncExternalStore(subscribeDesktopSearch, () => window.matchMedia("(min-width: 1024px)").matches, () => false);

  const promo = pathname === "/" ? promoAds?.[countryCode] : null;

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function isActive(match: string[]) {
    return match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  }

  const compact = scrolled && !open;

  return (
    <header className="sticky top-0 z-40">
      {/* Промо-бар — только при активной кампании home.editorial_partner с датой конца */}
      {promo && promo.endsAt && isAdVisibleInCountry(promo, countryCode) && (
        <div className="bg-ink text-ink-foreground">
          <div className="container flex h-9 items-center justify-between gap-3 text-xs">
            <p className="flex min-w-0 items-center gap-2">
              <span aria-hidden className="relative flex size-1.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-lime" />
              </span>
              <span className="truncate">
                <span className="font-semibold text-lime">{promo.badgeText}:</span>{" "}
                <span className="text-ink-foreground/80">{promo.title} · до {formatEndsAt(promo.endsAt)}</span>
              </span>
            </p>
            <a href="#special" className="hidden shrink-0 items-center gap-1 font-semibold text-lime hover:underline sm:inline-flex">
              Смотреть акцию
              <ArrowRight className="size-3.5" aria-hidden />
            </a>
          </div>
        </div>
      )}

      {/* Первый этаж: логотип, широкий поиск, регион, ИИ-технолог, CTA */}
      <div className="glass relative z-30 border-x-0 border-t-0">
        <div className="container flex h-16 items-center justify-between gap-3">
          <Link href="/" prefetch={false} className="group flex min-w-0 shrink-0 items-center text-foreground" onClick={() => setOpen(false)}>
            <BrandLogo markClassName="transition-transform group-hover:scale-105" />
          </Link>

          {pathname !== "/" && (desktopSearch ? <LazyHeaderSearch /> : <HeaderSearchPlaceholder />)}

          <div className="flex items-center gap-2">
            {/* На desktop home компактная кнопка — fallback после hero; на остальных desktop-страницах hotkey ведёт в inline search. */}
            <div className={pathname === "/" ? undefined : "lg:hidden"}>
              <NavSearch yieldToInlineSearch={pathname !== "/"} />
            </div>
            <RegionSelector className="hidden md:inline-flex" />
            <Link
              href="/assistant"
              prefetch={false}
              aria-current={pathname === "/assistant" ? "page" : undefined}
              aria-label="ИИ-технолог"
              className="inline-flex h-11 items-center gap-1.5 rounded-control bg-ink px-3.5 text-xs font-semibold text-ink-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.98] sm:px-4"
            >
              <Sparkles className="size-3.5 text-lime" aria-hidden />
              <span className="hidden sm:inline">ИИ-технолог</span>
            </Link>
            <Link
              href="/for-partners"
              prefetch={false}
              aria-current={pathname === "/for-partners" ? "page" : undefined}
              className="hidden h-11 items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-teal xl:inline-flex"
            >
              Для бизнеса
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-border bg-card text-foreground lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Второй этаж: полоса разделов */}
      <div
        className={cn(
          "hidden overflow-hidden border-b border-border/70 bg-card/80 backdrop-blur-xl transition-[max-height,opacity] duration-300 lg:block",
          compact ? "max-h-0 border-transparent opacity-0" : "max-h-14 opacity-100"
        )}
      >
        <nav onPointerLeave={() => setHovered(null)} className="container flex h-12 items-center gap-1 text-sm" aria-label="Основная навигация">
          {navLinks.map((link) => {
            const active = isActive(link.match);
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                tabIndex={compact ? -1 : undefined}
                onPointerEnter={() => setHovered(link.href)}
                onFocus={() => setHovered(link.href)}
                onBlur={() => setHovered(null)}
                className={cn(
                  "relative isolate shrink-0 whitespace-nowrap rounded-control px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground xl:px-4 xl:text-sm",
                  active && "bg-ink text-ink-foreground hover:text-ink-foreground"
                )}
              >
                {hovered === link.href && !active && (
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 animate-[navpill_0.18s_ease-out] rounded-control bg-muted"
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {open && (
        <nav id="mobile-navigation" aria-label="Мобильная навигация" className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-border/70 bg-card/95 backdrop-blur-xl lg:hidden">
          <div className="container flex flex-col gap-1 py-4">
            <div className="mb-3 flex items-center justify-between gap-3 md:hidden">
              <div className="min-w-0 flex-1">
                <span className="mb-1.5 block px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Ваш регион</span>
                <RegionSelector variant="block" />
              </div>
            </div>
            {navLinks.map((link) => {
              const active = isActive(link.match);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-control px-4 py-3.5 text-base font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    active && "bg-teal/10 font-semibold text-teal"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/for-partners"
              prefetch={false}
              onClick={() => setOpen(false)}
              className="mt-3 inline-flex h-13 items-center justify-center gap-2 rounded-control bg-lime px-4 text-base font-semibold text-ink"
            >
              Подключить компанию
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
