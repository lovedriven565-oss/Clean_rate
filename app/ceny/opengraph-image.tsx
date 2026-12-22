import { getAllSolutions, getPriceEstimates } from "@/lib/db/queries";
import { pluralForm } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/template";
import { buildCategoryPriceRows, buildSolutionPriceRows, priceIndexStats } from "@/lib/prices";
import { SITE_NAME } from "@/lib/site";

export const alt = `Открытая карта цен на клининг — ${SITE_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const [estimates, solutions] = await Promise.all([getPriceEstimates(), getAllSolutions()]);
  const stats = priceIndexStats(
    buildCategoryPriceRows(estimates),
    buildSolutionPriceRows(estimates, solutions)
  );
  return renderOgCard({
    eyebrow: "Открытая карта цен",
    title: "Сколько стоит клининг в Минске и Москве",
    subtitle: `${stats.categoryCount} направлений и ${stats.solutionCount} задач: ориентиры цен, единицы измерения и правила честного сравнения смет.`,
    metric: { value: String(stats.solutionCount), label: `${pluralForm(stats.solutionCount, ["задача", "задачи", "задач"])} с ценой` },
  });
}
