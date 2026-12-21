import { eq, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { brands as brandsTable, cleaningCompanies, products as productsTable } from "@/db/schema";
import { seedAffiliateProducts, seedBrands, seedCompanies } from "@/db/seed-data";
import { getAllCampaigns } from "@/lib/ads/queries";
import { getDb } from "@/lib/db/client";
import type { OutboundEntityType, OutboundTargetType } from "./outbound";

export interface OutboundResolutionInput {
  entityType: OutboundEntityType;
  entityId: string;
  targetType: OutboundTargetType;
}

export interface OutboundResolution {
  url: string;
  entityType: Exclude<OutboundEntityType, "campaign">;
  entityId: string;
  eventType: "website" | "telegram";
  campaignId?: string;
  metadata?: Record<string, string>;
}

function safeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || !url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function findCompany(idOrSlug: string) {
  const db = await getDb();
  if (db) {
    try {
      const rows = await drizzle(db)
        .select({
          id: cleaningCompanies.id,
          websiteUrl: cleaningCompanies.websiteUrl,
          telegramUrl: cleaningCompanies.telegramUrl,
          status: cleaningCompanies.status,
        })
        .from(cleaningCompanies)
        .where(
          or(eq(cleaningCompanies.id, idOrSlug), eq(cleaningCompanies.slug, idOrSlug))
        )
        .limit(1);
      if (rows[0]) return rows[0].status === "published" ? rows[0] : null;
    } catch {
      // seed-fallback ниже
    }
  }
  const seed = seedCompanies.find((company) => company.id === idOrSlug || company.slug === idOrSlug);
  return seed ? { id: seed.id, websiteUrl: seed.websiteUrl, telegramUrl: seed.telegramUrl } : null;
}

async function findBrand(idOrSlug: string) {
  const db = await getDb();
  if (db) {
    try {
      const rows = await drizzle(db)
        .select({ id: brandsTable.id, websiteUrl: brandsTable.websiteUrl, affiliateUrl: brandsTable.affiliateUrl, status: brandsTable.status })
        .from(brandsTable)
        .where(or(eq(brandsTable.id, idOrSlug), eq(brandsTable.slug, idOrSlug)))
        .limit(1);
      if (rows[0]) return rows[0].status === "published" ? rows[0] : null;
    } catch {
      // seed-fallback ниже
    }
  }
  const seed = seedBrands.find((brand) => brand.id === idOrSlug || brand.slug === idOrSlug);
  return seed ? { id: seed.id, websiteUrl: seed.websiteUrl, affiliateUrl: seed.affiliateUrl } : null;
}

async function findProductTarget(idOrSlug: string): Promise<{ id: string; url: string } | null> {
  const affiliate = seedAffiliateProducts.find((product) => product.id === idOrSlug || product.slug === idOrSlug);
  const affiliateUrl = safeHttpsUrl(affiliate?.affiliateUrl);
  if (affiliate && affiliateUrl) return { id: affiliate.id, url: affiliateUrl };

  const db = await getDb();
  if (!db) return null;
  try {
    const rows = await drizzle(db)
      .select({ id: productsTable.id, externalUrl: productsTable.externalUrl, status: productsTable.status })
      .from(productsTable)
      .where(or(eq(productsTable.id, idOrSlug), eq(productsTable.slug, idOrSlug)))
      .limit(1);
    const url = safeHttpsUrl(rows[0]?.externalUrl);
    return rows[0]?.status === "published" && url ? { id: rows[0].id, url } : null;
  } catch {
    return null;
  }
}

async function resolveCampaign(id: string): Promise<OutboundResolution | null> {
  const campaign = (await getAllCampaigns()).find((item) => item.id === id);
  if (!campaign || campaign.status !== "active") return null;

  const now = Date.now();
  if (campaign.startsAt && campaign.startsAt.getTime() > now) return null;
  if (campaign.endsAt && campaign.endsAt.getTime() < now) return null;

  const url = safeHttpsUrl(campaign.ctaUrl);
  if (!url) return null;

  const entityType = campaign.productId ? "product" : "brand";
  const entityId = campaign.productId ?? campaign.brandId;
  const metadata: Record<string, string> = {
    placement: campaign.placement,
    brandId: campaign.brandId,
  };
  if (campaign.ctaType) metadata.ctaType = campaign.ctaType;
  if (campaign.productId) metadata.productId = campaign.productId;

  return {
    url,
    entityType,
    entityId,
    eventType: "website",
    campaignId: campaign.id,
    metadata,
  };
}

/**
 * Разрешает внешний переход только по данным каталога/кампании.
 * URL никогда не приходит от клиента — это защита от open redirect.
 */
export async function resolveOutboundTarget(input: OutboundResolutionInput): Promise<OutboundResolution | null> {
  if (input.entityType === "campaign") return resolveCampaign(input.entityId);

  if (input.entityType === "company") {
    const company = await findCompany(input.entityId);
    const raw = input.targetType === "telegram" ? company?.telegramUrl : company?.websiteUrl;
    const url = safeHttpsUrl(raw);
    if (!company || !url) return null;
    return {
      url,
      entityType: "company",
      entityId: company.id,
      eventType: input.targetType === "telegram" ? "telegram" : "website",
    };
  }

  if (input.entityType === "brand") {
    const brand = await findBrand(input.entityId);
    const url = safeHttpsUrl(brand?.affiliateUrl ?? brand?.websiteUrl);
    if (!brand || !url) return null;
    return { url, entityType: "brand", entityId: brand.id, eventType: "website" };
  }

  const product = await findProductTarget(input.entityId);
  if (!product) return null;
  return { url: product.url, entityType: "product", entityId: product.id, eventType: "website" };
}
