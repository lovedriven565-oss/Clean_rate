import {
  seedAffiliateProducts,
  seedBrands,
  seedProducts,
  seedSolutionProducts,
} from "@/db/seed-data";
import { getFallbackCompanies, getFallbackPriceEstimates, getFallbackSolutions } from "@/lib/db/fallback";
import { buildShelfProducts, type ShelfProduct } from "@/lib/products/zone-shelf";
import type { Company, PriceEstimate, Solution } from "@/lib/types";

export interface HomeIslandPayload {
  rescueSolutions: Solution[];
  products: ShelfProduct[];
  companies: Company[];
  estimates: PriceEstimate[];
}

const EMPTY_SEARCH_KEYWORDS: string[] = [];

function toCardSolution(solution: Solution): Solution {
  return {
    id: solution.id,
    slug: solution.slug,
    title: solution.title,
    problemType: solution.problemType,
    surface: solution.surface,
    severity: solution.severity,
    audience: solution.audience,
    diySteps: solution.diySteps,
    warnings: solution.warnings,
    whenToCallPro: "",
    searchKeywords: EMPTY_SEARCH_KEYWORDS,
    videoUrl: solution.videoUrl,
    status: solution.status,
  };
}

function stepPlaceholders(total: number, shown = 0) {
  return Array.from({ length: Math.max(0, total - shown) }, (_, index) => ({
    order: shown + index + 1,
    instruction: "",
  }));
}

function toRescueSolution(solution: Solution): Solution {
  const firstSteps = solution.diySteps.slice(0, 3).map(({ order, instruction }) => ({ order, instruction }));
  return {
    ...toCardSolution(solution),
    diySteps: [...firstSteps, ...stepPlaceholders(solution.diySteps.length, firstSteps.length)],
    warnings: solution.warnings.slice(0, 1),
  };
}

function toCardCompany(company: Company): Company {
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    categories: company.categories,
    city: company.city,
    verified: company.verified,
    promoted: company.promoted,
    baseRating: company.baseRating,
    reviewCount: company.reviewCount,
    ratingSource: company.ratingSource,
    priceFrom: company.priceFrom,
    priceUnit: company.priceUnit,
    description: "",
    tags: [],
    phone: company.phone,
    telegramUrl: company.telegramUrl,
    experienceYears: company.experienceYears,
  };
}

/**
 * Компактный payload нижних интерактивных островков главной. Данные те же, что
 * у SSG-страницы (seed-fallback), но не раздувают первый HTML/RSC flight.
 */
export function buildHomeIslandPayload(): HomeIslandPayload {
  const published = getFallbackSolutions();
  return {
    rescueSolutions: published.map(toRescueSolution),
    products: buildShelfProducts(seedAffiliateProducts, seedProducts, seedSolutionProducts, seedBrands),
    companies: getFallbackCompanies().map(toCardCompany),
    estimates: getFallbackPriceEstimates().filter((estimate) => !estimate.solutionId),
  };
}
