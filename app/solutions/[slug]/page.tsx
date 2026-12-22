import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShareButton } from "@/components/ShareButton";
import { AdPlacement } from "@/components/ads/AdPlacement";
import { DiyPanel } from "@/components/solution/DiyPanel";
import { ProPanel } from "@/components/solution/ProPanel";
import { SolutionCard } from "@/components/solution/SolutionCard";
import { SolutionAnswerPanel } from "@/components/solution/SolutionAnswerPanel";
import { UsefulnessFeedback } from "@/components/feedback/UsefulnessFeedback";
import {
  getAllBrands,
  getAllCompanies,
  getAllSolutions,
  getPriceEstimates,
  getSolutionBySlug,
  getSolutionSlugs,
} from "@/lib/db/queries";
import { solutionCoverWebp } from "@/lib/solutions/covers";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";
import {
  AUDIENCE_LABELS,
  PROBLEM_TYPE_LABELS,
  SEVERITY_LABELS,
  SURFACE_LABELS,
  relatedSolutions,
  solutionMetaTitle,
} from "@/lib/solutions/meta";
import { buildSolutionFaq, buildSolutionJsonLd, serializeJsonLd } from "@/lib/solutions/structured-data";
import { buildProCompanies } from "@/lib/solutions/diagnostic";
import { ENABLED_MARKETS } from "@/lib/markets";
import type { Company, Solution } from "@/lib/types";
import { toCompanyTrustContact, type CompanyTrustContact } from "@/lib/companies/contact";
import { SOLUTION_METHODOLOGY_URL, SOLUTION_SOURCE_LABELS } from "@/lib/solutions/editorial";
import { solutionAnswerMetaDescription } from "@/lib/solutions/answer-engine";
import { editorialCollectionsForSolution } from "@/lib/solutions/editorial-collections";
import { editorialPath, getEditorialArticlesForSolution } from "@/lib/editorial";

function toProCompany(c: Company): CompanyTrustContact {
  return toCompanyTrustContact(c);
}

function editorialDateLabel(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(/\.$/, "");
}

/** ProPanel и DIY-эскалации достаточно лидеров каждого открытого рынка; полная база компаний не сериализуется в RSC-пayload дважды. */
function proCompanyCandidates(companies: Company[], solution: Parameters<typeof buildProCompanies>[1]): CompanyTrustContact[] {
  const byId = new Map<string, CompanyTrustContact>();
  for (const market of ENABLED_MARKETS) {
    const { sponsor, organic } = buildProCompanies(companies, solution, {
      cities: market.cities.map((city) => city.name),
      countryCode: market.countryCode,
      limit: 5,
    });
    for (const company of [sponsor, ...organic]) {
      if (company) byId.set(company.id, toProCompany(company));
    }
  }
  return [...byId.values()];
}


function toProPanelSolution(solution: Solution): Solution {
  return {
    ...solution,
    diySteps: [],
    warnings: [],
    searchKeywords: [],
    recommendedProducts: [],
    videoUrl: undefined,
    reviewedBy: undefined,
    sources: undefined,
  };
}

export async function generateStaticParams() {
  const slugs = await getSolutionSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const solution = await getSolutionBySlug(slug);
  if (!solution) return {};
  const title = solutionMetaTitle(solution);
  const description = solutionAnswerMetaDescription(solution);
  return {
    title,
    description,
    alternates: pageAlternates(`/solutions/${solution.slug}`),
    ...pageSocialMeta(`/solutions/${solution.slug}`, title, description, "article", { includeFallbackImage: false }),
  };
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const solution = await getSolutionBySlug(slug);
  if (!solution) notFound();

  const [allSolutions, companies, brands, estimates] = await Promise.all([
    getAllSolutions(),
    getAllCompanies(),
    getAllBrands(),
    getPriceEstimates({ solutionId: solution.id }),
  ]);

  const related = relatedSolutions(solution, allSolutions);
  const editorialCollections = editorialCollectionsForSolution(solution.slug);
  const editorialGuides = getEditorialArticlesForSolution(solution.slug).map((article) => ({
    href: editorialPath(article),
    label: article.title,
    description: article.teaser,
  }));
  const editorialLinks = [...editorialCollections, ...editorialGuides];
  const faq = buildSolutionFaq(solution, estimates);
  const url = absoluteUrl(`/solutions/${solution.slug}`);
  const adContext = { solutionSlug: solution.slug, surface: solution.surface, categoryId: solution.relatedCategory ?? undefined };
  const proCompanies = proCompanyCandidates(companies, solution);
  const proPanelSolution = toProPanelSolution(solution);
  const publishedLabel = solution.datePublished ? editorialDateLabel(solution.datePublished) : undefined;
  const modifiedLabel = solution.dateModified && solution.dateModified.slice(0, 10) !== solution.datePublished?.slice(0, 10)
    ? editorialDateLabel(solution.dateModified)
    : undefined;
  const jsonLd = buildSolutionJsonLd(solution, url, faq, [
    { name: "Главная", url: absoluteUrl("/") },
    { name: "Решения", url: absoluteUrl("/solutions") },
    { name: solution.title, url },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main id="content" className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

        {/* Hero */}
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-10 sm:py-16">
            <Breadcrumbs
              items={[
                { label: "Главная", href: "/" },
                { label: "Решения", href: "/solutions" },
                { label: PROBLEM_TYPE_LABELS[solution.problemType], href: `/solutions?type=${solution.problemType}` },
                { label: solution.title },
              ]}
            />

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-full bg-teal/10 px-2.5 py-1 text-teal">{SURFACE_LABELS[solution.surface]}</span>
                  {solution.material && <span className="rounded-full bg-card/80 px-2.5 py-1 text-muted-foreground">{solution.material}</span>}
                  <span className="rounded-full bg-card/80 px-2.5 py-1 text-muted-foreground">{SEVERITY_LABELS[solution.severity]}</span>
                  <span className="rounded-full bg-card/80 px-2.5 py-1 text-muted-foreground">{AUDIENCE_LABELS[solution.audience]}</span>
                </div>

                <h1 className="mt-5 max-w-3xl font-display text-3xl font-bold leading-[1.08] tracking-[-0.04em] text-foreground sm:text-5xl">
                  {solution.title}
                </h1>

                <SolutionAnswerPanel solution={solution} />
              </div>

              {/* Тематическая обложка ниже прямого ответа: визуальный контекст без ложного статуса «испытания». */}
              <div className="data-surface relative order-3 min-h-[240px] overflow-hidden rounded-panel sm:min-h-[300px] lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:min-h-full">
                {/* Тематическая обложка протокола — иллюстрация, не «доказательство результата» */}
                {/* eslint-disable-next-line @next/next/no-img-element -- статичный webp обходится без холодного on-demand optimizer и весит ~20КБ вместо исходных 200КБ */}
                <img
                  src={solutionCoverWebp(solution)}
                  srcSet={`${solutionCoverWebp(solution)} 640w, ${solutionCoverWebp(solution).replace("-640.webp", "-1280.webp")} 1280w`}
                  sizes="(min-width: 1024px) 40vw, 350px"
                  alt={`Тематическая иллюстрация: ${solution.title.toLowerCase()}`}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/65 to-transparent" />
                <p className="absolute bottom-3 left-3 rounded-full bg-ink/70 px-3 py-1.5 font-data text-[10px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-sm">
                  Предметная иллюстрация · точные шаги в тексте
                </p>
              </div>

              <div className="min-w-0 order-2 lg:order-none lg:col-start-1">
                <ShareButton url={url} title={solution.title} text={`${solution.title}: протокол «два пути»`} />
              </div>
            </div>
          </div>
        </section>

        {/* Two paths */}
        <section className="container py-10 sm:py-14 [content-visibility:auto] [contain-intrinsic-size:auto_1600px]">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
            <DiyPanel
              solution={solution}
              brands={brands}
              estimates={estimates}
              companies={proCompanies}
              dealerSlot={
                <AdPlacement
                  placement="dealer.local_partner"
                  context={adContext}
                  placeholder={false}
                  className="mt-4"
                />
              }
            />
            <div className="lg:sticky lg:top-24">
              <ProPanel solution={proPanelSolution} companies={proCompanies} estimates={estimates} />
            </div>
          </div>

          <UsefulnessFeedback
            entityId={`/solutions/${solution.slug}`}
            placement="solution.protocol"
            solutionId={solution.slug}
            title="Протокол был полезен?"
            className="mt-6"
          />

          <div className="mt-6 flex items-center gap-2.5 rounded-control border border-border/70 bg-muted/30 px-4 py-3 text-xs leading-5 text-muted-foreground">
            <ShieldAlert className="h-4 w-4 shrink-0 text-star" aria-hidden />
            <p>
              Реакция конкретной обивки или покрытия может отличаться: тестируйте средство на незаметном участке. Если сомневаетесь — выберите вызов мастера.
            </p>
          </div>

          {/* E-E-A-T: авторство, дата актуализации и источники протокола */}
          <div className="mt-4 rounded-control border border-border/70 bg-card px-4 py-3 text-xs leading-5 text-muted-foreground">
            <p>
              {solution.reviewedBy ? `Проверено: ${solution.reviewedBy}.` : "Проверено редакцией ChistoLab."}
              {publishedLabel && ` Опубликовано ${publishedLabel}.`}
              {modifiedLabel && ` Актуализировано ${modifiedLabel}.`}
            </p>
            {solution.sources && solution.sources.length > 0 && (
              <div className="mt-1.5">
                <span className="font-semibold text-foreground">Источники:</span>
                <ul className="mt-1 space-y-1">
                  {solution.sources.map((source) => {
                    const label = SOLUTION_SOURCE_LABELS[source] ?? source.replace(/^https?:\/\//, "").split("/")[0];
                    const isUrl = /^https?:\/\//.test(source);
                    return (
                      <li key={source}>
                        {source === SOLUTION_METHODOLOGY_URL ? (
                          <Link href="/solutions/methodology" className="text-teal underline-offset-2 hover:underline">
                            {label}
                          </Link>
                        ) : isUrl ? (
                          <a href={source} target="_blank" rel="noopener noreferrer" className="text-teal underline-offset-2 hover:underline">
                            {label}
                          </a>
                        ) : (
                          <span>{source}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Спонсорский состав — строго после независимого протокола; рендерится на сервере (CLS=0).
              Показываем только активную кампанию, без заглушек в потребительской части. */}
          <AdPlacement placement="solution.sponsored_product" context={adContext} placeholder={false} className="mt-6" />
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-32 border-y border-border bg-muted/35 py-14 sm:py-20 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
          <div className="container grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <span className="text-sm font-semibold text-teal">Частые вопросы</span>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Коротко о главном
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Ответы собраны из протокола выше, без маркетинга и невыполнимых обещаний.
              </p>
            </div>
            <div className="divide-y divide-border data-surface rounded-panel">
              {faq.map((item) => (
                <details key={item.question} className="group px-5 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pb-5 text-sm leading-6 text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section id="related" className="container scroll-mt-32 py-14 sm:py-20">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <span className="text-sm font-semibold text-teal">Похожие задачи</span>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                  Ещё решения
                </h2>
              </div>
              <Link href="/solutions" className="text-sm font-semibold text-teal">
                Все решения
              </Link>
            </div>
            {editorialLinks.length > 0 && (
              <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {editorialLinks.map((collection) => (
                  <Link
                    key={collection.href}
                    href={collection.href}
                    className="rounded-control border border-teal/20 bg-teal/[0.055] p-4 transition-colors hover:border-teal/40 hover:bg-teal/[0.085]"
                  >
                    <span className="block text-sm font-bold text-foreground">{collection.label}</span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">{collection.description}</span>
                  </Link>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <SolutionCard key={item.id} solution={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
