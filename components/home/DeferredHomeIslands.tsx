"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { HomeIslandPayload } from "@/lib/home/island-payload";
import type { HomeSolutionCard } from "@/lib/home/solution-card";
import type { CountryCode } from "@/lib/markets";
import type { ShelfProduct } from "@/lib/products/zone-shelf";
import type { Company, EligibleAd, PriceEstimate, Solution } from "@/lib/types";

interface SeasonalProps {
  ads: Partial<Record<CountryCode, EligibleAd | null>>;
  shelfProducts?: ShelfProduct[];
}

interface IslandPayloadState {
  payload: HomeIslandPayload | null;
  error: boolean;
}

const LazyStainRescue = dynamic(
  () => import("./StainRescue").then((module) => module.StainRescue),
  { ssr: false },
) as ComponentType<{ solutions: Solution[]; products: ShelfProduct[]; estimates: PriceEstimate[] }>;

const LazyCleanersByServiceSection = dynamic(
  () => import("./CleanersByServiceSection").then((module) => module.CleanersByServiceSection),
  { ssr: false },
) as ComponentType<{ companies: Company[]; estimates: PriceEstimate[] }>;


const LazyVideoLabSection = dynamic(
  () => import("./VideoLabSection").then((module) => module.VideoLabSection),
  {
    ssr: false,
    loading: () => (
      <SectionFallback heightClass="min-h-[58rem] lg:min-h-[46rem]">
        Подготавливаем короткие видеоразборы…
      </SectionFallback>
    ),
  },
) as ComponentType<{ solutions: HomeSolutionCard[] }>;

const LazySeasonalBrandBanner = dynamic(
  () => import("./SeasonalBrandBanner").then((module) => module.SeasonalBrandBanner),
  {
    ssr: false,
    loading: () => <div aria-hidden className="my-4 min-h-[22rem] rounded-panel border border-border/60 bg-card/50" />,
  },
) as ComponentType<SeasonalProps>;

let payloadPromise: Promise<HomeIslandPayload> | null = null;

function loadHomeIslandPayload() {
  payloadPromise ??= Promise.all([
    fetch("/api/home-islands").then((response) => {
      if (!response.ok) throw new Error(`home islands ${response.status}`);
      return response.json() as Promise<HomeIslandPayload>;
    }),
    // JS и JSON идут параллельно: спецификаторы те же, что у next/dynamic,
    // поэтому bundler переиспользует один и тот же async chunk.
    import("./StainRescue"),
    import("./CleanersByServiceSection"),
  ])
    .then(([payload]) => payload)
    .catch((error) => {
      payloadPromise = null;
      throw error;
    });
  return payloadPromise;
}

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

function useHomeIslandPayload(enabled: boolean): IslandPayloadState {
  const [state, setState] = useState<IslandPayloadState>({ payload: null, error: false });

  useEffect(() => {
    if (!enabled || state.payload) return;
    let cancelled = false;
    loadHomeIslandPayload().then(
      (payload) => {
        if (!cancelled) setState({ payload, error: false });
      },
      () => {
        if (!cancelled) setState({ payload: null, error: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [enabled, state.payload]);

  return state;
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

function DeferredSection({
  fallback,
  errorFallback,
  heightClass,
  anchorId,
  children,
}: {
  fallback: ReactNode;
  errorFallback: ReactNode;
  heightClass: string;
  anchorId: string;
  children: (payload: HomeIslandPayload) => ReactNode;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const { payload, error } = useHomeIslandPayload(near);
  const content = error
    ? <SectionFallback heightClass={heightClass}>{errorFallback}</SectionFallback>
    : payload
      ? children(payload)
      : <SectionFallback heightClass={heightClass}>{fallback}</SectionFallback>;

  return (
    <div ref={ref} id={anchorId} className="scroll-mt-24">
      {content}
    </div>
  );
}

// Высоты skeleton повторяют измеренные mobile/desktop секции: якоря hero не прыгают
// при замене fallback настоящим интерактивным содержимым.
/** Интерактивный подбор протокола тяжелый и ниже первого экрана — данные и JS загружаются только при приближении. */
export function DeferredStainRescue() {
  return (
    <DeferredSection
      heightClass="min-h-[104rem] lg:min-h-[60rem]"
      anchorId="rescue"
      fallback="Подготавливаем быстрый подбор протокола…"
      errorFallback="Не удалось загрузить подбор протокола. Обновите страницу."
    >
      {(payload) => <LazyStainRescue solutions={payload.rescueSolutions} products={payload.products} estimates={payload.estimates} />}
    </DeferredSection>
  );
}

/** Каталог клинеров тоже ниже полезного DIY-сценария; ссылочная SEO-лента протоколов остаётся в SSR. */
export function DeferredCleanersByServiceSection() {
  return (
    <DeferredSection
      heightClass="min-h-[89rem] lg:min-h-[50rem]"
      anchorId="cleaners"
      fallback="Подготавливаем клинеров вашего города…"
      errorFallback="Не удалось загрузить клинеров. Обновите страницу."
    >
      {(payload) => <LazyCleanersByServiceSection companies={payload.companies} estimates={payload.estimates} />}
    </DeferredSection>
  );
}

/** Видеолента важна для вовлечения, но находится ниже hero: шесть интерактивных карточек не должны гидратироваться в критическом пути. */
export function DeferredVideoLabSection({ solutions }: { solutions: HomeSolutionCard[] }) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div ref={ref} id="videolab" className="scroll-mt-24">
      {near ? (
        <LazyVideoLabSection solutions={solutions} />
      ) : (
        <SectionFallback heightClass="min-h-[58rem] lg:min-h-[46rem]">Подготавливаем короткие видеоразборы…</SectionFallback>
      )}
    </div>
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
