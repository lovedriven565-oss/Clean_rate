/** Сырые строки feedback-событий из analytics_events. */
export interface UsefulnessEventCount {
  entityId: string;
  solutionId: string;
  result: string;
  reason: string;
  step: string;
  count: number;
}

export interface UsefulnessTopic {
  key: string;
  entityId: string;
  solutionId: string;
  useful: number;
  notUseful: number;
  total: number;
  /** Доля негативных оценок, 0–100; null — оценок ещё нет. */
  negativeShare: number | null;
  reasons: { reason: string; count: number }[];
}

/** Агрегирует vote и reason отдельно: reason не должен удваивать отрицательную оценку. */
export function aggregateUsefulness(rows: UsefulnessEventCount[], limit = 8): UsefulnessTopic[] {
  const topics = new Map<string, UsefulnessTopic>();

  for (const row of rows) {
    // Контекст важен: промах ИИ на главной и проблема полного протокола — разные очереди исправлений.
    const key = `${row.solutionId || row.entityId}@${row.entityId}`;
    const topic = topics.get(key) ?? {
      key,
      entityId: row.entityId,
      solutionId: row.solutionId,
      useful: 0,
      notUseful: 0,
      total: 0,
      negativeShare: null,
      reasons: [],
    };
    const count = Number(row.count) || 0;

    if (row.step === "reason") {
      if (row.reason) {
        const existing = topic.reasons.find((item) => item.reason === row.reason);
        if (existing) existing.count += count;
        else topic.reasons.push({ reason: row.reason, count });
      }
    } else if (row.result === "useful") {
      topic.useful += count;
    } else if (row.result === "not_useful") {
      topic.notUseful += count;
    }

    topics.set(key, topic);
  }

  return [...topics.values()]
    .map((topic) => {
      const total = topic.useful + topic.notUseful;
      return {
        ...topic,
        total,
        negativeShare: total > 0 ? Math.round((topic.notUseful / total) * 100) : null,
        reasons: topic.reasons.sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason)),
      };
    })
    .filter((topic) => topic.total > 0)
    .sort((a, b) => b.notUseful - a.notUseful || b.total - a.total || a.key.localeCompare(b.key, "ru"))
    .slice(0, limit);
}
