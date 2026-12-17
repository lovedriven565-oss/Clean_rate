"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowUpRight, ListOrdered, Play } from "lucide-react";
import { useRegion } from "@/components/providers/RegionProvider";
import { pluralize } from "@/lib/format";
import type { HomeSolutionCard } from "@/lib/home/solution-card";
import type { VideoStoryPayload } from "@/lib/home/video-story-payload";
import { solutionCoverWebp } from "@/lib/solutions/covers";
import { solutionVideoPoster } from "@/lib/solutions/video-posters";
import { howToTitle } from "@/lib/solutions/meta";

// Сторис-плеер и полные шаги выделены из первоначального бандла/HTML: грузятся по первому открытию.
const StoryModal = dynamic(() => import("./StoryPlayer"), { ssr: false });

const CARD_LIMIT = 6;

let storyPayloadPromise: Promise<VideoStoryPayload> | null = null;

function loadVideoStoryPayload() {
  storyPayloadPromise ??= Promise.all([
    fetch("/api/home-video-stories").then((response) => {
      if (!response.ok) throw new Error(`video stories ${response.status}`);
      return response.json() as Promise<VideoStoryPayload>;
    }),
    import("./StoryPlayer"),
  ])
    .then(([payload]) => payload)
    .catch((error) => {
      storyPayloadPromise = null;
      throw error;
    });
  return storyPayloadPromise;
}

/**
 * «Видеолаборатория»: вертикальные карточки 9:16 с разборами протоколов.
 * В первый HTML попадают только лёгкие card-DTO. Полные шаги, предупреждения и
 * связанное средство подгружаются одним статическим JSON после клика — так модалка
 * остаётся полноценной, но не раздувает LCP/TBT главной.
 */
export function VideoLabSection({ solutions }: { solutions: HomeSolutionCard[] }) {
  const { market } = useRegion();
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [payload, setPayload] = useState<VideoStoryPayload | null>(null);
  const [loadError, setLoadError] = useState(false);

  const items = useMemo(() => {
    const published = solutions.filter((s) => s.status === "published");
    const withVideo = published.filter((s) => s.videoUrl);
    const withoutVideo = published.filter((s) => !s.videoUrl);
    return [...withVideo, ...withoutVideo].slice(0, CARD_LIMIT);
  }, [solutions]);
  const active = payload && openSlug ? payload.solutions.find((s) => s.slug === openSlug) ?? null : null;
  const testedProduct = active ? payload?.products.find((p) => p.solutionSlug === active.slug) : undefined;
  const busy = loadingSlug !== null;

  if (items.length === 0) return null;

  function preloadStoryPayload() {
    void loadVideoStoryPayload().catch(() => undefined);
  }

  async function openStory(slug: string) {
    if (busy) return;
    setLoadError(false);
    setLoadingSlug(slug);
    try {
      const nextPayload = await loadVideoStoryPayload();
      setPayload(nextPayload);
      setOpenSlug(slug);
    } catch {
      setLoadError(true);
    } finally {
      setLoadingSlug(null);
    }
  }

  return (
    <section aria-labelledby="videolab-title" className="container scroll-mt-24 py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">ChistoLab / Video</p>
          <h2 id="videolab-title" className="mt-2 max-w-xl text-balance font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
            Видеоразборы: посмотрите и повторите
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Короткое видео и шаги рядом: что сделать, чего не делать и когда звать мастера. Ролики — иллюстрации процесса; точный состав и время смотрите в протоколе.
          </p>
        </div>
        <Link href="/solutions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
          Все протоколы
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>

      {loadError && (
        <p role="alert" className="mt-4 rounded-control border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-foreground">
          Не удалось загрузить разбор. Попробуйте ещё раз.
        </p>
      )}

      <ul className="no-scrollbar -mx-4 mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6">
        {items.map((solution) => {
          const loading = loadingSlug === solution.slug;
          return (
            <li key={solution.id} className="w-[68vw] max-w-[280px] shrink-0 snap-start sm:w-auto sm:max-w-none sm:shrink">
              <button
                type="button"
                onClick={() => void openStory(solution.slug)}
                onPointerEnter={preloadStoryPayload}
                onFocus={preloadStoryPayload}
                disabled={busy}
                className="group flex w-full flex-col overflow-hidden rounded-panel border border-border bg-card text-left transition-shadow hover:shadow-lg disabled:cursor-wait"
                aria-label={`Открыть разбор: ${howToTitle(solution)}`}
                aria-busy={loading}
              >
                <span className="relative block aspect-[9/16] w-full bg-ink">
                  <Image
                    src={(solution.videoUrl ? solutionVideoPoster(solution.slug) : undefined) ?? solutionCoverWebp(solution)}
                    alt={howToTitle(solution)}
                    fill
                    unoptimized
                    fetchPriority="low"
                    sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
                    className="object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                  />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />

                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-[6px] bg-ink/80 px-2 py-1 font-data text-[10px] font-bold text-white">
                    {solution.videoUrl ? (
                      <>
                        <Play className="size-3 fill-white" aria-hidden />
                        Видео · иллюстрация
                      </>
                    ) : (
                      `Пошаговый разбор · ${pluralize(solution.stepCount, ["шаг", "шага", "шагов"])}`
                    )}
                  </span>

                  <span className={`absolute bottom-3 right-3 grid size-11 place-items-center rounded-full shadow-lg transition-transform group-hover:scale-110 ${solution.videoUrl ? "bg-lime text-ink" : "border border-white/25 bg-ink/65 text-white backdrop-blur"}`}>
                    {solution.videoUrl ? (
                      <Play className="size-4 fill-ink" aria-hidden />
                    ) : (
                      <ListOrdered className="size-4" aria-hidden />
                    )}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 p-3.5 pr-16 text-ink-foreground">
                    <span className="line-clamp-3 block text-[13px] font-bold leading-snug">
                      {howToTitle(solution)}
                    </span>
                  </span>
                </span>

                <span className="flex w-full items-center justify-between gap-2 border-t border-border bg-card p-3">
                  <span className="font-data text-[11px] text-muted-foreground">
                    {pluralize(solution.stepCount, ["шаг", "шага", "шагов"])} · протокол
                  </span>
                  <span className="shrink-0 rounded-control bg-ink px-2.5 py-1.5 text-[11px] font-semibold text-ink-foreground">
                    {loading ? "Загрузка…" : "Открыть"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {active && (
        <StoryModal
          solution={active}
          product={testedProduct}
          currency={market.currency}
          countryCode={market.countryCode}
          onClose={() => setOpenSlug(null)}
        />
      )}
    </section>
  );
}
