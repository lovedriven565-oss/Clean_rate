"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { CompanyTable } from "@/components/CompanyTable";
import { RatingToolbar, type SortKey } from "@/components/RatingToolbar";
import { RatingEmptyState } from "@/components/RatingEmptyState";
import { useRegion } from "@/components/providers/RegionProvider";
import { calculateOrganicScore, calculateRelevanceScore, splitSponsors } from "@/lib/rating";
import { formatMarketCurrency } from "@/lib/format";
import { type Market } from "@/lib/markets";
import type { Category, CategoryId, Company, EligibleAd } from "@/lib/types";

/** Строит 3-4 порога цены из реальных данных рынка, чтобы не хардкодить суммы в валютах */
function buildPriceThresholds(companies: Company[], market: Market): { value: number; label: string }[] {
  const prices = companies.map((c) => c.priceFrom).filter((p): p is number => p !== undefined).sort((a, b) => a - b);
  if (prices.length < 2) return [];
  const max = prices[prices.length - 1];
  const rawSteps = [0.25, 0.5, 0.75, 1].map((fraction) => max * fraction);
  const rounded = Array.from(new Set(rawSteps.map((v) => Math.ceil(v / 5) * 5 || Math.ceil(v))));
  return rounded.map((value) => ({ value, label: `до ${formatMarketCurrency(value, market)}` }));
}

interface RatingContentProps {
  companies: Company[];
  categories: Category[];
  /** Партнёры категорий, одобренные сервером (Eligibility Gate); null — слот схлопывается */
  categoryAds?: Record<string, EligibleAd | null>;
}

const SORT_KEYS: SortKey[] = ["relevance", "rating", "reviews", "price", "experience"];

// Партнёрский креатив нужен только после выбора категории; не входит в первичный бандл рейтинга.
const LazyAdCreative = dynamic(() => import("@/components/ads/AdCreative").then((module) => module.AdCreative), { ssr: false });

function RatingView({ companies, categories, categoryAds }: RatingContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { market } = useRegion();

  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryId | "all">("all");
  const [activeCity, setActiveCity] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("relevance");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [priceMax, setPriceMax] = useState<number | "all">("all");

  // Начальные фильтры читаем после монтирования, а не через useSearchParams:
  // иначе весь каталог дважды рендерится в Suspense fallback и снова при гидратации.
  useEffect(() => {
    const id = globalThis.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const categoryParam = params.get("category");
      const sortParam = params.get("sort");
      const cityParam = params.get("city");
      const queryParam = params.get("q");
      if (queryParam) setQuery(queryParam);
      if (categoryParam && categories.some((category) => category.id === categoryParam)) {
        setActiveCategory(categoryParam as CategoryId);
      }
      if (cityParam) setActiveCity(cityParam);
      if (sortParam && SORT_KEYS.includes(sortParam as SortKey)) setSortKey(sortParam as SortKey);
      if (params.get("verified") === "1") setVerifiedOnly(true);
    }, 0);
    return () => globalThis.clearTimeout(id);
  }, [categories]);

  // Компании только рынка текущего региона (BY/RU/KZ) — так /rating остаётся согласован
  // с переключателем региона в шапке и на страницах решений (ProPanel).
  const marketCompanies = useMemo(() => {
    const marketCities = new Set(market.cities.map((city) => city.name));
    return companies.filter((c) => marketCities.has(c.city));
  }, [companies, market]);

  const cities = useMemo(
    () => Array.from(new Set(marketCompanies.map((c) => c.city))).sort(),
    [marketCompanies]
  );

  const priceOptions = useMemo(() => buildPriceThresholds(marketCompanies, market), [marketCompanies, market]);

  // Отражаем активные фильтры в URL, чтобы ссылку можно было скопировать/открыть заново.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (activeCategory !== "all") params.set("category", activeCategory);
    if (activeCity !== "all") params.set("city", activeCity);
    if (sortKey !== "relevance") params.set("sort", sortKey);
    if (verifiedOnly) params.set("verified", "1");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }, [query, activeCategory, activeCity, sortKey, verifiedOnly, pathname, router]);

  const hasActiveFilters =
    activeCategory !== "all" || activeCity !== "all" || verifiedOnly || query.length > 0 || priceMax !== "all";

  const filtered = useMemo(() => {
    let list = marketCompanies.filter((c) => {
      const matchesQuery = c.name.toLowerCase().includes(query.trim().toLowerCase());
      const matchesCategory = activeCategory === "all" || c.categories.includes(activeCategory);
      const matchesCity = activeCity === "all" || c.city === activeCity;
      const matchesVerified = !verifiedOnly || c.verified;
      const matchesPrice = priceMax === "all" || (c.priceFrom !== undefined && c.priceFrom <= priceMax);
      return matchesQuery && matchesCategory && matchesCity && matchesVerified && matchesPrice;
    });

    list = [...list].sort((a, b) => {
      if (sortKey === "relevance") return calculateRelevanceScore(b) - calculateRelevanceScore(a);
      if (sortKey === "rating") {
        return (calculateOrganicScore(b) ?? -1) - (calculateOrganicScore(a) ?? -1) || b.reviewCount - a.reviewCount;
      }
      if (sortKey === "reviews") return b.reviewCount - a.reviewCount;
      if (sortKey === "experience") return (b.experienceYears ?? 0) - (a.experienceYears ?? 0);
      return (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity);
    });

    return list;
  }, [marketCompanies, query, activeCategory, activeCity, sortKey, verifiedOnly, priceMax]);

  function resetFilters() {
    setQuery("");
    setActiveCategory("all");
    setActiveCity("all");
    setVerifiedOnly(false);
    setSortKey("relevance");
    setPriceMax("all");
  }

  // Партнёр категории показывается только при выбранной категории и не участвует в сортировке
  // списка — органический порядок компаний остаётся нетронутым.
  const categoryAd = activeCategory !== "all" ? categoryAds?.[activeCategory] ?? null : null;

  // Платные размещения выходят из органического списка в спонсорскую полку сверху:
  // как в ProPanel и на посадочных — спонсор на первом экране, но без ранга #1.
  // В РФ платных размещений без erid нет — все компании остаются в органике.
  // Лимит полки: 1 место на выбранную категорию, до 3 — в общей выдаче «все категории».
  const { sponsors, organic } = useMemo(
    () =>
      splitSponsors(filtered, {
        countryCode: market.countryCode,
        maxSponsors: activeCategory === "all" ? 3 : 1,
      }),
    [filtered, market.countryCode, activeCategory]
  );

  return (
    <>
        <RatingToolbar
          categories={categories}
          query={query}
          onQueryChange={setQuery}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          activeCity={activeCity}
          onCityChange={setActiveCity}
          cities={cities}
          sortKey={sortKey}
          onSortChange={setSortKey}
          verifiedOnly={verifiedOnly}
          onVerifiedChange={setVerifiedOnly}
          priceMax={priceMax}
          onPriceMaxChange={setPriceMax}
          priceOptions={priceOptions}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
          count={filtered.length}
        />

        <section className="container py-8 sm:py-12">
          {categoryAd && <LazyAdCreative key={categoryAd.campaignId} ad={categoryAd} className="mb-6" />}

          {filtered.length === 0 ? (
            <RatingEmptyState
              onReset={resetFilters}
              noCompaniesInRegion={marketCompanies.length === 0}
              regionName={market.name}
            />
          ) : (
            <>
              {sponsors.length > 0 && (
                <div className="mb-6">
                  <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Рекламное размещение — не участвует в рейтинге
                  </span>
                  <CompanyTable companies={sponsors} ranked={false} placement="rating.sponsors" />
                </div>
              )}
              {organic.length > 0 && (
                <CompanyTable companies={organic} ranked={sortKey === "relevance"} placement="rating.table" />
              )}
            </>
          )}
        </section>
    </>
  );
}

export function RatingContent(props: RatingContentProps) {
  return <RatingView {...props} />;
}
