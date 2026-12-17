import { seedAffiliateProducts, seedProducts, seedSolutionProducts } from "@/db/seed-data";
import { getFallbackBrands, getFallbackSolutions } from "@/lib/db/fallback";
import { buildShelfProducts, type ShelfProduct } from "@/lib/products/zone-shelf";
import type { Solution } from "@/lib/types";

export interface VideoStoryPayload {
  solutions: Solution[];
  products: ShelfProduct[];
}

/** Полные данные модального сторис-плеера: нужны только после клика, поэтому не раздувают первый HTML. */
export function buildVideoStoryPayload(): VideoStoryPayload {
  const published = getFallbackSolutions();
  const solutions = [
    ...published.filter((solution) => solution.videoUrl),
    ...published.filter((solution) => !solution.videoUrl),
  ].slice(0, 6);
  const slugs = new Set(solutions.map((solution) => solution.slug));
  const products = buildShelfProducts(seedAffiliateProducts, seedProducts, seedSolutionProducts, getFallbackBrands())
    .filter((product) => product.solutionSlug && slugs.has(product.solutionSlug));
  return { solutions, products };
}
