"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { trackEvent } from "@/lib/analytics";
import { pluralize } from "@/lib/format";
import {
  ArrowUpRight,
  Ban,
  Lightbulb,
  Play,
  ShieldCheck,
} from "lucide-react";
import { solutionCoverWebp } from "@/lib/solutions/covers";
import { solutionVideoPoster } from "@/lib/solutions/video-posters";
import { parseVideoSource, sameSiteMediaPath } from "@/lib/solutions/video";
import type { Brand, Solution } from "@/lib/types";
import { cn } from "@/lib/utils";


const ProtocolStoryPlayer = dynamic(() =>
  import("@/components/solution/ProtocolStoryPlayer").then((module) => module.ProtocolStoryPlayer)
);

/**
 * Видеоразбор протокола в «Пути 1»:
 * - если заполнен `solution.videoUrl`, рендерится встроенный плеер (YouTube Shorts / VK / Rutube / MP4);
 * - если внешнего ролика нет, работает интерактивный Сторис-разбор протокола на motion/react
 *   (Кадр 1: «Стоп-ошибка» → Кадры шагов с советом → Финал: безопасные средства и бренды).
 */
export function SolutionVideo({
  solution,
  brands = [],
  videoUrl,
  title,
}: {
  solution?: Solution;
  brands?: Brand[];
  videoUrl?: string;
  title?: string;
}) {
  const effectiveUrl = videoUrl ?? solution?.videoUrl;
  const effectiveTitle = title ?? solution?.title ?? "Протокол чистоты";
  const source = parseVideoSource(effectiveUrl);
  const poster = solution ? solutionVideoPoster(solution.slug) ?? solutionCoverWebp(solution) : undefined;

  const trackVideo = (step: "play" | "complete") => {
    if (!solution) return;
    trackEvent({
      entityType: "page",
      entityId: `/solutions/${solution.slug}`,
      eventType: "view",
      metadata: { placement: "solution.video", solutionId: solution.slug, step },
    });
  };

  if (source) {
    const videoFigure = (
      <figure className={solution ? undefined : "mt-6"}>
        <figcaption className="mb-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Play className="h-3.5 w-3.5 text-teal" />
            Иллюстрация процесса
          </span>
          <span className="mt-1 block text-xs leading-5 text-muted-foreground">
            Точный состав, время и запреты смотрите в шагах рядом.
          </span>
        </figcaption>
        <div
          className={cn(
            "data-surface relative overflow-hidden rounded-panel",
            source.vertical
              ? "mx-auto aspect-[9/16] w-full max-w-[320px] xl:mx-0"
              : "aspect-video w-full"
          )}
        >
          {source.kind === "iframe" ? (
            <iframe
              src={source.embedUrl}
              title={`Иллюстрация процесса: ${effectiveTitle}`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          ) : (
            <InlineVideo
              url={source.url}
              title={effectiveTitle}
              poster={poster}
              onPlay={() => trackVideo("play")}
              onEnded={() => trackVideo("complete")}
            />
          )}
        </div>
      </figure>
    );

    if (!solution) return videoFigure;

    return (
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(180px,220px)_minmax(0,1fr)] xl:items-start">
        {videoFigure}
        <VideoQuickGuide solution={solution} />
      </div>
    );
  }

  if (!solution) return null;

  return <ProtocolStoryPlayer solution={solution} brands={brands} />;
}

function InlineVideo({
  url,
  title,
  poster,
  onPlay,
  onEnded,
}: {
  url: string;
  title: string;
  poster?: string;
  onPlay: () => void;
  onEnded: () => void;
}) {
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <button
        type="button"
        onClick={() => setStarted(true)}
        aria-label={`Смотреть иллюстрацию процесса: ${title}`}
        className="group absolute inset-0 h-full w-full text-left"
      >
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element -- статичный poster из public без холодного on-demand optimizer
          <img src={poster} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" aria-hidden />
        <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/92 text-ink shadow-lg transition-transform group-hover:scale-105" aria-hidden>
          <Play className="ml-0.5 size-6 fill-current" />
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white">
          Короткая иллюстрация · без звука
        </span>
      </button>
    );
  }

  return (
    <video
      src={sameSiteMediaPath(url)}
      poster={poster}
      controls
      autoPlay
      muted
      playsInline
      preload="auto"
      onPlay={onPlay}
      onEnded={onEnded}
      className="absolute inset-0 h-full w-full object-cover"
    >
      Ваш браузер не поддерживает воспроизведение видео.
    </video>
  );
}

function VideoQuickGuide({ solution }: { solution: Solution }) {
  const previewSteps = solution.diySteps.slice(0, 3);
  const hiddenCount = Math.max(0, solution.diySteps.length - previewSteps.length);

  return (
    <aside className="data-surface rounded-panel p-5" aria-label="Как повторить процесс по протоколу">
      <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
        Как повторить правильно
      </p>

      {solution.warnings[0] && (
        <div className="mt-4 rounded-control border border-danger/20 bg-danger/10 p-3">
          <p className="flex items-center gap-1.5 font-data text-[11px] font-bold uppercase tracking-[0.12em] text-danger">
            <Ban className="h-3.5 w-3.5" aria-hidden />
            Главный запрет
          </p>
          <p className="mt-1.5 text-sm font-semibold leading-6 text-foreground">{solution.warnings[0]}</p>
        </div>
      )}

      <ol className="mt-4 space-y-3">
        {previewSteps.map((step) => (
          <li key={step.order} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-teal font-data text-[11px] font-bold text-teal-foreground">
              {String(step.order).padStart(2, "0")}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm leading-6 text-foreground">{step.instruction}</p>
              {step.tip && (
                <p className="mt-1 flex gap-1.5 text-xs leading-5 text-muted-foreground">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
                  <span>{step.tip}</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 border-t border-border/70 pt-4">
        <a href="#diy-steps" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
          Полный чек-лист{hiddenCount ? ` · ещё ${hiddenCount} ${pluralize(hiddenCount, ["шаг", "шага", "шагов"])}` : ""}
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Там можно отмечать выполненные шаги и распечатать инструкцию.
        </p>
      </div>
    </aside>
  );
}
