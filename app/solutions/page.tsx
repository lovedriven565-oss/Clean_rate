import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Hand, SearchX, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SolutionsExplorer, type SolutionFilterItem } from "@/components/solution/SolutionsExplorer";
import { SolutionCard } from "@/components/solution/SolutionCard";
import { getAllSolutions } from "@/lib/db/queries";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import type { Solution } from "@/lib/types";

const title = "Решения задач чистоты: пятна, запахи и налёт";
const description =
  "Пошаговые протоколы чистоты: что сделать самому в первые минуты, чего избегать и когда вызвать мастера. Пятна, запахи, налёт, жир и последствия ремонта.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/solutions"),
  ...pageSocialMeta("/solutions", title, description),
};


/** В браузер уходит только минимум для фильтра; сами карточки остаются серверным HTML. */
function toFilterItem(solution: Solution): SolutionFilterItem {
  return {
    id: solution.id,
    problemType: solution.problemType,
    surface: solution.surface,
    searchText: [
      solution.title,
      solution.material ?? "",
      ...solution.searchKeywords,
      ...solution.diySteps.map((step) => step.instruction),
    ].join(" ").toLowerCase(),
  };
}

function countSolutions<T extends string>(solutions: Solution[], key: "problemType" | "surface"): Partial<Record<T, number>> {
  const counts: Partial<Record<T, number>> = {};
  for (const solution of solutions) {
    const value = solution[key] as T;
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

export default async function SolutionsPage() {
  const solutions = await getAllSolutions();
  const published = solutions.filter((s) => s.status === "published");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: absoluteUrl("/solutions"),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: published.map((solution, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/solutions/${solution.slug}`),
        name: solution.title,
      })),
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main id="content" className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-9 sm:py-16">

            <nav aria-label="Хлебные крошки" className="text-xs text-muted-foreground">
              <ol className="flex items-center gap-2">
                <li>
                  <Link href="/" className="text-teal hover:underline">Главная</Link>
                </li>
                <li aria-hidden>/</li>
                <li className="font-medium text-foreground">Решения</li>
              </ol>
            </nav>
            <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-[-0.04em] text-foreground sm:text-5xl">
              Решения задач чистоты
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Каждая задача: два пути. Пошаговый протокол, если хотите справиться сами, и честная смета
              с компаниями вашего города, если нужен мастер.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 data-surface rounded-full px-3 py-1.5">
                <Hand className="h-3.5 w-3.5 text-teal" />
                Сделать самому
              </span>
              <span className="inline-flex items-center gap-1.5 data-surface rounded-full px-3 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-teal" />
                Вызвать мастера
              </span>
            </div>
          </div>
        </section>

        <section className="container py-6 sm:py-14">
          <SolutionsExplorer
            solutions={published.map(toFilterItem)}
            typeCounts={countSolutions(published, "problemType")}
            surfaceCounts={countSolutions(published, "surface")}
          />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {published.map((solution, index) => (
              <div
                key={solution.id}
                data-solution-item
                data-solution-id={solution.id}
                className={index >= 6 ? "min-w-0 [content-visibility:auto] [contain-intrinsic-height:auto_430px]" : "min-w-0"}
              >
                <SolutionCard solution={solution} imagePriority={index === 0} />
              </div>
            ))}
          </div>
          <div
            data-solutions-empty
            hidden
            className="mt-4 flex flex-col items-center gap-3 rounded-panel border border-dashed border-border bg-card/50 p-12 text-center"
          >
            <SearchX className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Для этой комбинации решений пока нет.</p>
            <button
              type="button"
              data-solutions-reset
              className="text-sm font-semibold text-teal hover:underline"
            >
              Сбросить фильтры
            </button>
          </div>
        </section>

        <section className="container pb-16 sm:pb-24">
          <div className="data-surface rounded-panel p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Не нашли свою задачу?
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Опишите её ИИ-технологу — он разберёт задачу по проверенным протоколам, проверит совместимость средств по pH и покажет честную смету с мастерами вашего города.
              </p>
            </div>
            <div className="mt-5 flex shrink-0 flex-wrap gap-3 lg:mt-0">
              <Link
                href="/assistant"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-lime px-6 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5"
              >
                Спросить консультанта
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/rating"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-teal transition-colors hover:underline"
              >
                Открыть рейтинг
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
