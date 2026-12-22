import { getAllSolutions, getPriceEstimates } from "@/lib/db/queries";
import { getCategorySlug } from "@/lib/categories";
import { buildCategoryPriceRows, buildSolutionPriceRows, PRICE_DATASET_VERSION } from "@/lib/prices";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Открытый машиночитаемый срез редакционных ориентиров цен.
 * Это не оферта и не котировки конкретных компаний; методология описана на /ceny.
 */
export async function GET() {
  const [estimates, solutions] = await Promise.all([getPriceEstimates(), getAllSolutions()]);
  const categoryRows = buildCategoryPriceRows(estimates).flatMap((row) =>
    row.marketPrices.map((point) => [
      "service_category",
      row.category.id,
      getCategorySlug(row.category.id),
      "",
      row.category.name,
      point.countryCode,
      point.cityName,
      point.currency,
      point.priceMin,
      point.priceMax,
      point.unit ?? "",
      point.note ?? "",
      "editorial_orientation_not_offer",
      PRICE_DATASET_VERSION,
      absoluteUrl("/ceny"),
      "CC-BY-4.0",
    ])
  );
  const solutionCsvRows = buildSolutionPriceRows(estimates, solutions).flatMap((row) =>
    row.marketPrices.map((point) => [
      "solution_task",
      row.solution.relatedCategory ?? "",
      row.solution.relatedCategory ? getCategorySlug(row.solution.relatedCategory) : "",
      row.solution.slug,
      row.solution.title,
      point.countryCode,
      point.cityName,
      point.currency,
      point.priceMin,
      point.priceMax,
      point.unit ?? "",
      point.note ?? "",
      "editorial_orientation_not_offer",
      PRICE_DATASET_VERSION,
      absoluteUrl("/ceny"),
      "CC-BY-4.0",
    ])
  );
  const rows = [...categoryRows, ...solutionCsvRows]
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[4]).localeCompare(String(b[4]), "ru"));

  const header = [
    "entity_type",
    "category_id",
    "category_slug",
    "solution_slug",
    "entity_title",
    "country_code",
    "city",
    "currency",
    "price_min",
    "price_max",
    "unit",
    "note",
    "methodology",
    "dataset_version",
    "source_url",
    "license",
  ];
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");

  return new Response(`${csv}\n`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `inline; filename="chistolab-price-orientations-${PRICE_DATASET_VERSION}.csv"`,
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
