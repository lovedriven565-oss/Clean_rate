import { AlertTriangle, ArrowDown, Clock3, Hand, Sparkles, WalletCards } from "lucide-react";
import { getSolutionAnswerGuide } from "@/lib/solutions/answer-engine";
import type { Solution } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Answer-engine слой страницы протокола: прямой ответ и выбор ветки до длинного чек-листа.
 * Текст виден в SSR/HTML без интерактивности — его могут прочитать человек, поисковик и LLM.
 */
export function SolutionAnswerPanel({ solution }: { solution: Solution }) {
  const guide = getSolutionAnswerGuide(solution);
  const proPrimary = solution.severity === "extreme";
  const facts = [
    solution.diyCostNote ? { icon: WalletCards, label: "Бюджет DIY", value: solution.diyCostNote } : null,
    solution.proTimeNote ? { icon: Clock3, label: "Время мастера", value: solution.proTimeNote } : null,
  ].filter((fact): fact is NonNullable<typeof fact> => Boolean(fact));

  return (
    <div className="mt-5 space-y-3.5">
      <section aria-labelledby="direct-answer" className="linear-beam data-surface rounded-panel border border-teal/25 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="direct-answer" className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
            Короткий ответ
          </h2>
          <a href="#diy" className="hidden items-center gap-1 text-xs font-semibold text-teal underline-offset-4 hover:underline sm:inline-flex">
            Чек-лист
            <ArrowDown className="h-3.5 w-3.5" aria-hidden />
          </a>
        </div>
        <p className="mt-3 max-w-3xl text-[15px] font-medium leading-6.5 text-foreground sm:text-base sm:leading-7">
          {guide.directAnswer}
        </p>

        {/* Выбор пути — до длинного чек-листа и до обязательного скролла. */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            href="#diy"
            className={cn(
              "inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-1.5 text-[12px] whitespace-nowrap font-semibold sm:gap-2 sm:px-4 sm:text-sm",
              proPrimary ? "border border-border bg-background/80 text-foreground" : "bg-lime text-ink"
            )}
          >
            <Hand className="hidden h-4 w-4 sm:inline" />
            Сделать самому
          </a>
          <a
            href="#pro"
            className={cn(
              "inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-1.5 text-[12px] whitespace-nowrap font-semibold sm:gap-2 sm:px-4 sm:text-sm",
              proPrimary ? "bg-lime text-ink" : "border border-border bg-background/80 text-foreground"
            )}
          >
            <Sparkles className="hidden h-4 w-4 sm:inline" />
            Вызвать мастера
          </a>
        </div>
      </section>

      {(facts.length > 0 || solution.warnings[0]) && (
        <div className="grid grid-cols-2 gap-2">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-control border border-border/70 bg-card/72 p-3">
              <p className="flex items-center gap-1.5 font-data text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <Icon className="h-3.5 w-3.5 text-teal" aria-hidden />
                {label}
              </p>
              <p className="mt-1.5 text-xs font-semibold leading-5 text-foreground/90">{value}</p>
            </div>
          ))}
          {solution.warnings[0] && (
            <div className="col-span-2 rounded-control border border-star/35 bg-star/10 p-3">
              <p className="flex items-center gap-1.5 font-data text-[10px] font-bold uppercase tracking-[0.14em] text-star">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                Главный запрет
              </p>
              <p className="mt-1.5 text-xs leading-5 text-foreground/90">{solution.warnings[0]}</p>
            </div>
          )}
        </div>
      )}

      {guide.decisionRows.length > 0 && (
        <section aria-labelledby="situation-choice" className="rounded-panel border border-border/75 bg-card/70 p-4 sm:p-5">
          <div className="flex items-end justify-between gap-3">
            <h2 id="situation-choice" className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
              Какая у вас ситуация?
            </h2>
            <span className="hidden font-data text-[10px] uppercase tracking-[0.14em] text-muted-foreground md:block">3 ветки</span>
          </div>
          <div
            role="group"
            aria-labelledby="situation-choice"
            tabIndex={0}
            className="-mx-4 mt-3 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/60 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0"
          >
            {guide.decisionRows.map((row) => (
              <article key={row.situation} className="min-w-[255px] snap-start rounded-control border border-border/75 bg-background/58 p-3.5 md:min-w-0">
                <h3 className="text-sm font-bold leading-5 text-foreground">{row.situation}</h3>
                <p className="mt-2 text-sm leading-6 text-foreground/90">{row.action}</p>
                {row.why && <p className="mt-2 border-t border-border/65 pt-2 text-xs leading-5 text-muted-foreground">{row.why}</p>}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
