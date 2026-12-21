/**
 * Read-only сверка production D1 с seed-data.ts.
 *
 * Запуск:
 *   npm run verify:prod-seed
 *
 * Нужны Cloudflare credentials с доступом к D1. Скрипт ничего не меняет:
 * помогает до деплоя заметить опасный дрейф, при котором SSG из seed
 * и runtime-данные D1 начинают расходиться.
 */
import { spawnSync } from "node:child_process";
import {
  seedBrands,
  seedCampaigns,
  seedCompanies,
  seedIntentKeywords,
  seedPriceEstimates,
  seedProducts,
  seedSolutionProducts,
  seedSolutions,
} from "../db/seed-data";

const QUERIES = [
  `SELECT id, slug, title, material, video_url AS "videoUrl", status FROM solutions`,
  `SELECT id, slug, name, city, phone, website_url AS "websiteUrl", telegram_url AS "telegramUrl", price_from AS "priceFrom", price_unit AS "priceUnit", verified FROM cleaning_companies`,
  `SELECT id, slug, name, status, ph FROM products`,
  `SELECT id, slug, name, status, website_url AS "websiteUrl", affiliate_url AS "affiliateUrl" FROM brands`,
  `SELECT id, keyword, intent, weight, target_kind AS "targetKind", target_slug AS "targetSlug" FROM intent_keywords`,
  `SELECT id, solution_id AS "solutionId", category_id AS "categoryId", country_code AS "countryCode", city, currency, price_min AS "priceMin", price_max AS "priceMax", unit FROM price_estimates`,
  `SELECT id, solution_id AS "solutionId", brand_id AS "brandId", product_id AS "productId", role, note FROM solution_products`,
  `SELECT id, status, placement, cta_url AS "ctaUrl", current_impressions AS "currentImpressions", current_clicks AS "currentClicks" FROM campaigns`,
].join(";\n") + ";";

interface WranglerSection {
  results?: Record<string, unknown>[];
  success?: boolean;
}

interface Difference {
  table: string;
  id: string;
  field: string;
  prod: unknown;
  seed: unknown;
}

function runWrangler(): WranglerSection[] {
  const result = spawnSync(
    "npx",
    ["wrangler", "d1", "execute", "cleaning-rating-db", "--remote", "--command", QUERIES, "--json"],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`wrangler exited ${result.status}: ${result.stderr || result.stdout}`);
  }
  return JSON.parse(result.stdout) as WranglerSection[];
}

function canonical(value: unknown): unknown {
  if (value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  return value ?? null;
}

function byId<T extends { id: string }>(rows: readonly T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.id, row]));
}

function compareExact<T extends { id: string }>(
  table: string,
  prodRows: readonly T[],
  seedRows: readonly T[],
  fields: readonly string[],
  differences: Difference[],
  { allowExtraProd = false }: { allowExtraProd?: boolean } = {}
) {
  const prod = byId(prodRows);
  const seed = byId(seedRows);
  for (const id of seed.keys()) {
    if (!prod.has(id)) differences.push({ table, id, field: "presence", prod: "missing", seed: "present" });
  }
  if (!allowExtraProd) {
    for (const id of prod.keys()) {
      if (!seed.has(id)) differences.push({ table, id, field: "presence", prod: "present", seed: "missing" });
    }
  }
  for (const [id, seedRow] of seed) {
    const prodRow = prod.get(id) as Record<string, unknown> | undefined;
    if (!prodRow) continue;
    for (const field of fields) {
      const seedValue = canonical((seedRow as unknown as Record<string, unknown>)[field]);
      const prodValue = canonical(prodRow[field]);
      if (seedValue !== prodValue) differences.push({ table, id, field, prod: prodValue, seed: seedValue });
    }
  }
}

function main() {
  const sections = runWrangler();
  if (sections.some((section) => section.success === false || !section.results)) {
    throw new Error("wrangler вернул ошибку в одной из read-only выборок");
  }
  const [solutions, companies, products, brands, intents, prices, solutionProducts, campaigns] = sections.map((s) => s.results ?? []);
  const differences: Difference[] = [];

  compareExact("solutions", solutions as never, seedSolutions as never, ["slug", "title", "material", "videoUrl", "status"], differences);
  compareExact("cleaning_companies", companies as never, seedCompanies as never, ["slug", "name", "city", "phone", "websiteUrl", "telegramUrl", "priceFrom", "priceUnit", "verified"], differences);
  compareExact("products", products as never, seedProducts as never, ["slug", "name", "status", "ph"], differences, { allowExtraProd: true });
  compareExact("brands", brands as never, seedBrands.map((brand) => ({ ...brand, status: "published" })) as never, ["slug", "name", "status", "websiteUrl", "affiliateUrl"], differences);
  compareExact("intent_keywords", intents as never, seedIntentKeywords as never, ["keyword", "intent", "weight", "targetKind", "targetSlug"], differences);
  compareExact("price_estimates", prices as never, seedPriceEstimates as never, ["solutionId", "categoryId", "countryCode", "city", "currency", "priceMin", "priceMax", "unit"], differences);
  compareExact("solution_products", solutionProducts as never, seedSolutionProducts as never, ["solutionId", "brandId", "productId", "role", "note"], differences);
  const archivedProductExtras = (products as Record<string, unknown>[]).filter((row) =>
    !seedProducts.some((seed) => seed.id === row.id) && row.status !== "archived"
  );
  for (const row of archivedProductExtras) {
    differences.push({ table: "products", id: String(row.id), field: "status", prod: row.status, seed: "missing/non-archived extra" });
  }

  const prodCampaigns = byId((campaigns as { id: string }[]));
  for (const seed of seedCampaigns) {
    const prod = prodCampaigns.get(seed.id) as Record<string, unknown> | undefined;
    if (!prod) {
      differences.push({ table: "campaigns", id: seed.id, field: "presence", prod: "missing", seed: "present" });
      continue;
    }
    for (const field of ["status", "placement", "ctaUrl", "currentImpressions", "currentClicks"] as const) {
      if (canonical(prod[field]) !== canonical(seed[field])) {
        differences.push({ table: "campaigns", id: seed.id, field, prod: canonical(prod[field]), seed: canonical(seed[field]) });
      }
    }
  }

  if (differences.length > 0) {
    console.error(`prod/seed drift: ${differences.length} difference(s)`);
    for (const diff of differences.slice(0, 80)) {
      console.error(`${diff.table}/${diff.id}.${diff.field}: prod=${JSON.stringify(diff.prod)} seed=${JSON.stringify(diff.seed)}`);
    }
    if (differences.length > 80) console.error(`… ещё ${differences.length - 80}`);
    process.exit(1);
  }

  console.log(`prod/seed sync ok: solutions=${solutions.length}, companies=${companies.length}, products=${products.length}, intents=${intents.length}, prices=${prices.length}`);
}

main();
