import { writeFileSync } from "node:fs";
import { seedIntentKeywords, seedPriceEstimates, seedSolutionProducts, seedSolutions } from "../db/seed-data";
import { getSolutionDefaultSources, SOLUTION_REVIEWER } from "../lib/solutions/editorial";

const STAGE = "seed-stage19.sql";
const SOLUTION_IDS = [
  "reagenty-na-granitnyh-stupenyah",
  "uborka-gryazezashitnyh-kovrov",
  "razvody-na-nerzhaveyke-lifta",
];

function esc(value: string | undefined | null): string {
  if (value === undefined || value === null) return "NULL";
  return `'${value.replace(/'/g, "''")}'`;
}

function num(value: number | undefined | null): string {
  if (value === undefined || value === null) return "NULL";
  return String(value);
}

function jsonArray(value: string[] | undefined): string {
  if (!value || value.length === 0) return "NULL";
  return esc(JSON.stringify(value));
}

const now = Date.now();
const statements: string[] = [
  `-- Этап 19: B2B facility-протоколы зимней входной зоны и лифтов по партнёрскому контентному приоритету.`,
  `-- Идемпотентно: UPSERT по id/keyword; analytics_events и пользовательские данные НЕ затрагиваются.`,
  `-- После успешного execute вручную зарегистрировать:`,
  `--   INSERT OR IGNORE INTO d1_migrations (name) VALUES ('${STAGE}');`,
  ``,
];

for (const sol of seedSolutions.filter((item) => SOLUTION_IDS.includes(item.id))) {
  statements.push(
    `INSERT INTO \`solutions\` (\`id\`, \`slug\`, \`title\`, \`problem_type\`, \`surface\`, \`material\`, \`severity\`, \`audience\`, \`diy_steps\`, \`warnings\`, \`when_to_call_pro\`, \`diy_cost_note\`, \`pro_time_note\`, \`search_keywords\`, \`related_category\`, \`video_url\`, \`reviewed_by\`, \`sources\`, \`status\`, \`created_at\`, \`updated_at\`) VALUES (${esc(sol.id)}, ${esc(sol.slug)}, ${esc(sol.title)}, '${sol.problemType}', '${sol.surface}', ${esc(sol.material)}, '${sol.severity}', '${sol.audience}', ${esc(JSON.stringify(sol.diySteps))}, ${jsonArray(sol.warnings)}, ${esc(sol.whenToCallPro)}, ${esc(sol.diyCostNote)}, ${esc(sol.proTimeNote)}, ${jsonArray(sol.searchKeywords)}, ${esc(sol.relatedCategory)}, ${esc(sol.videoUrl)}, ${esc(sol.reviewedBy ?? SOLUTION_REVIEWER)}, ${jsonArray(sol.sources ?? getSolutionDefaultSources(sol))}, '${sol.status}', ${num(now)}, ${num(now)}) ON CONFLICT(\`id\`) DO UPDATE SET slug=excluded.slug, title=excluded.title, problem_type=excluded.problem_type, surface=excluded.surface, material=excluded.material, severity=excluded.severity, audience=excluded.audience, diy_steps=excluded.diy_steps, warnings=excluded.warnings, when_to_call_pro=excluded.when_to_call_pro, diy_cost_note=excluded.diy_cost_note, pro_time_note=excluded.pro_time_note, search_keywords=excluded.search_keywords, related_category=excluded.related_category, video_url=excluded.video_url, reviewed_by=excluded.reviewed_by, sources=excluded.sources, status=excluded.status, updated_at=excluded.updated_at;`
  );
}

for (const kw of seedIntentKeywords.filter((item) => SOLUTION_IDS.includes(item.targetSlug))) {
  statements.push(
    `INSERT INTO \`intent_keywords\` (\`id\`, \`keyword\`, \`intent\`, \`weight\`, \`target_kind\`, \`target_slug\`) VALUES (${esc(kw.id)}, ${esc(kw.keyword)}, '${kw.intent}', ${num(kw.weight)}, '${kw.targetKind}', ${esc(kw.targetSlug)}) ON CONFLICT(\`id\`) DO UPDATE SET keyword=excluded.keyword, intent=excluded.intent, weight=excluded.weight, target_kind=excluded.target_kind, target_slug=excluded.target_slug;`
  );
}


for (const sp of seedSolutionProducts.filter((item) => SOLUTION_IDS.includes(item.solutionId))) {
  statements.push(
    `INSERT INTO \`solution_products\` (\`id\`, \`solution_id\`, \`brand_id\`, \`product_id\`, \`role\`, \`note\`) VALUES (${esc(sp.id)}, ${esc(sp.solutionId)}, ${esc(sp.brandId)}, ${esc(sp.productId)}, '${sp.role}', ${esc(sp.note)}) ON CONFLICT(\`id\`) DO UPDATE SET solution_id=excluded.solution_id, brand_id=excluded.brand_id, product_id=excluded.product_id, role=excluded.role, note=excluded.note;`
  );
}

for (const pe of seedPriceEstimates.filter((item) => item.solutionId && SOLUTION_IDS.includes(item.solutionId))) {
  statements.push(
    `INSERT INTO \`price_estimates\` (\`id\`, \`solution_id\`, \`category_id\`, \`country_code\`, \`city\`, \`currency\`, \`price_min\`, \`price_max\`, \`unit\`, \`note\`) VALUES (${esc(pe.id)}, ${esc(pe.solutionId)}, ${esc(pe.categoryId)}, '${pe.countryCode}', ${esc(pe.city)}, '${pe.currency}', ${num(pe.priceMin)}, ${num(pe.priceMax)}, ${esc(pe.unit)}, ${esc(pe.note)}) ON CONFLICT(\`id\`) DO UPDATE SET solution_id=excluded.solution_id, category_id=excluded.category_id, country_code=excluded.country_code, city=excluded.city, currency=excluded.currency, price_min=excluded.price_min, price_max=excluded.price_max, unit=excluded.unit, note=excluded.note;`
  );
}

writeFileSync(`db/manual-seeds/${STAGE}`, `${statements.join("\n")}\n`, "utf8");
console.log(`${STAGE}: ${statements.length - 5} statements`);
