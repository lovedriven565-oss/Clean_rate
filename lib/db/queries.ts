/**
 * Data access layer: чтение компаний, брендов и категорий из D1.
 *
 * В production (Cloudflare Workers) — запросы к D1 через drizzle-orm.
 * В next dev (нет D1 binding) — fallback на seed-data.ts.
 *
 * Все функции возвращают типы из lib/types.ts, чтобы UI-компоненты
 * работали одинаково в обоих режимах.
 */

import { and, count, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import {
  analyticsEvents,
  brandLeads,
  brands,
  cleaningCompanies,
  companyBrands,
  companyCategories,
  intentKeywords,
  partnerLeads,
  priceEstimates,
  ratingSources,
  solutionProducts,
  solutions,
  suppliers,
} from "@/db/schema";
import type {
  Brand,
  BrandLead,
  Category,
  CategoryId,
  Company,
  IntentKeyword,
  PartnerLead,
  PriceEstimate,
  RankedBrand,
  Solution,
  SolutionProduct,
} from "@/lib/types";
import { computeBrandScore, rankBrands } from "@/lib/brand-score";
import { piiHashPepper, redactLeadPii, TRANSIT_CONTACT_LABEL } from "@/lib/privacy/pii";
import type { DemandEventCount, MissedSearch } from "@/lib/admin/demand-radar";
import type { UsefulnessEventCount } from "@/lib/admin/usefulness";
import { getDb } from "./client";
import {
  getFallbackBrands,
  getFallbackBrandScores,
  getFallbackCategories,
  getFallbackCompanies,
  getFallbackIntentKeywords,
  getFallbackPriceEstimates,
  getFallbackSolutions,
  getSeedSolutionProductLinks,
  initScoreInputs,
} from "./fallback";
import { mapBrandRow, mapCompanyRow, parseJsonArray, parseJsonGeneric, type CompanyRow } from "./mappers";
import { getSolutionDefaultSources, SOLUTION_REVIEWER, solutionSeedDateModified, solutionSeedDatePublished } from "@/lib/solutions/editorial";

/** E-E-A-T поля решения: проверяющий и источники с честными дефолтами редакции. */
function mapSolutionEditorial(row: {
  slug: string;
  surface: string;
  problemType: string;
  reviewedBy: string | null;
  sources: string | null;
  updatedAt: Date | number | null;
}): Pick<Solution, "reviewedBy" | "sources" | "datePublished" | "dateModified"> {
  const storedSources = parseJsonArray(row.sources);
  const hasLegacyGenericSources = storedSources.some((source) => source.startsWith("Технические карты и рекомендации производителей"));
  const sources = storedSources.length > 0 && !hasLegacyGenericSources
    ? storedSources
    : getSolutionDefaultSources(row);
  return {
    reviewedBy: row.reviewedBy ?? SOLUTION_REVIEWER,
    sources,
    // created_at в D1 — техническое время INSERT/ресидирования, а не подтверждённая
    // дата первой публикации страницы. Поэтому используем документированную контентную партию.
    datePublished: solutionSeedDatePublished(row.slug),
    dateModified: row.updatedAt ? new Date(row.updatedAt).toISOString() : undefined,
  };
}

type DrizzleCompanyRow = typeof cleaningCompanies.$inferSelect;

/** drizzle отдаёт camelCase-поля и boolean-флаги — приводим к snake_case контракту маппера. */
function toCompanyRow(row: DrizzleCompanyRow): CompanyRow {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    legal_name: row.legalName,
    city: row.city,
    address: row.address,
    description: row.description,
    website_url: row.websiteUrl,
    phone: row.phone,
    email: row.email,
    telegram_url: row.telegramUrl,
    price_from: row.priceFrom,
    price_unit: row.priceUnit,
    experience_years: row.experienceYears,
    cover_image: row.coverImage,
    tags: row.tags,
    guarantees: row.guarantees,
    verified: row.verified ? 1 : 0,
    promoted: row.promoted ? 1 : 0,
  };
}

/**
 * Ошибка чтения D1. Локально (частично засеянная D1, next start) — лог и откат на seed.
 * В проде (`STRICT_DB=1` в wrangler vars) ошибка всплывает: устаревший seed не должен
 * молча подменять реальные данные.
 */
function reportDbError(label: string, err: unknown): void {
  console.error(label, err);
  const strictDb: string | undefined = process.env.STRICT_DB;
  if (strictDb === "1") throw err;
}

// --- Публичные функции ---

export async function getAllCompanies(): Promise<Company[]> {
  const db = await getDb();
  if (!db) return getFallbackCompanies();

  try {
    const drizzleDb = drizzle(db);

    const companyRows = await drizzleDb
      .select()
      .from(cleaningCompanies)
      .where(eq(cleaningCompanies.status, "published"));

    if (companyRows.length === 0) return getFallbackCompanies();

    const [categoryRows, ratingRows, equipmentRows] = await Promise.all([
      drizzleDb.select().from(companyCategories),
      drizzleDb.select().from(ratingSources),
      drizzleDb.select().from(companyBrands),
    ]);

    return companyRows.map((row) => {
      const cats = categoryRows.filter((c) => c.companyId === row.id).map((c) => ({ category_id: c.categoryId }));
      const ratings = ratingRows
        .filter((r) => r.companyId === row.id)
        .map((r) => ({ source: r.source, source_url: r.sourceUrl, rating: r.rating, review_count: r.reviewCount }));
      const equip = equipmentRows.filter((e) => e.companyId === row.id).map((e) => ({ brand_id: e.brandId }));
      return mapCompanyRow(toCompanyRow(row), cats, ratings, equip);
    });
  } catch (err) {
    reportDbError("[db:companies_error]", err);
    return getFallbackCompanies();
  }
}

export async function getCompanyBySlug(slug: string): Promise<Company | null> {
  const db = await getDb();
  if (!db) {
    const fallback = getFallbackCompanies();
    return fallback.find((c) => c.slug === slug) ?? null;
  }

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(cleaningCompanies).where(eq(cleaningCompanies.slug, slug)).limit(1);
    if (rows.length === 0) return null;

    const row = rows[0];
    const [cats, ratings, equip] = await Promise.all([
      drizzleDb.select().from(companyCategories).where(eq(companyCategories.companyId, row.id)),
      drizzleDb.select().from(ratingSources).where(eq(ratingSources.companyId, row.id)),
      drizzleDb.select().from(companyBrands).where(eq(companyBrands.companyId, row.id)),
    ]);

    return mapCompanyRow(
      toCompanyRow(row),
      cats.map((c) => ({ category_id: c.categoryId })),
      ratings.map((r) => ({ source: r.source, source_url: r.sourceUrl, rating: r.rating, review_count: r.reviewCount })),
      equip.map((e) => ({ brand_id: e.brandId }))
    );
  } catch (err) {
    reportDbError("[db:company_by_slug_error]", err);
    const fallback = getFallbackCompanies();
    return fallback.find((c) => c.slug === slug) ?? null;
  }
}

export async function getAllBrands(): Promise<Brand[]> {
  const db = await getDb();
  if (!db) return getFallbackBrands();

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(brands).where(eq(brands.status, "published"));
    if (rows.length === 0) return getFallbackBrands();
    return rows.map((row) =>
      mapBrandRow({
        id: row.id,
        slug: row.slug,
        name: row.name,
        tagline: row.tagline,
        description: row.description,
        focus: row.focus,
        website_url: row.websiteUrl,
        affiliate_url: row.affiliateUrl,
        accent: row.accent,
        is_sponsor: row.isSponsor ? 1 : 0,
      })
    );
  } catch (err) {
    reportDbError("[db:brands_error]", err);
    return getFallbackBrands();
  }
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const db = await getDb();
  if (!db) {
    return getFallbackBrands().find((b) => b.slug === slug) ?? null;
  }

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb
      .select()
      .from(brands)
      .where(and(eq(brands.slug, slug), eq(brands.status, "published")))
      .limit(1);
    if (rows.length === 0) {
      return getFallbackBrands().find((b) => b.slug === slug) ?? null;
    }
    const row = rows[0];
    return mapBrandRow({
      id: row.id,
      slug: row.slug,
      name: row.name,
      tagline: row.tagline,
      description: row.description,
      focus: row.focus,
      website_url: row.websiteUrl,
      affiliate_url: row.affiliateUrl,
      accent: row.accent,
      is_sponsor: row.isSponsor ? 1 : 0,
    });
  } catch (err) {
    reportDbError("[db:brand_by_slug_error]", err);
    return getFallbackBrands().find((b) => b.slug === slug) ?? null;
  }
}

export async function getBrandSlugs(): Promise<string[]> {
  return (await getAllBrands()).map((b) => b.slug);
}

/**
 * Бренды, отсортированные по «Индексу доверия профи».
 * Источники: company_brands (только verified), solution_products, analytics_events(entity_type=brand).
 */
export async function getBrandsByScore(): Promise<RankedBrand[]> {
  const allBrands = await getAllBrands();
  const brandIds = allBrands.map((b) => b.id);
  const db = await getDb();
  if (!db) return rankBrands(allBrands, getFallbackBrandScores(brandIds));

  try {
    const drizzleDb = drizzle(db);
    const [verifiedRows, productRows, clickRows] = await Promise.all([
      drizzleDb
        .select({ brandId: companyBrands.brandId, total: count() })
        .from(companyBrands)
        .where(eq(companyBrands.evidenceStatus, "verified"))
        .groupBy(companyBrands.brandId),
      drizzleDb
        .select({ brandId: solutionProducts.brandId, role: solutionProducts.role, total: count() })
        .from(solutionProducts)
        .groupBy(solutionProducts.brandId, solutionProducts.role),
      drizzleDb
        .select({ brandId: analyticsEvents.entityId, total: count() })
        .from(analyticsEvents)
        .where(and(eq(analyticsEvents.entityType, "brand"), eq(analyticsEvents.eventType, "website")))
        .groupBy(analyticsEvents.entityId),
    ]);

    const inputs = initScoreInputs(brandIds);
    for (const row of verifiedRows) {
      const input = inputs.get(row.brandId);
      if (input) input.verifiedCompanyCount = row.total;
    }
    for (const row of clickRows) {
      const input = inputs.get(row.brandId);
      if (input) input.clickCount = row.total;
    }
    // Если продуктовый граф в D1 ещё не засеян — считаем протоколы из seed, чтобы индекс не обнулялся.
    const productLinks =
      productRows.length > 0
        ? productRows.map((row) => ({ brandId: row.brandId, role: row.role, total: row.total }))
        : getSeedSolutionProductLinks();
    for (const link of productLinks) {
      const input = link.brandId ? inputs.get(link.brandId) : undefined;
      if (!input) continue;
      if (link.role === "recommended") input.recommendedCount += link.total;
      else input.alternativeCount += link.total;
    }

    return rankBrands(allBrands, new Map([...inputs].map(([id, input]) => [id, computeBrandScore(input)])));
  } catch (err) {
    reportDbError("[db:brand_scores_error]", err);
    return rankBrands(allBrands, getFallbackBrandScores(brandIds));
  }
}

export async function getAllCategories(): Promise<Category[]> {
  return getFallbackCategories();
}

export async function getCompanySlugs(): Promise<string[]> {
  const db = await getDb();
  if (!db) return getFallbackCompanies().map((c) => c.slug);

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb
      .select({ slug: cleaningCompanies.slug })
      .from(cleaningCompanies)
      .where(eq(cleaningCompanies.status, "published"));
    if (rows.length === 0) return getFallbackCompanies().map((c) => c.slug);
    return rows.map((r) => r.slug);
  } catch (err) {
    reportDbError("[db:company_slugs_error]", err);
    return getFallbackCompanies().map((c) => c.slug);
  }
}

export async function getAllSolutions(): Promise<Solution[]> {
  const db = await getDb();
  if (!db) return getFallbackSolutions();

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(solutions).where(eq(solutions.status, "published"));
    if (rows.length === 0) return getFallbackSolutions();

    const [brandRows, spRows] = await Promise.all([
      drizzleDb.select().from(brands),
      drizzleDb.select().from(solutionProducts),
    ]);
    const brandMap = new Map(brandRows.map((b) => [b.id, b.name]));

    return rows.map((row) => {
      const products: SolutionProduct[] = spRows
        .filter((sp) => sp.solutionId === row.id)
        .map((sp) => ({
          id: sp.id,
          solutionId: sp.solutionId,
          brandId: sp.brandId ?? undefined,
          productId: sp.productId ?? undefined,
          brandName: sp.brandId ? brandMap.get(sp.brandId) : undefined,
          role: sp.role as "recommended" | "alternative",
          note: sp.note ?? undefined,
        }));

      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        problemType: row.problemType as Solution["problemType"],
        surface: row.surface as Solution["surface"],
        material: row.material ?? undefined,
        severity: row.severity as Solution["severity"],
        audience: row.audience as Solution["audience"],
        diySteps: parseJsonGeneric(row.diySteps, []),
        warnings: parseJsonArray(row.warnings),
        whenToCallPro: row.whenToCallPro,
        diyCostNote: row.diyCostNote ?? undefined,
        proTimeNote: row.proTimeNote ?? undefined,
        searchKeywords: parseJsonArray(row.searchKeywords),
        relatedCategory: row.relatedCategory === null ? null : (row.relatedCategory as CategoryId | undefined),
        videoUrl: row.videoUrl ?? undefined,
        status: row.status as Solution["status"],
        recommendedProducts: products,
        ...mapSolutionEditorial(row),
      };
    });
  } catch (err) {
    reportDbError("[db:solutions_error]", err);
    return getFallbackSolutions();
  }
}

export async function getSolutionBySlug(slug: string): Promise<Solution | null> {
  const db = await getDb();
  if (!db) {
    const fallback = getFallbackSolutions();
    return fallback.find((s) => s.slug === slug) ?? null;
  }

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(solutions).where(eq(solutions.slug, slug)).limit(1);
    if (rows.length === 0) {
      const fallback = getFallbackSolutions();
      return fallback.find((s) => s.slug === slug) ?? null;
    }

    const row = rows[0];
    const [brandRows, spRows] = await Promise.all([
      drizzleDb.select().from(brands),
      drizzleDb.select().from(solutionProducts).where(eq(solutionProducts.solutionId, row.id)),
    ]);
    const brandMap = new Map(brandRows.map((b) => [b.id, b.name]));

    const products: SolutionProduct[] = spRows.map((sp) => ({
      id: sp.id,
      solutionId: sp.solutionId,
      brandId: sp.brandId ?? undefined,
      productId: sp.productId ?? undefined,
      brandName: sp.brandId ? brandMap.get(sp.brandId) : undefined,
      role: sp.role as "recommended" | "alternative",
      note: sp.note ?? undefined,
    }));

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      problemType: row.problemType as Solution["problemType"],
      surface: row.surface as Solution["surface"],
      material: row.material ?? undefined,
      severity: row.severity as Solution["severity"],
      audience: row.audience as Solution["audience"],
      diySteps: parseJsonGeneric(row.diySteps, []),
      warnings: parseJsonArray(row.warnings),
      whenToCallPro: row.whenToCallPro,
      diyCostNote: row.diyCostNote ?? undefined,
      proTimeNote: row.proTimeNote ?? undefined,
      searchKeywords: parseJsonArray(row.searchKeywords),
      relatedCategory: row.relatedCategory === null ? null : (row.relatedCategory as CategoryId | undefined),
      videoUrl: row.videoUrl ?? undefined,
      status: row.status as Solution["status"],
      recommendedProducts: products,
      ...mapSolutionEditorial(row),
    };
  } catch (err) {
    reportDbError("[db:solution_by_slug_error]", err);
    const fallback = getFallbackSolutions();
    return fallback.find((s) => s.slug === slug) ?? null;
  }
}

export interface EntityTimestamps {
  solutions: Map<string, Date>;
  companies: Map<string, Date>;
  brands: Map<string, Date>;
}

function timestampsFromSeed(date: Date): EntityTimestamps {
  return {
    solutions: new Map(getFallbackSolutions().map((s) => [s.slug, new Date(solutionSeedDateModified(s.slug) ?? solutionSeedDatePublished(s.slug) ?? date.toISOString())])),
    companies: new Map(getFallbackCompanies().map((c) => [c.slug, date])),
    brands: new Map(getFallbackBrands().map((b) => [b.slug, date])),
  };
}

/**
 * Даты последней правки контента для sitemap lastmod: реальный updatedAt
 * записи в D1, а не момент генерации sitemap — иначе lastmod становится шумом
 * для роботов. Без D1 (dev/сборка) — фиксированная дата seed-среза.
 */
export async function getEntityTimestamps(): Promise<EntityTimestamps> {
  // В dev/fallback sitemap использует консервативную дату первого зафиксированного контента репозитория.
  // В проде этот путь не участвует: force-dynamic sitemap читает реальные updatedAt из D1.
  const seedDate = new Date("2026-09-06T00:00:00.000Z");
  const db = await getDb();
  if (!db) return timestampsFromSeed(seedDate);

  try {
    const drizzleDb = drizzle(db);
    const [solutionRows, companyRows, brandRows] = await Promise.all([
      drizzleDb
        .select({ slug: solutions.slug, updatedAt: solutions.updatedAt })
        .from(solutions)
        .where(eq(solutions.status, "published")),
      drizzleDb
        .select({ slug: cleaningCompanies.slug, updatedAt: cleaningCompanies.updatedAt })
        .from(cleaningCompanies)
        .where(eq(cleaningCompanies.status, "published")),
      drizzleDb
        .select({ slug: brands.slug, updatedAt: brands.updatedAt })
        .from(brands)
        .where(eq(brands.status, "published")),
    ]);

    if (solutionRows.length === 0 && companyRows.length === 0 && brandRows.length === 0) {
      return timestampsFromSeed(seedDate);
    }
    return {
      solutions: new Map(solutionRows.map((r) => [r.slug, r.updatedAt])),
      companies: new Map(companyRows.map((r) => [r.slug, r.updatedAt])),
      brands: new Map(brandRows.map((r) => [r.slug, r.updatedAt])),
    };
  } catch (err) {
    reportDbError("[db:entity_timestamps_error]", err);
    return timestampsFromSeed(seedDate);
  }
}

export async function getSolutionSlugs(): Promise<string[]> {
  const db = await getDb();
  if (!db) return getFallbackSolutions().map((s) => s.slug);

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb
      .select({ slug: solutions.slug })
      .from(solutions)
      .where(eq(solutions.status, "published"));
    if (rows.length === 0) return getFallbackSolutions().map((s) => s.slug);
    return rows.map((r) => r.slug);
  } catch (err) {
    reportDbError("[db:solution_slugs_error]", err);
    return getFallbackSolutions().map((s) => s.slug);
  }
}

export async function getSolutionsByCategory(category: CategoryId): Promise<Solution[]> {
  const all = await getAllSolutions();
  return all.filter((s) => s.relatedCategory === category);
}

/**
 * Проверка существования поставщика по id (для валидации аналитических событий).
 * Без биндинга (dev/тесты) — true: seed-поставщиков нет, блокировать нечем.
 */
export async function supplierExists(id: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return true;
  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(eq(suppliers.id, id))
      .limit(1);
    return rows.length > 0;
  } catch (err) {
    reportDbError("[db:supplier_exists_error]", err);
    return true;
  }
}

export async function getPriceEstimates(filter?: {
  solutionId?: string;
  categoryId?: CategoryId;
  countryCode?: string;
}): Promise<PriceEstimate[]> {
  const db = await getDb();
  if (!db) return getFallbackPriceEstimates(filter);

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(priceEstimates);
    if (rows.length === 0) return getFallbackPriceEstimates(filter);

    return rows
      .filter((row) => {
        if (filter?.solutionId && row.solutionId !== filter.solutionId) return false;
        if (filter?.categoryId && row.categoryId !== filter.categoryId) return false;
        if (filter?.countryCode && row.countryCode !== filter.countryCode) return false;
        return true;
      })
      .map((row) => ({
        id: row.id,
        solutionId: row.solutionId ?? undefined,
        categoryId: (row.categoryId as CategoryId) ?? undefined,
        countryCode: row.countryCode,
        city: row.city ?? undefined,
        currency: row.currency,
        priceMin: row.priceMin,
        priceMax: row.priceMax,
        unit: row.unit ?? undefined,
        note: row.note ?? undefined,
      }));
  } catch (err) {
    reportDbError("[db:price_estimates_error]", err);
    return getFallbackPriceEstimates(filter);
  }
}

export async function getIntentKeywords(): Promise<IntentKeyword[]> {
  const db = await getDb();
  if (!db) return getFallbackIntentKeywords();

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(intentKeywords);
    if (rows.length === 0) return getFallbackIntentKeywords();

    return rows.map((row) => ({
      id: row.id,
      keyword: row.keyword,
      intent: row.intent as IntentKeyword["intent"],
      weight: row.weight,
      targetKind: row.targetKind as IntentKeyword["targetKind"],
      targetSlug: row.targetSlug,
    }));
  } catch (err) {
    reportDbError("[db:intent_keywords_error]", err);
    return getFallbackIntentKeywords();
  }
}

export interface AnalyticsEventInput {
  /** Клиентский idempotency-ключ события: становится PK строки и отсекает повторную доставку. */
  eventId?: string;
  /** ID одного отображения страницы — группирует действия просмотра, не visitor-ID. */
  pageViewId?: string;
  campaignId?: string;
  entityType: "company" | "brand" | "supplier" | "product" | "page";
  entityId: string;
  eventType: "impression" | "view" | "cta" | "phone" | "website" | "telegram" | "lead" | "download" | "share" | "feedback";
  path?: string;
  countryCode?: string;
  metadata?: Record<string, unknown>;
}

export interface AnalyticsWriteResult {
  /** false — хранилище недоступно или запись упала (ошибка залогирована). */
  ok: boolean;
  /** true — строка реально вставлена в D1. */
  persisted: boolean;
  /** true — событие с таким eventId уже существовало, счётчики не тронуты. */
  duplicate: boolean;
}

/** Типы событий, которые двигают счётчик кликов кампании (реальные CTA-действия). */
const CAMPAIGN_CLICK_EVENTS = new Set(["phone", "website", "telegram"]);

/**
 * Атомарная запись события + счётчика кампании в одном D1 batch.
 * INSERT OR IGNORE по PK = eventId: при дубле `changes()` = 0 и UPDATE
 * счётчика становится no-op — повторная доставка не накручивает лимиты.
 * Это дедупликация доставки, а не защита от намеренной накрутки.
 */
export async function recordAnalyticsEvent(event: AnalyticsEventInput): Promise<AnalyticsWriteResult> {
  const id = event.eventId ?? crypto.randomUUID();
  const db = await getDb();
  if (!db) {
    console.log("[analytics:event]", { ...event, eventId: id });
    return { ok: true, persisted: false, duplicate: false };
  }

  const statements = [
    db
      .prepare(
        `INSERT OR IGNORE INTO analytics_events
         (id, campaign_id, entity_type, entity_id, event_type, path, country_code, metadata, page_view_id, occurred_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        event.campaignId ?? null,
        event.entityType,
        event.entityId,
        event.eventType,
        event.path ?? null,
        event.countryCode ?? null,
        event.metadata ? JSON.stringify(event.metadata) : null,
        event.pageViewId ?? null,
        Date.now()
      ),
  ];

  const counterColumn =
    event.eventType === "impression"
      ? "current_impressions"
      : CAMPAIGN_CLICK_EVENTS.has(event.eventType)
        ? "current_clicks"
        : null;

  if (event.campaignId && counterColumn) {
    statements.push(
      db
        .prepare(
          `UPDATE campaigns SET ${counterColumn} = ${counterColumn} + 1 WHERE id = ? AND changes() > 0`
        )
        .bind(event.campaignId)
    );
  }

  try {
    const results = await db.batch(statements);
    const changes = results[0]?.meta?.changes ?? 0;
    return { ok: true, persisted: changes > 0, duplicate: changes === 0 };
  } catch (err) {
    console.error("[analytics:record_error]", err);
    return { ok: false, persisted: false, duplicate: false };
  }
}

export interface LeadSaveResult {
  id: string;
  /** saved — строка в D1; unavailable — нет биндинга (dev/тест, лог-fallback); error — запись упала. */
  status: "saved" | "unavailable" | "error";
}

/**
 * Zero-PII: имя и контакт обезличиваются здесь, на единственном пути записи лида в D1,
 * а свободный текст (goal/message) в D1 не пишется — он уходит только в Telegram.
 */
export async function saveBrandLead(lead: {
  id?: string;
  brandName: string;
  website?: string;
  contactName: string;
  contact: string;
  role: "brand" | "dealer" | "service" | "other";
  consentAcceptedAt: Date;
  consentVersion: string;
}): Promise<LeadSaveResult> {
  const id = lead.id ?? crypto.randomUUID();
  const pii = await redactLeadPii(lead, piiHashPepper());
  const db = await getDb();
  if (!db) {
    console.log("[brand-lead:saved_fallback]", { id, brandName: lead.brandName, role: lead.role, ...pii });
    return { id, status: "unavailable" };
  }

  try {
    const drizzleDb = drizzle(db);
    await drizzleDb.insert(brandLeads).values({
      id,
      brandName: lead.brandName,
      website: lead.website || null,
      contactName: pii.contactName ?? TRANSIT_CONTACT_LABEL,
      contact: pii.contactHash,
      role: lead.role,
      goal: null,
      status: "new",
      consentAcceptedAt: lead.consentAcceptedAt,
      consentVersion: lead.consentVersion,
      createdAt: new Date(),
    });
    return { id, status: "saved" };
  } catch (err) {
    console.error("[brand-lead:db_error]", err);
    return { id, status: "error" };
  }
}

export async function savePartnerLead(lead: {
  id?: string;
  companyName: string;
  contactName?: string;
  phone: string;
  city?: string;
  categoryIds?: string[];
  plan?: "base" | "pro";
  consentAcceptedAt: Date;
  consentVersion: string;
}): Promise<LeadSaveResult> {
  const id = lead.id ?? crypto.randomUUID();
  const pii = await redactLeadPii({ contactName: lead.contactName, contact: lead.phone }, piiHashPepper());
  const db = await getDb();
  if (!db) {
    console.log("[partner-lead:saved_fallback]", { id, companyName: lead.companyName, city: lead.city, plan: lead.plan, ...pii });
    return { id, status: "unavailable" };
  }

  try {
    const drizzleDb = drizzle(db);
    await drizzleDb.insert(partnerLeads).values({
      id,
      companyName: lead.companyName,
      contactName: pii.contactName,
      phone: pii.contactHash,
      city: lead.city || null,
      categoryIds: lead.categoryIds ? JSON.stringify(lead.categoryIds) : null,
      plan: lead.plan ?? null,
      message: null,
      status: "new",
      consentAcceptedAt: lead.consentAcceptedAt,
      consentVersion: lead.consentVersion,
      createdAt: new Date(),
    });
    return { id, status: "saved" };
  } catch (err) {
    console.error("[partner-lead:db_error]", err);
    return { id, status: "error" };
  }
}

export async function getBrandLeads(): Promise<BrandLead[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(brandLeads).orderBy(desc(brandLeads.createdAt));
    return rows.map((r) => ({
      id: r.id,
      brandName: r.brandName,
      website: r.website,
      contactName: r.contactName,
      contact: r.contact,
      role: r.role as BrandLead["role"],
      goal: r.goal,
      status: r.status as BrandLead["status"],
      consentAcceptedAt: r.consentAcceptedAt,
      consentVersion: r.consentVersion,
      createdAt: r.createdAt,
    }));
  } catch (err) {
    reportDbError("[db:brand_leads_error]", err);
    return [];
  }
}

export async function getPartnerLeads(): Promise<PartnerLead[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    const drizzleDb = drizzle(db);
    const rows = await drizzleDb.select().from(partnerLeads).orderBy(desc(partnerLeads.createdAt));
    return rows.map((r) => ({
      id: r.id,
      companyName: r.companyName,
      contactName: r.contactName,
      phone: r.phone,
      city: r.city,
      categoryIds: r.categoryIds ? (JSON.parse(r.categoryIds) as string[]) : null,
      message: r.message,
      status: r.status as PartnerLead["status"],
      consentAcceptedAt: r.consentAcceptedAt,
      consentVersion: r.consentVersion,
      createdAt: r.createdAt,
    }));
  } catch (err) {
    reportDbError("[db:partner_leads_error]", err);
    return [];
  }
}

const MISSED_SEARCH_LIMIT = 500;

/**
 * Сигналы «Радара спроса»: события страниц и карточек компаний за текущее и предыдущее окно
 * (агрегат в SQL) и последние пропущенные поиски. Без D1 — пустые сигналы.
 */
export async function getDemandSignals(windowDays: number, now = Date.now()): Promise<{
  events: DemandEventCount[];
  missed: MissedSearch[];
}> {
  const db = await getDb();
  if (!db) return { events: [], missed: [] };

  const windowMs = windowDays * 24 * 60 * 60 * 1000;
  const currentStart = now - windowMs;
  const previousStart = now - 2 * windowMs;

  try {
    const [eventRows, missedRows] = await Promise.all([
      db
        .prepare(
          `SELECT entity_type AS entityType, entity_id AS entityId, event_type AS eventType,
                  CASE WHEN occurred_at >= ? THEN 'current' ELSE 'previous' END AS period,
                  COUNT(*) AS count
           FROM analytics_events
           WHERE occurred_at >= ? AND entity_type IN ('page', 'company') AND entity_id != 'search'
           GROUP BY entity_type, entity_id, event_type, period`
        )
        .bind(currentStart, previousStart)
        .all<DemandEventCount>(),
      db
        .prepare(
          `SELECT entity_id AS entityId, metadata FROM analytics_events
           WHERE entity_type = 'page' AND entity_id IN ('search', 'assistant') AND occurred_at >= ?
           ORDER BY occurred_at DESC LIMIT ?`
        )
        .bind(currentStart, MISSED_SEARCH_LIMIT)
        .all<{ entityId: string; metadata: string | null }>(),
    ]);

    const missed = missedRows.results.flatMap((row): MissedSearch[] => {
      const meta = parseJsonGeneric<{ query?: unknown; intent?: unknown; capture?: unknown } | null>(row.metadata, null) ?? {};
      // До domain-topic-v2 assistant misses хранились как свободная формулировка.
      // Исторические rows нельзя считать Zero-PII без owner-approved remediation,
      // поэтому Radar их не показывает; новые записи содержат только словарную тему.
      if (row.entityId === "assistant" && meta.capture !== "domain-topic-v2") return [];
      if (typeof meta.query !== "string" || !meta.query.trim()) return [];
      const intent = meta.intent === "b2c" || meta.intent === "b2b" || meta.intent === "pro" ? meta.intent : undefined;
      return [{ query: meta.query, intent }];
    });
    return { events: eventRows.results.map((row) => ({ ...row, count: Number(row.count) })), missed };
  } catch (err) {
    reportDbError("[db:demand_signals_error]", err);
    return { events: [], missed: [] };
  }
}

/** Обезличенная сводка «Было ли полезно» из metadata feedback-событий. */
export async function getUsefulnessEventStats(windowDays = 30, now = Date.now()): Promise<UsefulnessEventCount[]> {
  const db = await getDb();
  if (!db) return [];
  const start = now - windowDays * 24 * 60 * 60 * 1000;

  try {
    const rows = await db
      .prepare(
        `SELECT entity_id AS entityId,
                COALESCE(json_extract(metadata, '$.solutionId'), '') AS solutionId,
                COALESCE(json_extract(metadata, '$.result'), '') AS result,
                COALESCE(json_extract(metadata, '$.reason'), '') AS reason,
                COALESCE(json_extract(metadata, '$.step'), 'vote') AS step,
                COUNT(*) AS count
         FROM analytics_events
         WHERE event_type = 'feedback' AND occurred_at >= ?
         GROUP BY entityId, solutionId, result, reason, step`
      )
      .bind(start)
      .all<UsefulnessEventCount>();

    return rows.results.map((row) => ({ ...row, count: Number(row.count) }));
  } catch (err) {
    reportDbError("[db:usefulness_stats_error]", err);
    return [];
  }
}

export interface AcquisitionStats {
  channel: string;
  source: string;
  medium: string;
  views: number;
  contacts: number;
}

export interface AcquisitionLandingStats {
  channel: string;
  landingPath: string;
  views: number;
  contacts: number;
}

/**
 * Источники первого захода без cookies/visitor-ID. metadata пишется клиентом
 * только в машинных allowlisted-ключах; полный referrer и query не сохраняются.
 */
export async function getAcquisitionStats(windowDays = 30, now = Date.now()): Promise<AcquisitionStats[]> {
  const db = await getDb();
  if (!db) return [];
  const start = now - windowDays * 24 * 60 * 60 * 1000;

  try {
    const rows = await db
      .prepare(
        `SELECT json_extract(metadata, '$.acquisitionChannel') AS channel,
                COALESCE(json_extract(metadata, '$.acquisitionSource'), '—') AS source,
                COALESCE(json_extract(metadata, '$.acquisitionMedium'), '—') AS medium,
                event_type AS eventType,
                COUNT(*) AS count
         FROM analytics_events
         WHERE occurred_at >= ? AND metadata IS NOT NULL
           AND json_extract(metadata, '$.acquisitionChannel') IS NOT NULL
         GROUP BY channel, source, medium, event_type`
      )
      .bind(start)
      .all<{ channel: string; source: string; medium: string; eventType: string; count: number }>();

    const byAcquisition = new Map<string, AcquisitionStats>();
    for (const row of rows.results) {
      const key = [row.channel, row.source, row.medium].join("|");
      const entry =
        byAcquisition.get(key) ??
        { channel: row.channel, source: row.source, medium: row.medium, views: 0, contacts: 0 };
      const count = Number(row.count);
      if (row.eventType === "view") entry.views += count;
      else if (["phone", "telegram", "website", "lead"].includes(row.eventType)) entry.contacts += count;
      byAcquisition.set(key, entry);
    }
    return [...byAcquisition.values()].sort((a, b) => b.views - a.views || b.contacts - a.contacts);
  } catch (err) {
    reportDbError("[db:acquisition_stats_error]", err);
    return [];
  }
}

/** Топ посадочных страниц по каналам — какие страницы реально приносят входы. */
export async function getAcquisitionLandingStats(windowDays = 30, now = Date.now()): Promise<AcquisitionLandingStats[]> {
  const db = await getDb();
  if (!db) return [];
  const start = now - windowDays * 24 * 60 * 60 * 1000;

  try {
    const rows = await db
      .prepare(
        `SELECT json_extract(metadata, '$.acquisitionChannel') AS channel,
                json_extract(metadata, '$.landingPath') AS landingPath,
                event_type AS eventType,
                COUNT(*) AS count
         FROM analytics_events
         WHERE occurred_at >= ? AND metadata IS NOT NULL
           AND json_extract(metadata, '$.acquisitionChannel') IS NOT NULL
           AND json_extract(metadata, '$.landingPath') IS NOT NULL
         GROUP BY channel, landingPath, event_type`
      )
      .bind(start)
      .all<{ channel: string; landingPath: string; eventType: string; count: number }>();

    const byLanding = new Map<string, AcquisitionLandingStats>();
    for (const row of rows.results) {
      const key = [row.channel, row.landingPath].join("|");
      const entry =
        byLanding.get(key) ??
        { channel: row.channel, landingPath: row.landingPath, views: 0, contacts: 0 };
      const count = Number(row.count);
      if (row.eventType === "view") entry.views += count;
      else if (["phone", "telegram", "website", "lead"].includes(row.eventType)) entry.contacts += count;
      byLanding.set(key, entry);
    }
    return [...byLanding.values()]
      .sort((a, b) => b.views - a.views || b.contacts - a.contacts)
      .slice(0, 20);
  } catch (err) {
    reportDbError("[db:acquisition_landing_stats_error]", err);
    return [];
  }
}

export interface CompanyEventStats {
  companyId: string;
  views: number;
  phone: number;
  telegram: number;
  website: number;
  /** phone + telegram + website — реальные контактные действия. */
  contacts: number;
}

/**
 * Внутренняя сводка контактов по компаниям за N дней — только для /admin владельца.
 * Клиентам цифры не показываются: продажа идёт за полку спонсора, не за лид.
 * Без D1 (dev/тесты) — пусто.
 */
export async function getCompanyEventStats(windowDays = 30, now = Date.now()): Promise<CompanyEventStats[]> {
  const db = await getDb();
  if (!db) return [];
  const start = now - windowDays * 24 * 60 * 60 * 1000;

  try {
    const rows = await db
      .prepare(
        `SELECT entity_id AS companyId, event_type AS eventType, COUNT(*) AS count
         FROM analytics_events
         WHERE entity_type = 'company' AND occurred_at >= ?
         GROUP BY entity_id, event_type`
      )
      .bind(start)
      .all<{ companyId: string; eventType: string; count: number }>();

    const byCompany = new Map<string, CompanyEventStats>();
    for (const row of rows.results) {
      const entry =
        byCompany.get(row.companyId) ??
        { companyId: row.companyId, views: 0, phone: 0, telegram: 0, website: 0, contacts: 0 };
      const count = Number(row.count);
      if (row.eventType === "view" || row.eventType === "impression") entry.views += count;
      else if (row.eventType === "phone") entry.phone += count;
      else if (row.eventType === "telegram") entry.telegram += count;
      else if (row.eventType === "website") entry.website += count;
      byCompany.set(row.companyId, entry);
    }
    for (const entry of byCompany.values()) {
      entry.contacts = entry.phone + entry.telegram + entry.website;
    }
    return [...byCompany.values()].sort((a, b) => b.contacts - a.contacts || b.views - a.views);
  } catch (err) {
    reportDbError("[db:company_stats_error]", err);
    return [];
  }
}

export interface PlacementStats {
  /** Ключ блока из metadata.placement: home.cleaners, home.zone_shelf, solution.pro_panel… */
  placement: string;
  impressions: number;
  views: number;
  phone: number;
  telegram: number;
  website: number;
  /** phone + telegram + website — контактные действия из блока. */
  contacts: number;
}

/**
 * Сводка событий по плейсментам за N дней — воронка «показы → контакты» для
 * разговора со спонсорами. Без D1 (dev/тесты) — пусто.
 */
export async function getPlacementStats(windowDays = 30, now = Date.now()): Promise<PlacementStats[]> {
  const db = await getDb();
  if (!db) return [];
  const start = now - windowDays * 24 * 60 * 60 * 1000;

  try {
    const rows = await db
      .prepare(
        `SELECT json_extract(metadata, '$.placement') AS placement, event_type AS eventType, COUNT(*) AS count
         FROM analytics_events
         WHERE occurred_at >= ? AND metadata IS NOT NULL
         GROUP BY placement, event_type`
      )
      .bind(start)
      .all<{ placement: string | null; eventType: string; count: number }>();

    const byPlacement = new Map<string, PlacementStats>();
    for (const row of rows.results) {
      if (!row.placement) continue;
      const entry =
        byPlacement.get(row.placement) ??
        { placement: row.placement, impressions: 0, views: 0, phone: 0, telegram: 0, website: 0, contacts: 0 };
      const count = Number(row.count);
      if (row.eventType === "impression") entry.impressions += count;
      else if (row.eventType === "view") entry.views += count;
      else if (row.eventType === "phone") entry.phone += count;
      else if (row.eventType === "telegram") entry.telegram += count;
      else if (row.eventType === "website") entry.website += count;
      byPlacement.set(row.placement, entry);
    }
    for (const entry of byPlacement.values()) {
      entry.contacts = entry.phone + entry.telegram + entry.website;
    }
    return [...byPlacement.values()].sort((a, b) => b.contacts - a.contacts || b.impressions - a.impressions);
  } catch (err) {
    reportDbError("[db:placement_stats_error]", err);
    return [];
  }
}
