import { categoryLandingHref } from "@/lib/categories";
import type { CategoryId } from "@/lib/types";

/** Посадочные «услуга × город» существуют только для открытых рынков. Для закрытых
 * городов (KZ до запуска) ссылка не должна вести на закешированный 404. */
export function companyCategoryHref(citySlug: string | undefined, categoryId: CategoryId, marketEnabled: boolean): string {
  return citySlug && marketEnabled ? categoryLandingHref(citySlug, categoryId) : `/rating?category=${categoryId}`;
}
