import { ArrowUpRight, Play } from "lucide-react";
import { HeroStats, type HeroStatsData } from "@/components/home/HeroStats";
import { HeroAnswerSlot, HeroAnswerStatus, HeroAssistantProvider, HeroMobileAnswerSlot, HeroPhotoAssist } from "@/components/home/HeroAssistant";
import { HeroSearch } from "@/components/home/HeroSearch";
import { HeroProtocolVideo } from "@/components/home/HeroProtocolVideo";
import { HeroSnowfallLazy } from "@/components/home/HeroSnowfallLazy";

/**
 * Первый экран — светлая карточка: H1, умный поиск (тот же, что в шапке на
 * других страницах — на главной шапочный поиск скрыт, поэтому здесь он обязателен)
 * и два быстрых пути. По Enter поиск уходит ИИ-технологу, ответ разворачивается
 * в правой колонке (на мобильных — под полем) без ухода со страницы.
 * Серверный компонент: интерактивные островки — поиск, ответ ИИ и desktop-видео; HeroStats получает урезанные DTO.
 */
export function PlatformHero({ stats }: { stats: HeroStatsData }) {
  return (
    <section className="container pt-6 sm:pt-8">
      <div className="relative grid grid-cols-1 overflow-hidden rounded-panel border border-border bg-card lg:grid-cols-[1.02fr_0.98fr]">
        <HeroSnowfallLazy />
        {/* H1 и лид остаются полностью серверными: Lighthouse LCP не должен ждать гидратацию hero-ассистента. */}
        <div className="px-7 pt-7 sm:px-10 sm:pt-10 lg:col-start-1 lg:row-start-1 lg:px-12 lg:pt-12">
          <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
            ChistoLab · протоколы и клинеры
          </p>
          <h1 className="mt-4 max-w-xl font-display text-4xl font-bold leading-[1.04] tracking-[-0.04em] text-foreground sm:text-5xl lg:text-[3.4rem]">
            Уберите любое пятно —{" "}
            <br />
            <span className="text-teal">сами или с мастером</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
            Опишите, что и где испачкалось: ИИ-технолог ответит по проверенным протоколам
            со средствами или подберёт клинера в вашем городе.
          </p>
        </div>

        {/* Provider не создаёт DOM-узел: интерактивные части остаются соседними grid-элементами, но не оборачивают серверный H1. */}
        <HeroAssistantProvider>
          <div className="flex flex-col justify-center px-7 pb-7 sm:px-10 sm:pb-10 lg:col-start-1 lg:row-start-2 lg:px-12 lg:pb-12">
            <HeroAnswerStatus />

            <div className="mt-7">
              <HeroSearch />
              <HeroMobileAnswerSlot />
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Примеры: «вино на диване», «соль на ботинках», «белые кроссовки» — ответ появится сразу на этой странице.
              </p>
              {process.env.NEXT_PUBLIC_PHOTO_BETA === "1" && (
                <div className="mt-4">
                  <HeroPhotoAssist />
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#rescue"
                className="inline-flex min-h-12 items-center gap-2 rounded-control bg-lime px-6 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
              >
                Сделать самому
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
              <a
                href="#cleaners"
                className="inline-flex min-h-12 items-center gap-2 rounded-control border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:border-ink/40"
              >
                Вызвать клинера
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            </div>

            <HeroMobileVideoStrip />
          </div>

          <HeroAnswerSlot>
            <HeroProtocolVideo />
          </HeroAnswerSlot>
        </HeroAssistantProvider>
      </div>

      <HeroStats stats={stats} />
    </section>
  );
}

const MOBILE_VIDEO_CARDS = [
  {
    href: "/solutions/nalet-chernaya-santehnika",
    poster: "/video-posters/nalet-chernaya-santehnika.webp",
    label: "Налёт на смесителе",
  },
  {
    href: "/solutions/gryaz-na-belyh-krossovkah",
    poster: "/video-posters/gryaz-na-belyh-krossovkah.webp",
    label: "Белые кроссовки",
  },
  {
    href: "/solutions/vino-na-divane",
    poster: "/video-posters/vino-na-divane.webp",
    label: "Вино на диване",
  },
];

/** Мобильная доказательная витрина: короткие разборы видны без desktop-only hero-видео. */
function HeroMobileVideoStrip() {
  return (
    <div className="mt-6 lg:hidden">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">Смотреть и повторить</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Короткие иллюстрации — точные шаги внутри протокола.</p>
        </div>
        <a href="#videolab" className="shrink-0 text-xs font-semibold text-teal">
          Все
        </a>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {MOBILE_VIDEO_CARDS.map((card) => (
          <a
            key={card.href}
            href={card.href}
            className="group relative block overflow-hidden rounded-[18px] border border-border bg-ink"
            aria-label={`Открыть видеоразбор: ${card.label}`}
          >
            <span className="relative block aspect-[4/5]">
              {/* eslint-disable-next-line @next/next/no-img-element -- локальный заранее сжатый webp-постер, не нагружаем LCP image optimizer */}
              <img
                src={card.poster.replace(".webp", "-240.webp")}
                srcSet={`${card.poster.replace(".webp", "-240.webp")} 240w, ${card.poster} 480w`}
                sizes="(min-width: 640px) 31vw, 27vw"
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
              />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
              <span aria-hidden className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-lg">
                <Play className="ml-0.5 size-3.5 fill-current" />
              </span>
              <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-[11px] font-bold leading-tight text-white">
                {card.label}
              </span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
