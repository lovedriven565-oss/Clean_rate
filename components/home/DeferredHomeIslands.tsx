"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { CountryCode } from "@/lib/markets";
import type { Company, EligibleAd, PriceEstimate, Solution } from "@/lib/types";
import type { ShelfProduct } from "@/lib/products/zone-shelf";

interface StainRescueProps {
  solutions: Solution[];
  products: ShelfProduct[];
  estimates: PriceEstimate[];
}

interface CleanersProps {
  companies: Company[];
  estimates: PriceEstimate[];
}

interface SeasonalProps {
  ads: Partial<Record<CountryCode, EligibleAd | null>>;
  shelfProducts?: ShelfProduct[];
}

const LazyStainRescue = dynamic(
  () => import("./StainRescue").then((module) => module.StainRescue),
  { ssr: false },
) as ComponentType<StainRescueProps>;

const LazyCleanersByServiceSection = dynamic(
  () => import("./CleanersByServiceSection").then((module) => module.CleanersByServiceSection),
  { ssr: false },
) as ComponentType<CleanersProps>;

const LazySeasonalBrandBanner = dynamic(
  () => import("./SeasonalBrandBanner").then((module) => module.SeasonalBrandBanner),
  { ssr: false },
) as ComponentType<SeasonalProps>;

function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near) return;
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  return { ref, near };
}

function SectionFallback({ children, heightClass }: { children: ReactNode; heightClass: string }) {
  return (
    <div className={`container flex flex-col py-12 sm:py-16 ${heightClass}`}>
      <div aria-hidden className="h-3 w-32 rounded-full bg-teal/15" />
      <div aria-hidden className="mt-4 h-9 w-64 max-w-full rounded-control bg-foreground/10" />
      <div aria-hidden className="mt-3 h-4 w-96 max-w-full rounded-full bg-foreground/5" />
      <div className="mt-7 flex flex-1 items-center justify-center rounded-panel border border-border/70 bg-card/70 p-6">
        <div className="w-full max-w-sm">
          <div aria-hidden className="animate-pulse space-y-3">
            <div className="h-11 rounded-control bg-foreground/10" />
            <div className="h-11 rounded-control bg-foreground/5" />
            <div className="h-11 rounded-control bg-foreground/[0.04]" />
          </div>
          <p role="status" className="mt-5 text-center text-sm text-muted-foreground">{children}</p>
        </div>
      </div>
    </div>
  );
}

function DeferredSection({ fallback, heightClass, anchorId, children }: { fallback: ReactNode; heightClass: string; anchorId?: string; children: ReactNode }) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  // CTA hero ссылается на #rescue/#cleaners до загрузки островка. До гидрации
  // якорь живёт на wrapper, после — на настоящей секции без дублирования id.
  return (
    <div ref={ref} id={near ? undefined : anchorId} className="scroll-mt-24">
      {near ? children : <SectionFallback heightClass={heightClass}>{fallback}</SectionFallback>}
    </div>
  );
}

// Высоты skeleton повторяют измеренные mobile/desktop секции: якоря hero не прыгают
// при замене fallback настоящим интерактивным содержимым.
/** Интерактивный подбор протокола тяжелый и ниже первого экрана — гидратируем только при приближении. */
export function DeferredStainRescue(props: StainRescueProps) {
  return (
    <DeferredSection heightClass="min-h-[104rem] lg:min-h-[60rem]" anchorId="rescue" fallback="Подготавливаем быстрый подбор протокола…">
      <LazyStainRescue {...props} />
    </DeferredSection>
  );
}

/** Каталог клинеров тоже ниже полезного DIY-сценария; ссылочная SEO-лента протоколов остаётся в SSR. */
export function DeferredCleanersByServiceSection(props: CleanersProps) {
  return (
    <DeferredSection heightClass="min-h-[89rem] lg:min-h-[50rem]" anchorId="cleaners" fallback="Подготавливаем клинеров вашего города…">
      <LazyCleanersByServiceSection {...props} />
    </DeferredSection>
  );
}

/** Активный рекламный спецпроект не должен конкурировать с первым экраном за CPU и сеть. */
export function DeferredSeasonalBrandBanner(props: SeasonalProps) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div ref={ref}>
      {near ? (
        <LazySeasonalBrandBanner {...props} />
      ) : (
        <div aria-hidden className="my-4 min-h-[22rem] rounded-panel border border-border/60 bg-card/50" />
      )}
    </div>
  );
}
