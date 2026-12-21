import { CATEGORY_GUIDES } from "@/lib/landings/category-guides";
import { hasPublishedRating } from "@/lib/rating";
import type { Company, Solution } from "@/lib/types";

/**
 * SEO/trust-контент профиля компании строится только из уже существующих данных.
 * Мы не «дописываем» компании то, чего не подтвердили: отсутствие сигнала честно
 * превращается в вопрос, который пользователю стоит задать до заказа.
 */
export interface CompanyProfileInsights {
  visibleFacts: string[];
  clarificationQuestions: string[];
  acceptanceChecks: string[];
}

export function buildCompanyProfileInsights(company: Company): CompanyProfileInsights {
  const visibleFacts: string[] = [];
  if (company.verified) visibleFacts.push("Базовые данные и контактный канал сверены редакцией.");
  if (hasPublishedRating(company)) visibleFacts.push("Есть ссылка на независимый источник отзывов.");
  if (company.priceFrom !== undefined) visibleFacts.push("В профиле указана стартовая цена.");
  if (company.experienceYears) visibleFacts.push(`Указан опыт работы: ${company.experienceYears} лет.`);
  if ((company.equipment ?? []).length > 0) {
    visibleFacts.push("В профиле указаны бренды, техника или химия, которыми пользуется компания.");
  }
  if ((company.guarantees ?? []).length > 0) visibleFacts.push("Указаны договорные условия или гарантии.");
  if (company.address) visibleFacts.push("Указан точный адрес или офис компании.");

  const clarificationQuestions: string[] = [];
  if (!company.verified) clarificationQuestions.push("Есть ли сайт, регистрационные данные или независимый источник, где можно сверить контакты?");
  if (!hasPublishedRating(company)) clarificationQuestions.push("Где можно проверить независимые отзывы о компании?");
  if (company.priceFrom === undefined) clarificationQuestions.push("Какая минимальная смета и что именно входит в стоимость?");
  if ((company.equipment ?? []).length === 0) {
    clarificationQuestions.push("Какая химия и техника будут использоваться именно для вашего покрытия?");
  }
  if ((company.guarantees ?? []).length === 0) {
    clarificationQuestions.push("Есть ли договор, акт выполненных работ и материальная ответственность?");
  }
  if (!company.address) clarificationQuestions.push("В какие районы города возможен выезд и есть ли доплата за него?");

  clarificationQuestions.push("Попросите зафиксировать состав работ, срок и итоговую цену до начала уборки.");

  const acceptanceChecks = [...new Set(
    company.categories
      .slice(0, 3)
      .flatMap((category) => CATEGORY_GUIDES[category]?.checklist.slice(0, 1) ?? [])
  )];

  return {
    visibleFacts: visibleFacts.slice(0, 6),
    clarificationQuestions: clarificationQuestions.slice(0, 5),
    acceptanceChecks,
  };
}

/** Протоколы нужны не как декоративная перелинковка, а чтобы пользователь точнее
 * описал поверхность, загрязнение и ограничения перед звонком компании. */
export function selectRelatedSolutionsForCompany(company: Company, solutions: Solution[], limit = 4): Solution[] {
  const categories = new Set(company.categories);
  return solutions
    .filter((solution) => solution.status === "published")
    .filter((solution) => solution.relatedCategory !== undefined && solution.relatedCategory !== null && categories.has(solution.relatedCategory))
    .slice(0, limit);
}
