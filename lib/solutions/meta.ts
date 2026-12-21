import type { DiyStep, Solution, SolutionAudience, SolutionProblemType, SolutionSeverity, SolutionSurface } from "@/lib/types";

/** Человекочитаемые подписи для фасетов графа решений — единый источник для фильтров, карточек и SEO. */

export const PROBLEM_TYPE_LABELS: Record<SolutionProblemType, string> = {
  stain: "Пятна",
  odor: "Запахи",
  scale: "Налёт и камень",
  postrenovation: "После ремонта",
  general: "Уборка",
};

export const SURFACE_LABELS: Record<SolutionSurface, string> = {
  upholstery: "Мебель",
  mattress: "Матрас",
  carpet: "Ковёр",
  floor: "Пол",
  window: "Окна",
  facade: "Фасад",
  kitchen: "Кухня",
  bathroom: "Ванная",
  wall: "Стены и обои",
  other: "Другое",
};

/** Что боится испортить человек (винительный падеж) — для мостика «сделать самому → мастер». */
export const SURFACE_RISK_LABELS: Record<SolutionSurface, string> = {
  upholstery: "обивку",
  mattress: "матрас",
  carpet: "ковёр",
  floor: "покрытие пола",
  window: "стекло или раму",
  facade: "фасад",
  kitchen: "поверхность",
  bathroom: "плитку или сантехнику",
  wall: "обои или стену",
  other: "поверхность",
};

export const SEVERITY_LABELS: Record<SolutionSeverity, string> = {
  fresh: "Свежее",
  set: "Застарелое",
  extreme: "Сложный случай",
};

export const AUDIENCE_LABELS: Record<SolutionAudience, string> = {
  b2c: "Для дома",
  b2b: "Для бизнеса",
  both: "Дом и бизнес",
};

const ACCUSATIVE_PHRASE_REPLACEMENTS: [RegExp, string][] = [
  [/^чёрная плесень/i, "чёрную плесень"],
  [/^белая накипь/i, "белую накипь"],
  [/^красная икра/i, "красную икру"],
  [/^смола/i, "смолу"],
  [/^сажа/i, "сажу"],
  [/^жвачка/i, "жвачку"],
  [/шариковая ручка/i, "шариковую ручку"],
];

function accusativeObjectPhrase(text: string): string {
  return ACCUSATIVE_PHRASE_REPLACEMENTS.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text
  );
}

/** Заголовок-запрос «Как убрать …»; для уборки помещений название уже действие, префикс не добавляется. */
export function howToTitle(solution: Pick<Solution, "title" | "problemType">): string {
  if (solution.problemType === "general") return solution.title;
  const lowered = `${solution.title.charAt(0).toLowerCase()}${solution.title.slice(1)}`;
  return `Как убрать ${accusativeObjectPhrase(lowered)}`;
}

export const PROBLEM_TYPES = Object.keys(PROBLEM_TYPE_LABELS) as SolutionProblemType[];
export const SURFACES = Object.keys(SURFACE_LABELS) as SolutionSurface[];

export function isProblemType(value: string | null | undefined): value is SolutionProblemType {
  return !!value && value in PROBLEM_TYPE_LABELS;
}

export function isSurface(value: string | null | undefined): value is SolutionSurface {
  return !!value && value in SURFACE_LABELS;
}

/** SEO/OG-title протокола: высокоинтентный запрос пользователя вместо длинного редакционного названия. */
export function solutionMetaTitle(solution: Solution): string {
  const topic = solution.searchKeywords[0] ?? solution.title;
  const capitalized = `${topic.charAt(0).toUpperCase()}${topic.slice(1)}`;
  const fullSuffix = capitalized.startsWith("Как ") ? ": самому или с мастером" : ": убрать самому или с мастером";
  const compactSuffix = ": дома или мастер";
  // В title-template добавляется « | ChistoLab». Длинный суффикс не должен вытеснять
  // сам поисковый запрос: на длинных ключах лучше точная фраза + бренд, чем усечённый запрос.
  const titleBudget = 60 - " | ChistoLab".length;
  if (capitalized.length + fullSuffix.length <= titleBudget) return `${capitalized}${fullSuffix}`;
  if (capitalized.length + compactSuffix.length <= titleBudget) return `${capitalized}${compactSuffix}`;
  return capitalized;
}

/** Короткое описание для карточек и meta description — первый шаг протокола без хвоста. */
export function solutionSummary(solution: { diySteps?: DiyStep[]; whenToCallPro: string }, maxLength = 150): string {
  const first = solution.diySteps?.[0]?.instruction ?? solution.whenToCallPro;
  if (first.length <= maxLength) return first;
  const cut = first.slice(0, maxLength);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/** Похожие решения: сначала та же поверхность, затем тот же тип проблемы, затем та же категория. */
export function relatedSolutions(solution: Solution, all: Solution[], limit = 3): Solution[] {
  const others = all.filter((s) => s.slug !== solution.slug);
  const score = (s: Solution) =>
    (s.surface === solution.surface ? 4 : 0) +
    (s.problemType === solution.problemType ? 2 : 0) +
    (s.relatedCategory && s.relatedCategory === solution.relatedCategory ? 1 : 0);
  return others
    .map((s) => ({ s, score: score(s) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ s }) => s);
}
