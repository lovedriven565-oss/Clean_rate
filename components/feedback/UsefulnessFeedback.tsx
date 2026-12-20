"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Check, ThumbsDown, ThumbsUp } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

type Vote = "useful" | "not_useful";

const subscribe = () => () => {};

const NEGATIVE_REASONS: { value: string; label: string }[] = [
  { value: "not_my_material", label: "Не мой материал" },
  { value: "did_not_help", label: "Не помогло" },
  { value: "too_complex", label: "Слишком сложно" },
  { value: "missing_media", label: "Не хватает фото/видео" },
  { value: "need_pro", label: "Нужен мастер" },
];

interface UsefulnessFeedbackProps {
  /** Стабильный ключ страницы/ответа, например /solutions/vino-na-divane или /assistant. */
  entityId: string;
  placement: string;
  solutionId?: string;
  title?: string;
  className?: string;
}

/**
 * Zero-PII оценка полезности. Без свободного текста: только vote + машинная причина,
 * чтобы сигнал можно было безопасно агрегировать в очередь улучшений протоколов.
 */
export function UsefulnessFeedback({ entityId, placement, solutionId, title = "Было полезно?", className }: UsefulnessFeedbackProps) {
  const storageKey = useMemo(() => `ch_feedback:${placement}:${entityId}:${solutionId ?? "none"}`, [placement, entityId, solutionId]);
  const [selection, setSelection] = useState<{ key: string; vote: Vote; reason: string | null } | null>(null);
  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }, [storageKey]);
  const getServerSnapshot = useCallback(() => null, []);
  const savedRaw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const saved = useMemo(() => {
    if (!savedRaw) return null;
    try {
      return JSON.parse(savedRaw) as { vote?: Vote; reason?: string | null };
    } catch {
      return null;
    }
  }, [savedRaw]);

  const currentSelection = selection?.key === storageKey ? selection : null;
  const vote = currentSelection?.vote ?? (saved?.vote === "useful" || saved?.vote === "not_useful" ? saved.vote : null);
  const reason = currentSelection?.reason ?? (typeof saved?.reason === "string" ? saved.reason : null);

  function persist(nextVote: Vote, nextReason?: string | null) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ vote: nextVote, reason: nextReason ?? null }));
    } catch {
      // не критично: событие уже ушло в аналитику
    }
  }

  function send(step: "vote" | "reason", result: string, reasonValue?: string) {
    trackEvent({
      entityType: "page",
      entityId,
      eventType: "feedback",
      metadata: {
        placement,
        result,
        step,
        ...(solutionId ? { solutionId } : {}),
        ...(reasonValue ? { reason: reasonValue } : {}),
      },
    });
  }

  function choose(nextVote: Vote) {
    if (vote) return;
    setSelection({ key: storageKey, vote: nextVote, reason: null });
    persist(nextVote);
    send("vote", nextVote);
  }

  function chooseReason(value: string) {
    if (!vote || vote !== "not_useful" || reason) return;
    setSelection({ key: storageKey, vote, reason: value });
    persist(vote, value);
    send("reason", "not_useful", value);
  }

  const done = vote === "useful" || Boolean(reason);

  return (
    <section aria-label={title} className={cn("rounded-control border border-border/75 bg-card/78 p-3.5", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
        <div className="flex items-center gap-1.5" role="group" aria-label="Оценить полезность">
          <button
            type="button"
            onClick={() => choose("useful")}
            disabled={Boolean(vote)}
            aria-pressed={vote === "useful"}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors",
              vote === "useful"
                ? "border-success/35 bg-success/12 text-success"
                : "border-border bg-background/70 text-foreground hover:border-success/45 hover:text-success",
              vote && vote !== "useful" && "opacity-45"
            )}
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
            Да
          </button>
          <button
            type="button"
            onClick={() => choose("not_useful")}
            disabled={Boolean(vote)}
            aria-pressed={vote === "not_useful"}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors",
              vote === "not_useful"
                ? "border-star/40 bg-star/15 text-star"
                : "border-border bg-background/70 text-foreground hover:border-star/50 hover:text-star",
              vote && vote !== "not_useful" && "opacity-45"
            )}
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden />
            Нет
          </button>
        </div>
        {done && (
          <p className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-success" aria-hidden />
            Спасибо, сигнал сохранён
          </p>
        )}
      </div>

      {vote === "not_useful" && !reason && (
        <div className="mt-3 border-t border-border/70 pt-3">
          <p className="text-xs text-muted-foreground">Что именно не подошло? Один тег — без личных данных.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {NEGATIVE_REASONS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => chooseReason(item.value)}
                className="min-h-11 rounded-full border border-border/80 bg-background/75 px-3.5 py-2 text-xs font-medium text-foreground/85 transition-colors hover:border-star/45 hover:text-star"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
