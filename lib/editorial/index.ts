import { applianceArticles } from "./appliance-articles";
import { ingredientArticles } from "./ingredient-articles";
import { productArticles } from "./product-articles";
import type { EditorialArticle, EditorialKind } from "./types";

export const EDITORIAL_WAVE_DATE = "2026-12-22";
export const editorialArticles: EditorialArticle[] = [
  ...ingredientArticles,
  ...productArticles,
  ...applianceArticles,
];

export function editorialPath(article: Pick<EditorialArticle, "kind" | "slug">): string {
  return article.kind === "appliance" ? `/tekhnika/${article.slug}` : `/sredstva/${article.slug}`;
}

export function editorialHubPath(kind: EditorialKind): string {
  return kind === "appliance" ? "/tekhnika" : "/sredstva";
}

export function getEditorialArticle(kind: EditorialKind, slug: string): EditorialArticle | undefined {
  return editorialArticles.find((article) => article.kind === kind && article.slug === slug);
}

export function getEditorialArticlesByKind(kind: EditorialKind): EditorialArticle[] {
  return editorialArticles.filter((article) => article.kind === kind);
}

export function getEditorialArticlesForSolution(solutionSlug: string): EditorialArticle[] {
  return editorialArticles.filter((article) => article.solutionSlugs.includes(solutionSlug));
}

export function getRelatedEditorialArticles(article: EditorialArticle): EditorialArticle[] {
  return article.relatedSlugs
    .map((slug) => editorialArticles.find((candidate) => candidate.slug === slug))
    .filter((candidate): candidate is EditorialArticle => Boolean(candidate));
}

export function editorialKindLabel(kind: EditorialKind): string {
  if (kind === "ingredient") return "Химия и замены";
  if (kind === "product") return "Pro-средства";
  return "Техника";
}
