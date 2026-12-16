import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Snowflake } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HomeMotion, Reveal } from "@/components/home/Reveal";
import { PlatformHero } from "@/components/home/PlatformHero";
import { StainRescue } from "@/components/home/StainRescue";
import { TaskRibbon } from "@/components/home/TaskRibbon";
import { SeasonalBrandBanner } from "@/components/home/SeasonalBrandBanner";
import { VideoLabSection } from "@/components/home/VideoLabSection";
import { CleanersByServiceSection } from "@/components/home/CleanersByServiceSection";
import { getEligibleAd } from "@/lib/ads/queries";
import { seedAffiliateProducts, seedProducts, seedSolutionProducts } from "@/db/seed-data";
import { getAllBrands, getAllCompanies, getAllSolutions, getPriceEstimates } from "@/lib/db/queries";
import { ENABLED_MARKETS } from "@/lib/markets";
import { buildShelfProducts } from "@/lib/products/zone-shelf";
import { SITE_NAME, ORGANIZATION_ID, absoluteUrl, buildOrganizationNode, pageAlternates, pageSocialMeta } from "@/lib/site";
import type { HeroStatsData } from "@/components/home/HeroStats";
import type { CurrencyCode } from "@/lib/markets";
import type { Company, Solution } from "@/lib/types";

/**
 * Компактные проекции для клиентских островков главной: RSC-пayload сериализуется
 * в HTML для каждого клиентского компонента отдельно, поэтому поля, которые секция
 * не рендерит (ключевые слова поиска, источники, описания компаний), вырезаем —
 * меньше HTML и быстрее гидратация. Обязательные по типу поля остаются пустыми.
 */
function toCardSolution(s: Solution): Solution {
  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    problemType: s.problemType,
    surface: s.surface,
    material: s.material,
    severity: s.severity,
    audience: s.audience,
    diySteps: s.diySteps,
    warnings: s.warnings,
    whenToCallPro: "",
    searchKeywords: [],
    relatedCategory: s.relatedCategory,
    videoUrl: s.videoUrl,
    status: s.status,
  };
}

function stepPlaceholders(total: number, shown = 0) {
  return Array.from({ length: Math.max(0, total - shown) }, (_, index) => ({
    order: shown + index + 1,
    instruction: "",
  }));
}

/** Для «Спасателя пятен» нужны только первые 3 шага и первый запрет; остальное заменяем пустыми маркерами, сохраняя счётчик. */
function toRescueSolution(s: Solution): Solution {
  const firstSteps = s.diySteps.slice(0, 3);
  return {
    ...toCardSolution(s),
    diySteps: [...firstSteps, ...stepPlaceholders(s.diySteps.length, firstSteps.length)],
    warnings: s.warnings.slice(0, 1),
  };
}

/** Видеолента показывает максимум 6 карточек; модалке нужны шаги, но не поисковые слова и длинные редакционные поля. */
function toVideoLabSolution(s: Solution): Solution {
  return {
    ...toCardSolution(s),
    diySteps: s.diySteps,
    warnings: s.warnings.slice(0, 1),
  };
}

/** Нижней ленте нужны только карточка, slug и количество шагов; тексты шагов заменяем пустыми маркерами. */
function toRibbonSolution(s: Solution): Solution {
  return {
    ...toCardSolution(s),
    diySteps: stepPlaceholders(s.diySteps.length),
    warnings: [],
  };
}

function toCardCompany(c: Company): Company {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    categories: c.categories,
    city: c.city,
    verified: c.verified,
    promoted: c.promoted,
    baseRating: c.baseRating,
    reviewCount: c.reviewCount,
    ratingSource: c.ratingSource,
    priceFrom: c.priceFrom,
    priceUnit: c.priceUnit,
    description: "",
    tags: [],
    phone: c.phone,
    telegramUrl: c.telegramUrl,
    experienceYears: c.experienceYears,
  };
}

const title = `Убрать пятно самому или с мастером: протоколы и клинеры | ${SITE_NAME}`;
const description =
  "Опишите пятно — подберём пошаговый протокол со средствами или проверенного клинера в вашем городе. Пятновыводители, профессиональная техника и честный рейтинг клининговых компаний.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/"),
  ...pageSocialMeta("/", title, description),
};

export default async function Home() {
  const [companies, solutions, estimates, brands, ...editorialAds] = await Promise.all([
    getAllCompanies(),
    getAllSolutions(),
    getPriceEstimates(),
    getAllBrands(),
    // Единственный коммерческий блок главной — ниже полезного контента, не в hero.
    // Страна посетителя на SSG неизвестна → одобренная кампания выбирается для каждого
    // открытого рынка, а клиент показывает ту, что таргетирует его регион.
    ...ENABLED_MARKETS.map((market) =>
      getEligibleAd("home.editorial_partner", { countryCode: market.countryCode })
    ),
  ]);
  const editorialAdByCountry = Object.fromEntries(
    ENABLED_MARKETS.map((market, i) => [market.countryCode, editorialAds[i]])
  );

  const published = solutions.filter((s) => s.status === "published");
  const shelf = buildShelfProducts(seedAffiliateProducts, seedProducts, seedSolutionProducts, brands);
  // Компактные проекции — для секций, которым не нужны полные протоколы/профили.
  // Важно не сериализовать одну и ту же базу в каждый клиентский островок: RSC-payload
  // дублируется в HTML и напрямую влияет на TBT мобильной главной.
  const rescueSolutions = published.map(toRescueSolution);
  const videoLabSolutions = [
    ...published.filter((solution) => solution.videoUrl),
    ...published.filter((solution) => !solution.videoUrl),
  ].slice(0, 6).map(toVideoLabSolution);
  const ribbonSolutions = published.slice(0, 8).map(toRibbonSolution);
  const cardCompanies = companies.map(toCardCompany);

  // Урезанные DTO для hero: только числа — вся интерактивность на клиенте.
  const stats: HeroStatsData = {
    protocolCount: published.length,
    productCount: shelf.length,
    companiesByCity: companies.reduce<Record<string, number>>((acc, c) => {
      acc[c.city] = (acc[c.city] ?? 0) + 1;
      return acc;
    }, {}),
    minPriceByCountry: Object.fromEntries(
      ENABLED_MARKETS.map((market) => {
        const prices = estimates
          .filter((e) => !e.solutionId && e.countryCode === market.countryCode)
          .map((e) => e.priceMin);
        const min = prices.length ? Math.min(...prices) : null;
        return [
          market.countryCode,
          min === null ? null : { value: min, currency: market.currency as CurrencyCode },
        ];
      }),
    ),
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        name: SITE_NAME,
        url: absoluteUrl("/"),
        publisher: { "@id": ORGANIZATION_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: absoluteUrl("/rating?q={search_term_string}") },
          "query-input": "required name=search_term_string",
        },
      },
      buildOrganizationNode(),
    ],
  };

  return (
    <HomeMotion>
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar promoAds={editorialAdByCountry} />

        <main id="content" className="flex-1">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
          />

          {/* Первый экран: светлый hero + 4 реальные цифры */}
          <PlatformHero stats={stats} />

          {/* Разборы протоколов 9:16 — сразу после hero, чтобы короткое видео было видно без длинного скролла */}
          <VideoLabSection solutions={videoLabSolutions} products={shelf} />

          {/* Сезонная навигация по реальным зимним запросам: компактная полоса, не отдельная рекламная простыня. */}
          <section aria-label="Зимние задачи" className="container pb-4">
            <div className="data-surface flex flex-col gap-4 rounded-panel p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal/10 text-teal">
                  <Snowflake className="size-5" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">Зимние задачи уже в базе</h2>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">Соль на обуви, конденсат, увлажнитель, пуховик и праздничные пятна.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/solutions/sol-na-kozhanoy-obuvi" className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-teal/50">Соль на обуви</Link>
                <Link href="/solutions/kondensat-plesen-na-otkosah-okna" className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-teal/50">Плесень у окна</Link>
                <Link href="/solutions/nakip-v-uvlazhnitele-vozduha" className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-teal/50">Увлажнитель</Link>
                <Link href="/zima" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-ink-foreground">
                  Все зимние протоколы
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>
          </section>

          {/* Спасатель пятен: диагностика проблема → поверхность → протокол */}
          <StainRescue solutions={rescueSolutions} products={shelf} estimates={estimates} />

          {/* Клинеры города по видам работ: цены, спонсор + органика */}
          <CleanersByServiceSection companies={cardCompanies} estimates={estimates} />

          {/* Спецпроект сезона: активная кампания региона, иначе слот-заглушка */}
          <div className="container">
            <SeasonalBrandBanner ads={editorialAdByCountry} shelfProducts={shelf} />
          </div>

          {/* Лента всех протоколов — каталог и SEO-вес внизу страницы */}
          <TaskRibbon solutions={ribbonSolutions} estimates={estimates} />

          <div className="container space-y-16 py-14 sm:space-y-20 sm:py-20">
            {/* Строка доверия */}
            <p className="text-center text-sm text-muted-foreground">
              Реклама отделена. Рейтинг не продаётся.{" "}
              <Link href="/rating/methodology" className="font-semibold text-link hover:underline">
                Как считаем рейтинг
              </Link>
            </p>

            {/* B2B: единый вход для бизнеса */}
            <Reveal>
              <section className="linear-beam relative overflow-hidden rounded-panel border border-teal/25 bg-card p-7 sm:p-12">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-lime/25 blur-3xl"
                />
                <div className="relative flex flex-wrap items-end justify-between gap-6">
                  <div className="max-w-2xl">
                    <h2 className="text-balance font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                      Вы бренд химии или клининговая компания? Займите место в протоколах и рейтинге.
                    </h2>
                    <p className="mt-4 max-w-xl text-muted-foreground">
                      Предложите составы для проверки: совместимые с поверхностью продукты попадают в пошаговые
                      решения, клининговая компания — в рейтинг с прямым телефоном.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/for-partners"
                      className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-ink-foreground transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
                    >
                      Клининговым компаниям
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                    <Link
                      href="/for-brands"
                      className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:border-ink/40"
                    >
                      Брендам и дилерам
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                </div>
              </section>
            </Reveal>
          </div>
        </main>

        <Footer />
      </div>
    </HomeMotion>
  );
}
