import { CATEGORIES } from "@/lib/categories";
import { formatMarketCurrency } from "@/lib/format";
import { ENABLED_MARKETS, openCities, type CountryCode, type CurrencyCode } from "@/lib/markets";
import type { Category, CategoryId, PriceEstimate, Solution } from "@/lib/types";

/** Дата редакционной версии открытого ценового среза; менять только при фактической проверке/обновлении данных. */
export const PRICE_DATASET_VERSION = "2026-12-22";

export interface MarketPricePoint {
  countryCode: CountryCode;
  cityName: string;
  citySlug: string;
  currency: CurrencyCode;
  priceMin: number;
  priceMax: number;
  unit?: string;
  note?: string;
}

export interface CategoryPriceRow {
  category: Category;
  marketPrices: MarketPricePoint[];
}

export interface SolutionPriceRow {
  solution: Pick<Solution, "id" | "slug" | "title" | "relatedCategory" | "problemType" | "surface">;
  marketPrices: MarketPricePoint[];
}

function estimatePoint(estimate: PriceEstimate): MarketPricePoint | undefined {
  const market = ENABLED_MARKETS.find((item) => item.countryCode === estimate.countryCode);
  if (!market) return undefined;
  const countryCode = estimate.countryCode as CountryCode;
  const cities = openCities(market);
  const city = estimate.city
    ? cities.find((item) => item.name === estimate.city)
    : cities[0];
  const cityName = city?.name;
  const citySlug = city?.slug;
  if (!cityName || !citySlug) return undefined;
  return {
    countryCode,
    cityName,
    citySlug,
    currency: estimate.currency as CurrencyCode,
    priceMin: estimate.priceMin,
    priceMax: estimate.priceMax,
    unit: estimate.unit,
    note: estimate.note,
  };
}

function marketOrder(point: MarketPricePoint): number {
  return ENABLED_MARKETS.findIndex((market) => market.countryCode === point.countryCode);
}

function byMarketOrder(a: MarketPricePoint, b: MarketPricePoint): number {
  return marketOrder(a) - marketOrder(b);
}

function pickEstimate(estimates: PriceEstimate[], predicate: (estimate: PriceEstimate) => boolean): PriceEstimate | undefined {
  return estimates.find((estimate) => {
    if (!predicate(estimate)) return false;
    return Boolean(estimatePoint(estimate));
  });
}

/** Базовые ориентиры по шести сервисным категориям открытых рынков. */
export function buildCategoryPriceRows(estimates: PriceEstimate[]): CategoryPriceRow[] {
  return CATEGORIES.map((category) => {
    const marketPrices = ENABLED_MARKETS.map((market) => {
      const city = openCities(market)[0];
      const estimate = pickEstimate(
        estimates,
        (item) => item.categoryId === category.id && item.countryCode === market.countryCode && (!item.city || item.city === city?.name)
      );
      return estimate ? estimatePoint(estimate) : undefined;
    }).filter((point): point is MarketPricePoint => Boolean(point)).sort(byMarketOrder);
    return { category, marketPrices };
  }).filter((row) => row.marketPrices.length > 0);
}

/** Детальные ориентиры по конкретным протоколам: вино, моча, реагенты, налёт и т.д. */
export function buildSolutionPriceRows(estimates: PriceEstimate[], solutions: Solution[]): SolutionPriceRow[] {
  return solutions
    .filter((solution) => solution.status === "published")
    .map((solution) => {
      const marketPrices = estimates
        .filter((estimate) => estimate.solutionId === solution.id)
        .map(estimatePoint)
        .filter((point): point is MarketPricePoint => Boolean(point))
        .sort(byMarketOrder);
      return {
        solution: {
          id: solution.id,
          slug: solution.slug,
          title: solution.title,
          relatedCategory: solution.relatedCategory,
          problemType: solution.problemType,
          surface: solution.surface,
        },
        marketPrices,
      };
    })
    .filter((row) => row.marketPrices.length > 0);
}

/** Диапазон цены с явной валютой и единицей измерения: «60 Br–120 Br / диван». */
export function formatPriceRange(point: MarketPricePoint): string {
  const format = (value: number) => formatMarketCurrency(value, point.currency);
  const range = point.priceMin === point.priceMax
    ? format(point.priceMin)
    : `${format(point.priceMin)}–${format(point.priceMax)}`;
  return point.unit ? `${range} / ${point.unit}` : range;
}

/** Короткое число для сводки: сколько разных единиц измерения и заметок есть в индексе. */
export function priceIndexStats(categoryRows: CategoryPriceRow[], solutionRows: SolutionPriceRow[]) {
  const allPoints = [...categoryRows, ...solutionRows].flatMap((row) => row.marketPrices);
  return {
    categoryCount: categoryRows.length,
    solutionCount: solutionRows.length,
    unitCount: new Set(allPoints.map((point) => point.unit).filter(Boolean)).size,
    marketCount: new Set(allPoints.map((point) => point.countryCode)).size,
    cityCount: new Set(allPoints.map((point) => `${point.countryCode}:${point.cityName}`)).size,
  };
}

export function priceRowsByCategory(rows: SolutionPriceRow[]): Map<CategoryId | "other", SolutionPriceRow[]> {
  const grouped = new Map<CategoryId | "other", SolutionPriceRow[]>();
  for (const row of rows) {
    const key = row.solution.relatedCategory ?? "other";
    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }
  return grouped;
}
