import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Hand, Sparkles } from "lucide-react";
import type { DiyStep, Solution } from "@/lib/types";
import { solutionCoverWebp } from "@/lib/solutions/covers";
import { AUDIENCE_LABELS, PROBLEM_TYPE_LABELS, SEVERITY_LABELS, SURFACE_LABELS, solutionSummary } from "@/lib/solutions/meta";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";


export type SolutionCardSolution = Pick<
  Solution,
  "id" | "slug" | "title" | "problemType" | "surface" | "severity" | "audience" | "material"
> & {
  diySteps?: DiyStep[];
  whenToCallPro?: string;
  stepCount?: number;
  summary?: string;
};

function cardSummary(solution: SolutionCardSolution): string {
  if (solution.summary) return solution.summary;
  if (solution.whenToCallPro) {
    return solutionSummary({ diySteps: solution.diySteps ?? [], whenToCallPro: solution.whenToCallPro }, 140);
  }
  return "";
}

export function SolutionCard({ solution, className }: { solution: SolutionCardSolution; className?: string }) {
  return (
    <Link
      href={`/solutions/${solution.slug}`}
      className={cn(
        "group data-surface flex h-full flex-col rounded-panel p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-lime/50 hover:shadow-[0_24px_48px_-24px_hsl(var(--lime)/0.45)] sm:p-6",
        className
      )}
    >
      {/* На mobile сначала идут признаки и название задачи: декоративная иллюстрация
          не должна становиться LCP и задерживать полезный текст каталога. */}
      <div className="relative order-4 -mx-5 mt-4 mb-4 aspect-[16/9] overflow-hidden rounded-panel bg-muted sm:order-1 sm:-mx-6 sm:-mt-6 sm:rounded-b-none">
        <Image
          src={solutionCoverWebp(solution)}
          alt=""
          fill
          unoptimized
          loading="lazy"
          decoding="async"
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
        <span className="absolute bottom-2 left-2 rounded-full bg-ink/65 px-2 py-1 font-data text-[9px] font-bold uppercase tracking-[0.12em] text-white/92 backdrop-blur-sm">
          Иллюстрация
        </span>
      </div>

      <div className="order-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold sm:order-2">
        <span className="rounded-full bg-teal/10 px-2.5 py-1 text-teal">{PROBLEM_TYPE_LABELS[solution.problemType]}</span>
        <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">{SURFACE_LABELS[solution.surface]}</span>
        <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">{SEVERITY_LABELS[solution.severity]}</span>
      </div>

      <h3 className="order-2 mt-4 font-display text-lg font-bold leading-snug tracking-[-0.02em] text-foreground group-hover:text-teal sm:order-3">
        {solution.title}
      </h3>
      <p className="order-3 mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground sm:order-4">{cardSummary(solution)}</p>

      <div className="order-5 mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Hand className="h-3.5 w-3.5" />
            {pluralize(solution.stepCount ?? solution.diySteps?.length ?? 0, ["шаг", "шага", "шагов"])}
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            {AUDIENCE_LABELS[solution.audience]}
          </span>
        </span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:text-teal" />
      </div>
    </Link>
  );
}
