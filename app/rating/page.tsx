import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { RatingContent } from "@/components/RatingContent";
import { getEligibleAdsForCategories } from "@/lib/ads/queries";
import { getAllCategories, getAllCompanies } from "@/lib/db/queries";
import { ENABLED_MARKETS, openCities } from "@/lib/markets";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Рейтинг клининговых компаний: цены и контакты";
const description =
  "Клининговые компании с открытым источником рейтинга, ценами и прямыми контактами. Уборка квартир и офисов, химчистка мебели, окна, ремонт.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/rating"),
  ...pageSocialMeta("/rating", title, description),
};

export default async function RatingPage() {
  const [companies, categories] = await Promise.all([getAllCompanies(), getAllCategories()]);

  // Категория выбирается на клиенте, поэтому партнёры категорий резолвятся на сервере пакетом:
  // клиент лишь выбирает карточку по активной категории — без fetch и без сдвига вёрстки.
  const categoryAds = await getEligibleAdsForCategories(
    "rating.category_partner",
    categories.map((c) => c.id)
  );

  // ItemList каталога: органический порядок как в рейтинге, без спонсорской полки.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Рейтинг клининговых компаний",
    itemListElement: companies.slice(0, 50).map((company, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(`/companies/${company.slug}`),
      name: company.name,
    })),
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <main id="content" className="flex-1">
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-8 sm:py-18">
            <Breadcrumbs items={[{ label: "Главная", href: "/" }, { label: "Рейтинг компаний" }]} />
            <span className="mt-3 block text-xs font-bold uppercase tracking-[0.2em] text-teal">Открытая методология</span>
            <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="max-w-3xl font-display text-3xl font-bold tracking-[-0.04em] text-foreground sm:text-5xl">
                  Рейтинг клининговых компаний
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
                  Органическая оценка не зависит от оплаты. Источник рейтинга и коммерческая маркировка показываются отдельно.
                </p>
              </div>
              <Link href="/rating/methodology" prefetch={false} className="inline-flex shrink-0 items-center justify-center rounded-full border border-teal/25 bg-card/80 px-5 py-2.5 text-sm font-semibold text-teal hover:bg-teal/5">
                Как рассчитывается рейтинг
              </Link>
            </div>
            <nav aria-label="Рейтинги по городам" className="mt-5 grid grid-cols-2 gap-2 sm:mt-8 sm:flex sm:flex-wrap">
              {ENABLED_MARKETS.flatMap((m) =>
                openCities(m).map((city) => (
                  <Link
                    key={city.slug}
                    href={`/${city.slug}`}
                    prefetch={false}
                    className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-card/80 px-2.5 text-[13px] font-semibold text-foreground transition-colors hover:border-teal/40 sm:min-h-11 sm:px-4 sm:text-sm"
                  >
                    Компании в {city.nameIn}
                  </Link>
                ))
              )}
            </nav>
          </div>
        </section>
        <RatingContent companies={companies} categories={categories} categoryAds={categoryAds} />
      </main>
      <Footer />
    </div>
  );
}
