"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Flame,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { HeroAnswerClose, HeroAnswerSkeleton, useHeroAssistant, type HeroAskContext } from "@/components/home/HeroAssistant";
import { UsefulnessFeedback } from "@/components/feedback/UsefulnessFeedback";
import { buildAssistantHref, type AssistantTiming } from "@/lib/assistant/engine";
import { trackEvent } from "@/lib/analytics";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

const TIMING_CHIPS: { value: AssistantTiming; label: string }[] = [
  { value: "fresh", label: "Свежее" },
  { value: "dried", label: "Высохло" },
  { value: "washed", label: "Замывали" },
];

const MAX_STEPS = 2;
const MAX_MATERIALS = 4;
const MAX_FOLLOW_UPS = 3;

function trackCta(destination: string) {
  trackEvent({
    entityType: "page",
    entityId: "/",
    eventType: "cta",
    metadata: { placement: "home.assistant", ctaType: destination },
  });
}

/**
 * Компактный ответ ИИ-технолога в hero: вердикт, заключение, первые шаги и два пути.
 * Полный разбор (смета, компании, товары) — на /assistant по ссылке «Полный разбор».
 */
export default function HeroAnswerCard() {
  const { query, context, setTiming, setMaterial, ask, loading, answer } = useHeroAssistant();

  if (loading && !answer) return <HeroAnswerSkeleton />;
  if (!answer) return null;

  const { verdict, solution, steps, warnings, materialOptions, followUpQuestions } = answer;
  const visibleSteps = answer.firstAid ? steps.filter((step) => step.instruction !== answer.firstAid) : steps;
  const fullHref = buildAssistantHref(query, context.timing, { material: context.material });
  const hasProtocolPage = Boolean(solution && !solution.isGuide);
  const protocolHref = hasProtocolPage ? `/solutions/${solution!.slug}` : "/solutions";

  function askWith(patch: HeroAskContext) {
    const next: HeroAskContext = { ...context, ...patch };
    if (patch.timing !== undefined) setTiming(patch.timing);
    if (patch.material !== undefined) setMaterial(patch.material);
    ask(query, next);
  }

  /** Чип «Состояние»: переключение снимает выбор, повторный клик по активному — тоже. */
  function toggleTiming(value: AssistantTiming) {
    askWith({ timing: context.timing === value ? undefined : value });
  }

  function toggleMaterial(value: string) {
    askWith({ material: context.material === value ? undefined : value });
  }

  return (
    <div className="glass flex flex-col overflow-hidden rounded-panel">
      <div className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            <span className="sm:hidden">ИИ-технолог</span>
            <span className="hidden sm:inline">ИИ-технолог · ответ по протоколам</span>
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-foreground">«{query}»</p>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">Предварительный разбор — проверьте средство на скрытом участке.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-teal" aria-label="Обновляю ответ" />}
          <HeroAnswerClose />
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        {/* Светофор-вердикт */}
        <div
          className={cn(
            "rounded-control border p-3.5",
            verdict.recommendation === "diy"
              ? "border-success/30 bg-success/10"
              : verdict.recommendation === "pro"
                ? "border-danger/30 bg-danger/10"
                : "border-star/35 bg-star/15"
          )}
        >
          <p
            className={cn(
              "flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide",
              verdict.recommendation === "diy"
                ? "text-success"
                : verdict.recommendation === "pro"
                  ? "text-danger"
                  : "text-star"
            )}
          >
            {verdict.recommendation === "diy" ? (
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {verdict.badge}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-foreground/90 sm:text-sm">{verdict.summary}</p>
        </div>

        {solution && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {solution.title}
          </p>
        )}

        {answer.firstAid && (
          <div className="rounded-control border border-lime/40 bg-lime/12 p-3">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-ink/70">
              Сделайте сейчас
            </p>
            <p className="mt-1.5 text-[13px] font-semibold leading-5 text-foreground sm:text-sm sm:leading-6">{answer.firstAid}</p>
          </div>
        )}

        {/* Два пути */}
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={protocolHref}
            onClick={() => trackCta("protocol")}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control bg-lime px-1.5 text-[12px] whitespace-nowrap font-semibold text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.98] sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Check className="hidden h-4 w-4 sm:inline" aria-hidden />
            {hasProtocolPage ? "Сделать самому" : "Все протоколы"}
          </Link>
          <Link
            href="/rating"
            onClick={() => trackCta("rating")}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-border bg-card px-1.5 text-[12px] whitespace-nowrap font-semibold text-foreground transition-colors hover:border-ink/40 sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Flame className="hidden h-4 w-4 sm:inline" aria-hidden />
            Вызвать мастера
          </Link>
        </div>

        <UsefulnessFeedback
          entityId="/"
          placement="home.assistant"
          solutionId={solution?.slug}
          title="Ответ был полезен?"
        />

        {/* Запреты — до инструкций */}
        {warnings.length > 0 && (
          <div className="rounded-control border border-danger/30 bg-danger/5 p-3">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-danger">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Чего делать нельзя
            </p>
            <ul className="mt-2 space-y-1 text-xs leading-5 text-foreground/90">
              {warnings.slice(0, 3).map((w) => (
                <li key={w} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Первые шаги протокола */}
        {visibleSteps.length > 0 && (
          <ol className="space-y-2">
            {visibleSteps.slice(0, MAX_STEPS).map((step, index) => (
              <li key={step.order} className="flex gap-2.5 text-sm leading-6 text-foreground">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-teal/35 bg-teal/10 font-data text-xs font-bold text-teal">
                  {step.order}
                </span>
                <span className="min-w-0">
                  {step.instruction}
                  {step.tip && (
                    <span className="mt-1 block rounded-control border border-teal/20 bg-teal/5 px-2.5 py-1 text-xs leading-5 text-foreground/90">
                      <strong className="font-semibold text-teal">Нюанс:</strong> {step.tip}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
        {visibleSteps.length > MAX_STEPS && (
          <p className="text-xs text-muted-foreground">
            Всего {pluralize(visibleSteps.length, ["шаг", "шага", "шагов"])} — полный чек-лист на странице протокола.
          </p>
        )}

        <details className="rounded-control border border-border/70 bg-muted/25 p-3.5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground [&::-webkit-details-marker]:hidden">
            Почему так
            <span className="normal-case tracking-normal text-teal">Развернуть разбор</span>
          </summary>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-foreground/90">{answer.text}</p>
        </details>


        {/* Уточнение состояния пятна и материала — перезапрашивает ответ */}
        <div className="space-y-2 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
              <Clock className="h-3 w-3" aria-hidden /> Состояние:
            </span>
            {TIMING_CHIPS.map((chip) => {
              const active = context.timing === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => toggleTiming(chip.value)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-11 rounded-full border px-3 py-2 text-xs font-medium transition-colors sm:min-h-8 sm:px-2.5 sm:py-0",
                    active
                      ? "border-teal bg-teal text-teal-foreground"
                      : "border-border bg-card/70 text-muted-foreground hover:border-teal/40 hover:text-foreground"
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          {materialOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-muted-foreground">Покрытие:</span>
              {materialOptions.slice(0, MAX_MATERIALS).map((mat) => {
                const active = context.material === mat;
                return (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => toggleMaterial(mat)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-11 rounded-full border px-3 py-2 text-xs font-medium transition-colors sm:min-h-8 sm:px-2.5 sm:py-0",
                      active
                        ? "border-teal bg-teal text-teal-foreground"
                        : "border-border bg-card/70 text-muted-foreground hover:border-teal/40 hover:text-foreground"
                    )}
                  >
                    {mat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={fullHref}
            onClick={() => trackCta("full")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
          >
            Полный разбор: смета и мастера вашего города
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
          <Link
            href="/assistant"
            onClick={() => trackCta("assistant_page")}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Открыть ИИ-технолога
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        {/* Уточняющие вопросы */}
        {followUpQuestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
            {followUpQuestions.slice(0, MAX_FOLLOW_UPS).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  trackCta("follow_up");
                  ask(q);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-teal/40 hover:bg-teal/5 hover:text-teal"
              >
                <Sparkles className="h-3 w-3 shrink-0 text-teal" aria-hidden />
                {q}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
