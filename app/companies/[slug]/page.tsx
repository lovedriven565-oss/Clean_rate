import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, ExternalLink, MapPin, Navigation, ShieldCheck, Star } from "lucide-react";
import { CompanyAvatar } from "@/components/CompanyAvatar";
import { CompanyContactActions } from "@/components/CompanyContactActions";
import { toCompanyContactInfo } from "@/lib/companies/contact";
import { CompanyEquipmentTags } from "@/components/CompanyEquipmentTags";
import { RatingSourceLink } from "@/components/RatingSourceLink";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShareButton } from "@/components/ShareButton";
import { StickyCallBar } from "@/components/StickyCallBar";
import { Badge } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getAllBrands, getAllCategories, getAllSolutions, getCompanyBySlug, getCompanySlugs } from "@/lib/db/queries";
import { calculateOrganicScore, hasPublishedRating } from "@/lib/rating";
import { formatCompanyPriceFrom, formatNumber, formatRating } from "@/lib/format";
import { getCityByName, getMarketByCity } from "@/lib/markets";
import { categoryLandingHref } from "@/lib/categories";
import { companyCategoryHref } from "@/lib/companies/navigation";
import { partnerClaimHref } from "@/lib/partners";
import { buildCompanyProfileInsights, selectRelatedSolutionsForCompany } from "@/lib/companies/profile-insights";
import { absoluteUrl, pageAlternates, pageSocialMeta, SITE_NAME } from "@/lib/site";

function companyMetaDescription(description: string, maxLength = 155): string {
  const normalized = description.replace(/\s+/g, " ").trim();
  const sentenceEnd = normalized.search(/[.!?](?=\s+[A-ZА-Я0-9«])/);
  const firstSentence = sentenceEnd >= 0 ? normalized.slice(0, sentenceEnd + 1) : normalized;
  const base = firstSentence.length >= 80 ? firstSentence : normalized;
  if (base.length <= maxLength) return base;
  const cut = base.slice(0, maxLength - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export async function generateStaticParams() {
  const slugs = await getCompanySlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) return {};
  const title = `${company.name} — услуги, контакты и рейтинг`;
  const description = companyMetaDescription(company.description);
  // Рынок города закрыт (например, Алматы до запуска KZ): профиль доступен по прямой
  // ссылке, но не индексируется и не входит в sitemap — иначе тонкие страницы
  // закрытого рынка размывают краул-бюджет.
  const marketEnabled = getMarketByCity(company.city).enabled;
  return {
    title,
    description,
    alternates: pageAlternates(`/companies/${company.slug}`),
    ...pageSocialMeta(`/companies/${company.slug}`, title, description, "website", { includeFallbackImage: false }),
    // undefined-ключ robots затирал бы дефолт layout («index, follow»), поэтому
    // ключ добавляем только когда рынок закрыт.
    ...(marketEnabled ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) notFound();

  const [allBrands, allCategories, allSolutions] = await Promise.all([getAllBrands(), getAllCategories(), getAllSolutions()]);

  const fullAddress = company.address ? `${company.city}, ${company.address}` : company.city;
  const organicScore = calculateOrganicScore(company);
  const publishedRating = hasPublishedRating(company);
  const companyCategories = company.categories
    .map((id) => allCategories.find((category) => category.id === id))
    .filter((category): category is (typeof allCategories)[number] => Boolean(category));
  const companyBrands = (company.equipment ?? [])
    .map((id) => allBrands.find((brand) => brand.id === id))
    .filter((brand): brand is (typeof allBrands)[number] => Boolean(brand));
  const profileInsights = buildCompanyProfileInsights(company);
  const relatedSolutions = selectRelatedSolutionsForCompany(company, allSolutions);
  // aggregateRating намеренно не размечается: оценка взята из Google/Яндекса, а правила Google
  // запрещают разметку отзывов, собранных на сторонних сайтах. Вернуть — когда появятся свои отзывы.
  const companyCity = getCityByName(company.city);
  const companyMarketEnabled = getMarketByCity(company.city).enabled;
  const linkableCompanyCity = companyMarketEnabled ? companyCity : undefined;
  const sameAs = [...new Set([company.websiteUrl, company.ratingSourceUrl].filter((url): url is string => Boolean(url)))];
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        // LocalBusiness без реального адреса размечать нельзя: Google считает адрес
        // обязательной частью local-business entity. Пока адрес не подтверждён,
        // остаётся честная Organization-разметка без имитации локального офиса.
        "@type": company.address ? "LocalBusiness" : "Organization",
        name: company.name,
        description: company.description,
        url: absoluteUrl(`/companies/${company.slug}`),
        sameAs: sameAs.length > 0 ? sameAs : undefined,
        address: company.address
          ? { "@type": "PostalAddress", addressLocality: company.city, streetAddress: company.address }
          : undefined,
        areaServed: { "@type": "City", name: company.city },
        telephone: company.phone,
        priceRange:
          company.address && company.priceFrom !== undefined
            ? `от ${company.priceFrom}${company.priceUnit ? ` за ${company.priceUnit}` : ""}`
            : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Рейтинг компаний", item: absoluteUrl("/rating") },
          ...(linkableCompanyCity
            ? [{ "@type": "ListItem", position: 3, name: linkableCompanyCity.city.name, item: absoluteUrl(`/${linkableCompanyCity.city.slug}`) }]
            : []),
          { "@type": "ListItem", position: linkableCompanyCity ? 4 : 3, name: company.name, item: absoluteUrl(`/companies/${company.slug}`) },
        ],
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main id="content" className="flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-9 sm:py-18">
            <Breadcrumbs
              items={[
                { label: "Главная", href: "/" },
                { label: "Рейтинг компаний", href: "/rating" },
                ...(linkableCompanyCity ? [{ label: linkableCompanyCity.city.name, href: `/${linkableCompanyCity.city.slug}` }] : []),
                { label: company.name },
              ]}
            />
            <Link href="/rating" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal">
              <ArrowLeft className="h-4 w-4" />
              Все компании
            </Link>
            <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_300px] lg:items-end">
              <div>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <CompanyAvatar id={company.id} name={company.name} size="xl" className="h-28 w-28 rounded-panel" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {company.verified && <StatusBadge variant="verified" size="md" label="Профиль проверен" />}
                      {company.promoted && <StatusBadge variant="sponsor" size="md" />}
                    </div>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-[-0.04em] text-foreground sm:text-6xl">
                      {company.name}
                    </h1>
                    <span className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 text-teal" />
                      {fullAddress}
                      <a
                        href={`https://${getMarketByCity(company.city).mapsHost}/maps/?text=${encodeURIComponent(fullAddress)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Маршрут
                      </a>
                    </span>
                  </div>
                </div>
                <p className="mt-7 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">{company.description}</p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <CompanyContactActions company={toCompanyContactInfo(company)} placement="company.profile" />
                  <ShareButton url={`/companies/${company.slug}`} title={`${company.name} — ${company.city}`} />
                </div>
              </div>

              <aside className="data-surface rounded-panel p-6">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-teal">Органический балл</span>
                <div className="mt-3 flex items-end gap-2">
                  <strong className="font-data text-5xl font-medium text-foreground">{organicScore ?? "—"}</strong>
                  {organicScore !== null && <span className="pb-1.5 text-sm text-muted-foreground">из 100</span>}
                </div>
                {publishedRating ? (
                  <div className="mt-4 flex items-center gap-2 text-sm">
                    <Star className="h-4 w-4 fill-star text-star" />
                    <strong>{formatRating(company.baseRating)}</strong>
                    <span className="text-muted-foreground">· {formatNumber(company.reviewCount)} отзывов</span>
                  </div>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">Оценка появится после публикации проверяемого источника отзывов.</p>
                )}
                <div className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">
                  Источник: <RatingSourceLink company={company} className="font-semibold" />
                </div>
                <Link href="/rating/methodology" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-teal">
                  Методология
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </aside>
            </div>
          </div>
        </section>

        <section className="container grid grid-cols-1 gap-6 py-14 lg:grid-cols-[1fr_340px] lg:py-20">
          <div className="min-w-0 space-y-6">
            <article className="data-surface rounded-panel p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-control bg-teal/10 text-teal"><BriefcaseBusiness className="h-5 w-5" /></span>
                <h2 className="font-display text-2xl font-bold text-foreground">Услуги и специализация</h2>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {companyCategories.map((category) => {
                  return (
                    <Link
                      key={category.id}
                      href={companyCategoryHref(linkableCompanyCity?.city.slug, category.id, companyMarketEnabled)}
                    >
                      <Badge className="px-3 py-1.5 text-xs text-foreground hover:border-teal/30">{category.name}</Badge>
                    </Link>
                  );
                })}
              </div>
              {company.tags.length > 0 && (
                <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {company.tags.map((tag) => (
                    <li key={tag} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                      {tag}
                    </li>
                  ))}
                </ul>
              )}
              {(company.guarantees ?? []).length > 0 && (
                <div className="mt-7 border-t border-border/70 pt-6">
                  <h3 className="font-display text-lg font-bold text-foreground">Договорные условия</h3>
                  <ul className="mt-3 grid gap-2.5">
                    {(company.guarantees ?? []).map((guarantee) => (
                      <li key={guarantee} className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
                        <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-teal" aria-hidden />
                        {guarantee}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>

            <article className="data-surface rounded-panel p-7 sm:p-9">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-control bg-teal/10 text-teal">
                  <ShieldCheck className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-teal">Прозрачность данных</span>
                  <h2 className="font-display text-2xl font-bold text-foreground">Что проверить перед заказом</h2>
                </div>
              </div>
              <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">
                Профиль показывает только те сигналы, которые реально есть в данных платформы. Отсутствие сигнала —
                не недостаток компании, а вопрос, который лучше задать до выезда мастера.
              </p>
              <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-foreground">Что уже видно в профиле</h3>
                  {profileInsights.visibleFacts.length > 0 ? (
                    <ul className="mt-4 space-y-3">
                      {profileInsights.visibleFacts.map((fact) => (
                        <li key={fact} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-teal" aria-hidden />
                          {fact}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                      Подтверждающих сигналов пока мало — сверьте контакты, отзывы и условия напрямую с компанией.
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-foreground">Что уточнить у компании</h3>
                  <ul className="mt-4 space-y-3">
                    {profileInsights.clarificationQuestions.map((question) => (
                      <li key={question} className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" aria-hidden />
                        {question}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              {profileInsights.acceptanceChecks.length > 0 && (
                <div className="mt-7 border-t border-border/70 pt-6">
                  <h3 className="font-display text-lg font-bold text-foreground">Контроль результата</h3>
                  <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {profileInsights.acceptanceChecks.map((check) => (
                      <li key={check} className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-teal" aria-hidden />
                        {check}
                      </li>
                    ))}
                  </ul>
                  {linkableCompanyCity && companyCategories[0] && (
                    <Link
                      href={categoryLandingHref(linkableCompanyCity.city.slug, companyCategories[0].id)}
                      className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal hover:underline"
                    >
                      Полный гид по услуге в городе {linkableCompanyCity.city.name}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  )}
                </div>
              )}
            </article>

            {relatedSolutions.length > 0 && (
              <article className="data-surface rounded-panel p-7 sm:p-9">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-teal">Подготовка к звонку</span>
                <h2 className="mt-2 font-display text-2xl font-bold text-foreground">Как точнее описать задачу</h2>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
                  Сверьте свою ситуацию с проверенным протоколом: так проще назвать компании тип загрязнения,
                  материал поверхности и ограничения по химии до начала работ.
                </p>
                <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {relatedSolutions.map((solution) => (
                    <li key={solution.id}>
                      <Link
                        href={`/solutions/${solution.slug}`}
                        className="group flex h-full min-h-11 flex-col justify-between gap-3 rounded-control border border-border bg-card/60 p-4 transition-colors hover:border-teal/35"
                      >
                        <span className="font-display text-base font-bold leading-6 text-foreground group-hover:text-teal">
                          {solution.title}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal">
                          Открыть протокол
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            )}

            <article className="data-surface rounded-panel p-7 sm:p-9">
              <h2 className="font-display text-2xl font-bold text-foreground">Техника и профессиональные решения</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Связи публикуются только как данные профиля и требуют подтверждения представителем компании.
              </p>
              <div className="mt-6">
                {companyBrands.length > 0 ? (
                  <CompanyEquipmentTags brands={companyBrands} />
                ) : (
                  <p className="text-sm text-muted-foreground">Используемые бренды пока не указаны.</p>
                )}
              </div>
            </article>

            {company.recentReview && publishedRating && (
              <article className="data-surface rounded-panel p-7 sm:p-9">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-teal">Отзыв в профиле</span>
                <blockquote className="mt-4 font-display text-xl leading-8 text-foreground">“{company.recentReview.text}”</blockquote>
                <p className="mt-5 text-sm font-semibold text-muted-foreground">{company.recentReview.author}</p>
              </article>
            )}
          </div>

          <aside className="min-w-0 space-y-5">
            <div className="data-surface rounded-panel p-6">
              <h2 className="font-display text-lg font-bold text-foreground">Основные условия</h2>
              <dl className="mt-5 space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
                  <dt className="text-muted-foreground">Стоимость</dt>
                  <dd className="font-data font-semibold text-foreground">
                    {company.priceFrom !== undefined ? `от ${formatCompanyPriceFrom(company.priceFrom, company)}` : "По запросу"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
                  <dt className="text-muted-foreground">Опыт</dt>
                  <dd className="font-data font-semibold text-foreground">{company.experienceYears ? `${company.experienceYears} лет` : "Не указан"}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Категорий</dt>
                  <dd className="font-data font-semibold text-foreground">{company.categories.length}</dd>
                </div>
              </dl>
            </div>

            <div className="linear-beam data-surface rounded-panel p-6">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Для владельца бизнеса
              </span>
              <h2 className="mt-4 font-display text-xl font-bold tracking-[-0.02em] text-foreground">
                Представляете «{company.name}»?
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Подтвердите профиль, исправьте данные и добавьте доказательства компетенций. Форма заполнится за вас.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <Link
                  href={partnerClaimHref(company, "base")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  <Check className="h-4 w-4" aria-hidden />
                  Подтвердить профиль бесплатно
                </Link>
                <Link
                  href={partnerClaimHref(company, "pro")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-center text-sm font-semibold text-foreground transition-colors hover:border-teal/40"
                >
                  <BriefcaseBusiness className="h-4 w-4 shrink-0 text-teal" aria-hidden />
                  Занять PRO-слот в г. {company.city}
                </Link>
              </div>
            </div>

            {company.verified && (
              <div className="data-surface rounded-panel p-6">
                <h2 className="font-display text-lg font-bold text-foreground">Бейдж для сайта</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Покажите проверенный профиль — бейдж обновляется автоматически.
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/badge/${company.slug}`}
                  alt={`Бейдж «${company.name}» в ${SITE_NAME}`}
                  width={300}
                  height={72}
                  className="mt-4"
                />
                <pre className="mt-4 overflow-x-auto rounded-control bg-muted/60 p-3 text-[11px] leading-5 text-muted-foreground">{`<a href="${absoluteUrl(`/companies/${company.slug}`)}"><img src="${absoluteUrl(`/badge/${company.slug}`)}" alt="${company.name} — профиль проверен" width="300" height="72"></a>`}</pre>
              </div>
            )}
          </aside>
        </section>
      </main>
      <Footer />
      <StickyCallBar
        label={company.name}
        phone={company.phone}
        telegramUrl={company.telegramUrl}
        companyId={company.id}
        categoryId={company.categories[0]}
        showAfter={320}
        placement="company.sticky_bar"
      />
    </div>
  );
}
