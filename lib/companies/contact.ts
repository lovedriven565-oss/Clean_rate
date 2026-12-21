import type { Company } from "@/lib/types";

export type CompanyContactInfo = Pick<
  Company,
  "id" | "name" | "categories" | "phone" | "telegramUrl" | "websiteUrl" | "email"
>;

/** Минимальный DTO для client island контактов: полный профиль компании не сериализуется в RSC/HTML. */
export function toCompanyContactInfo(company: Company): CompanyContactInfo {
  return {
    id: company.id,
    name: company.name,
    categories: company.categories,
    phone: company.phone,
    telegramUrl: company.telegramUrl,
    websiteUrl: company.websiteUrl,
    email: company.email,
  };
}

export type CompanyTrustContact = Pick<
  Company,
  | "id"
  | "slug"
  | "name"
  | "city"
  | "categories"
  | "verified"
  | "promoted"
  | "ratingSource"
  | "baseRating"
  | "reviewCount"
  | "experienceYears"
  | "phone"
  | "telegramUrl"
>;

/** Компактная карточка для client-side ранжирования/контактов в решениях и ИИ-панели. */
export function toCompanyTrustContact(company: Company): CompanyTrustContact {
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    city: company.city,
    categories: company.categories,
    verified: company.verified,
    promoted: company.promoted,
    ratingSource: company.ratingSource,
    baseRating: company.baseRating,
    reviewCount: company.reviewCount,
    experienceYears: company.experienceYears,
    phone: company.phone,
    telegramUrl: company.telegramUrl,
  };
}
