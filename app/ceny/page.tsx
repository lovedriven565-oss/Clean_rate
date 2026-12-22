import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CircleAlert, ClipboardCheck, Coins, Mail, MapPin, Scale, ShieldCheck, WalletCards } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getAllSolutions, getPriceEstimates } from "@/lib/db/queries";
import { CATEGORIES, categoryLandingHref } from "@/lib/categories";
import { pluralForm } from "@/lib/format";
import { formatPriceRange, buildCategoryPriceRows, PRICE_DATASET_VERSION, buildSolutionPriceRows, priceIndexStats, priceRowsByCategory, type MarketPricePoint } from "@/lib/prices";
import { PROBLEM_TYPE_LABELS, SURFACE_LABELS } from "@/lib/solutions/meta";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import { absoluteUrl, buildOrganizationNode, ORGANIZATION_ID, pageAlternates, pageSocialMeta, SITE_CONTACT_EMAIL } from "@/lib/site";

const title = "Цены на клининг в Минске и Москве: карта цен ChistoLab";
const description =
  "Открытые ориентиры цен на уборку квартир и офисов, химчистку мебели, окна, ремонт и 58 конкретных задач. Что входит в цену и как сравнивать сметы.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/ceny"),
  ...pageSocialMeta("/ceny", title, description, "website", { includeFallbackImage: false }),
};

const PRICE_FACTORS = [
  {
    title: "Единица измерения",
    text: "М², окно, диван, матрас или вся уборка — это разные сметы. Сначала приведите предложения к одной единице, потом сравнивайте цену.",
  },
  {
    title: "Состояние загрязнения",
    text: "Свежее пятно и застарелый запах требуют разного времени. Самая частая причина доплаты — скрытый объём работ после осмотра.",
  },
  {
    title: "Материал и риск",
    text: "Шёлк, кожа, замша, натуральный камень и чёрная матовая сантехника ограничивают химию. Безопасный метод часто медленнее агрессивного.",
  },
  {
    title: "Выезд и срочность",
    text: "Ночная, аварийная или загородная работа почти всегда меняет цену. Уточняйте минимальную стоимость выезда до приезда мастера.",
  },
];

const COMPARISON_RULES = [
  "просите цену в одной единице: м², изделие, окно или весь объект;",
  "уточняйте, включены ли химия, расходники, выезд, НДС/налоги и повторная обработка;",
  "не выбирайте самую низкую цену, если мастер не спрашивает материал и не предупреждает о рисках;",
  "для мебели и ковров заранее спрашивайте время высыхания и что будет, если пятно ушло не полностью.",
];

function PointLine({ point }: { point: MarketPricePoint }) {
  return (
    <div className="min-w-0 rounded-control border border-border/80 bg-background px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        <MapPin className="size-3.5 text-teal" aria-hidden />
        {point.cityName}
      </p>
      <p className="mt-1 font-data text-sm font-bold text-foreground">{formatPriceRange(point)}</p>
      {point.note && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{point.note}</p>}
    </div>
  );
}

export default async function PricesPage() {
  const [estimates, solutions] = await Promise.all([getPriceEstimates(), getAllSolutions()]);
  const categoryRows = buildCategoryPriceRows(estimates);
  const solutionRows = buildSolutionPriceRows(estimates, solutions);
  const stats = priceIndexStats(categoryRows, solutionRows);
  const grouped = priceRowsByCategory(solutionRows);
  const datasetDateLabel = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${PRICE_DATASET_VERSION}T00:00:00Z`));
  const visibleGroups = [
    ...CATEGORIES.map((category) => ({
      key: category.id,
      title: category.name,
      rows: grouped.get(category.id) ?? [],
    })),
    { key: "other" as const, title: "Специальные задачи", rows: grouped.get("other") ?? [] },
  ].filter((group) => group.rows.length > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${absoluteUrl("/ceny")}#webpage`,
        name: title,
        description,
        url: absoluteUrl("/ceny"),
        about: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "Dataset",
        "@id": `${absoluteUrl("/ceny")}#dataset`,
        name: "Ориентиры цен на клининговые услуги ChistoLab",
        description:
          "Редакционные диапазоны цен по шести категориям клининга и конкретным задачам очистки в Минске и Москве. Диапазоны являются ориентирами, а не коммерческим предложением.",
        url: absoluteUrl("/ceny"),
        creator: { "@id": ORGANIZATION_ID },
        inLanguage: "ru",
        isAccessibleForFree: true,
        datePublished: PRICE_DATASET_VERSION,
        dateModified: PRICE_DATASET_VERSION,
        spatialCoverage: [
          { "@type": "City", name: "Минск", containedInPlace: { "@type": "Country", name: "Беларусь" } },
          { "@type": "City", name: "Москва", containedInPlace: { "@type": "Country", name: "Россия" } },
        ],
        variableMeasured: categoryRows.map((row) => row.category.name),
        measurementTechnique:
          "Редакционная нормализация ценовых ориентиров и карточек компаний в базе ChistoLab; это не аудированная рыночная выборка. Финальная цена определяется исполнителем после уточнения объёма и материала.",
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "text/csv",
          contentUrl: absoluteUrl("/ceny/data.csv"),
        },
        license: "https://creativecommons.org/licenses/by/4.0/",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Цены", item: absoluteUrl("/ceny") },
        ],
      },
      buildOrganizationNode(),
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main id="content" className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

        <section className="bg-fresh border-b border-border">
          <div className="container py-10 sm:py-16">
            <nav aria-label="Хлебные крошки" className="text-xs text-muted-foreground">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="text-teal hover:underline">Главная</Link></li>
                <li aria-hidden>/</li>
                <li className="font-medium text-foreground">Цены</li>
              </ol>
            </nav>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-end">
              <div>
                <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Открытая карта цен</p>
                <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.04] tracking-[-0.04em] text-foreground sm:text-5xl">
                  Сколько стоит клининг в Минске и Москве
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                  Собрали ориентиры по шести услугам и {stats.solutionCount} {pluralForm(stats.solutionCount, ["конкретной задаче", "конкретным задачам", "конкретным задачам"])}: от уборки квартиры до выведения вина, реагентов и запаха мочи. Это не оферта, а честная рамка для разговора с исполнителем.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="#service-prices" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
                    Смотреть цены
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link href="/rating" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground">
                    Сравнить компании
                  </Link>
                  <Link href="/ceny/data.csv" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground">
                    CSV для анализа
                  </Link>
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Версия данных: <time dateTime={PRICE_DATASET_VERSION}>{datasetDateLabel}</time>
                </p>
              </div>

              <div className="data-surface rounded-panel p-5 sm:p-6">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                  <Scale className="size-4" aria-hidden />
                  Как читать индекс
                </p>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Диапазон помогает заметить завышение или подозрительно низкую цену до звонка. Финальная смета зависит от площади, материала, срочности, выезда и того, что мастер увидит на месте.
                </p>
                <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-control bg-muted/70 p-3">
                    <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">услуг</dt>
                    <dd className="font-data text-xl font-bold text-foreground">{stats.categoryCount}</dd>
                  </div>
                  <div className="rounded-control bg-muted/70 p-3">
                    <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">задач</dt>
                    <dd className="font-data text-xl font-bold text-foreground">{stats.solutionCount}</dd>
                  </div>
                  <div className="rounded-control bg-muted/70 p-3">
                    <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">города</dt>
                    <dd className="font-data text-xl font-bold text-foreground">{stats.cityCount}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section id="service-prices" aria-labelledby="service-prices-title" className="container scroll-mt-24 py-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Базовые услуги</p>
              <h2 id="service-prices-title" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                Цены по шести направлениям клининга
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Диапазоны стартового уровня: простой объект, стандартный объём и обычные сроки. Аварийные и сложные работы смотрите в детальных задачах ниже.
              </p>
            </div>
            <Link href="/rating/methodology" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
              Как проверяем компании
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categoryRows.map((row) => (
              <article key={row.category.id} className="data-surface flex h-full flex-col rounded-panel p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-data text-[11px] font-bold uppercase tracking-[0.12em] text-teal">Базовая услуга</p>
                    <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.02em] text-foreground">{row.category.name}</h3>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime/25 text-ink">
                    <WalletCards className="size-5" aria-hidden />
                  </span>
                </div>
                <div className="mt-4 grid gap-2">
                  {row.marketPrices.map((point) => <PointLine key={`${row.category.id}-${point.countryCode}`} point={point} />)}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border/70 pt-4">
                  {row.marketPrices.map((point) => (
                    <Link
                      key={`${row.category.id}-${point.citySlug}`}
                      href={categoryLandingHref(point.citySlug, row.category.id)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-full border sm:min-h-9 border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-teal/40 hover:text-teal"
                    >
                      {point.cityName}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="price-factors" className="container pb-10 sm:pb-14">
          <div className="rounded-panel border border-border bg-card p-5 sm:p-8">
            <div className="max-w-2xl">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Почему цены различаются</p>
              <h2 id="price-factors" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                Четыре множителя любой сметы
              </h2>
            </div>
            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {PRICE_FACTORS.map((factor, index) => (
                <article key={factor.title} className="rounded-control border border-border bg-background p-4">
                  <p className="font-data text-xs font-bold text-teal">0{index + 1}</p>
                  <h3 className="mt-2 font-display text-lg font-bold text-foreground">{factor.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{factor.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="task-prices" className="container pb-10 sm:pb-14">
          <div className="max-w-3xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Конкретные задачи</p>
            <h2 id="task-prices" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Сколько стоит убрать пятно, запах или налёт
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Каждая строка ведёт в протокол: там есть домашний безопасный путь, запреты и признаки, когда профессионал обходится дешевле испорченной поверхности.
            </p>
            <nav aria-label="Категории задач с ценами" className="mt-6">
              <ul className="flex flex-wrap gap-2">
                {visibleGroups.map((group) => (
                  <li key={`nav-${group.key}`}>
                    <a
                      href={`#price-group-${group.key}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-teal/40 hover:text-teal sm:min-h-9"
                    >
                      {group.title}
                      <span className="font-data text-[10px] text-muted-foreground">{group.rows.length}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="mt-8 space-y-10">
            {visibleGroups.map((group) => (
              <section key={group.key} aria-labelledby={`price-group-${group.key}`} className="[content-visibility:auto] [contain-intrinsic-size:auto_900px]">
                <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
                  <h3 id={`price-group-${group.key}`} className="scroll-mt-24 font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
                    {group.title}
                  </h3>
                  <span className="font-data text-xs font-semibold text-muted-foreground">{group.rows.length}</span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {group.rows.map((row) => (
                    <article key={row.solution.id} className="data-surface rounded-panel p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <Link href={`/solutions/${row.solution.slug}`} className="group inline-flex max-w-full items-start gap-1.5">
                            <span className="font-display text-base font-bold leading-6 text-foreground group-hover:text-teal">
                              {row.solution.title}
                            </span>
                            <ArrowUpRight className="mt-1 size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal" aria-hidden />
                          </Link>
                          <p className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold text-muted-foreground">
                            <span className="rounded-full bg-muted px-2 py-0.5">{SURFACE_LABELS[row.solution.surface]}</span>
                            <span className="rounded-full bg-muted px-2 py-0.5">{PROBLEM_TYPE_LABELS[row.solution.problemType]}</span>
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {row.marketPrices.map((point) => <PointLine key={`${row.solution.id}-${point.countryCode}`} point={point} />)}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>

        <section id="compare-quotes" aria-labelledby="compare-quotes-title" className="container scroll-mt-24 pb-10 sm:pb-14">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-panel border border-teal/25 bg-teal/8 p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <ClipboardCheck className="size-4" aria-hidden />
                Перед звонком
              </p>
              <h2 id="compare-quotes-title" className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Как сравнить две сметы честно
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-muted-foreground">
                {COMPARISON_RULES.map((rule) => (
                  <li key={rule} className="flex gap-3">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/rating" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-ink-foreground">
                  Открыть рейтинг
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/assistant" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground">
                  Разобрать мою задачу
                </Link>
              </div>
            </div>

            <div className="data-surface rounded-panel p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <ShieldCheck className="size-4" aria-hidden />
                Метод и границы
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Почему это ориентир, а не обещание цены
              </h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                ChistoLab не продаёт уборку и не является стороной договора. Диапазоны редакционно нормализованы по ценовым ориентирам и карточкам компаний в базе платформы, приведены к понятной единице измерения и обновляются вместе с редакционными данными. Это не аудированная рыночная выборка: они помогают задать правильные вопросы, но не заменяют осмотр, персональное предложение исполнителя и отдельную проверку первичного прайса.
              </p>
              <p className="mt-3 flex gap-2 text-sm leading-6 text-muted-foreground">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-star" aria-hidden />
                Если нашли устаревшую цифру, пришлите город, услугу и проверяемый прайс — редакция проверит и обновит диапазон.
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Машиночитаемый срез открыт в <Link href="/ceny/data.csv" className="font-semibold text-teal underline-offset-4 hover:underline">CSV</Link> по лицензии CC BY 4.0: при использовании указывайте ChistoLab и дату версии.
              </p>
              <a href={`mailto:${SITE_CONTACT_EMAIL}?subject=${encodeURIComponent("Правка цен ChistoLab")}`} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:border-teal/40 hover:text-teal">
                <Mail className="size-4" aria-hidden />
                {SITE_CONTACT_EMAIL}
              </a>
            </div>
          </div>
        </section>

        <section className="container pb-16 sm:pb-24">
          <div className="rounded-panel bg-ink p-7 text-ink-foreground sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime">
                  <Coins className="size-4" aria-hidden />
                  Цена безопасности
                </p>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                  Самая дорогая уборка — та, после которой пришлось менять поверхность
                </h2>
                <p className="mt-4 text-sm leading-6 text-ink-foreground/70 sm:text-base">
                  Перед оплатой проверьте материал, химию, опыт с похожим загрязнением и понятную границу результата. Честный мастер не обещает стопроцентное удаление любого пятна.
                </p>
              </div>
              <Link href="/rating" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-lime px-6 text-sm font-bold text-ink transition-transform hover:-translate-y-0.5">
                Выбрать проверенную компанию
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
