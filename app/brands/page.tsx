import Link from "next/link";
import { ArrowRight, Boxes } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AdPlacement } from "@/components/ads/AdPlacement";
import { BrandLeaderboard } from "@/components/brands/BrandLeaderboard";
import { ProductZoneShelf } from "@/components/home/ProductZoneShelf";
import { seedAffiliateProducts, seedProducts, seedSolutionProducts } from "@/db/seed-data";
import { getBrandsByScore, getPriceEstimates } from "@/lib/db/queries";
import { buildShelfProducts } from "@/lib/products/zone-shelf";
import { absoluteUrl } from "@/lib/site";
import { serializeJsonLd } from "@/lib/solutions/structured-data";

export default async function BrandsPage() {
  const [brands, estimates] = await Promise.all([getBrandsByScore(), getPriceEstimates()]);
  const shelf = buildShelfProducts(seedAffiliateProducts, seedProducts, seedSolutionProducts, brands);
  const verifiedLinks = brands.reduce((acc, b) => acc + b.metrics.verifiedCompanyCount, 0);
  const protocolLinks = brands.reduce((acc, b) => acc + b.metrics.recommendedCount + b.metrics.alternativeCount, 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Бренды техники и химии для клининга",
    url: absoluteUrl("/brands"),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: brands.map((brand, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/brands/${brand.slug}`),
        name: brand.name,
      })),
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main id="content" className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-12 sm:py-18">
            <Breadcrumbs items={[{ label: "Главная", href: "/" }, { label: "Бренды" }]} />
            <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-teal">
              <Boxes className="h-3.5 w-3.5" />
              Индекс доверия профи
            </span>
            <div className="mt-3 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="max-w-3xl font-display text-3xl font-bold tracking-[-0.04em] text-foreground sm:text-5xl">
                  Бренды, которыми реально работают профессионалы
                </h1>
                <p className="mt-4 max-w-2xl text-muted-foreground">
                  Не реклама, а данные: сколько верифицированных компаний используют бренд и в скольких протоколах он
                  рекомендован. Индекс нельзя купить — спонсорство помечается отдельно.
                </p>
              </div>
              <dl className="grid shrink-0 grid-cols-3 gap-6 text-sm">
                <Stat value={brands.length} label="брендов в индексе" />
                <Stat value={verifiedLinks} label="подтверждённых связей" />
                <Stat value={protocolLinks} label="упоминаний в протоколах" />
              </dl>
            </div>
          </div>
        </section>

        <section className="container py-10 sm:py-14">
          <BrandLeaderboard brands={brands} />
          <AdPlacement placement="products.sponsored_slot" context={{}} placeholder={false} className="mt-8" />
        </section>

        {/* Витрина средств и техники по зонам дома — переехала с главной */}
        <ProductZoneShelf products={shelf} estimates={estimates} />

        <section className="container pb-16 sm:pb-24">
          <div className="grid grid-cols-1 gap-6 rounded-panel bg-ink p-8 text-ink-foreground sm:p-12 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-teal">Брендам</span>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] sm:text-4xl">
                Место в индексе не продаётся. Его зарабатывают компании, которые на вас работают.
              </h2>
              <p className="mt-4 text-sm leading-6 text-ink-foreground/75">
                Подтвердите связи с компаниями, добавьте продукты в протоколы и поднимайтесь в лидерборде открыто.
              </p>
            </div>
            <Link
              href="/for-brands"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-teal px-6 text-sm font-semibold text-teal-foreground transition-transform hover:-translate-y-0.5"
            >
              Как попасть в индекс
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-data text-3xl font-medium text-foreground">{value}</dd>
    </div>
  );
}
