/**
 * AI-консультант ChistoLab.
 *
 * Архитектурный инвариант: модель НЕ генерирует советы свободно — она
 * формулирует ответ строго по фактам найденных проверенных протоколов.
 * Если протокола нет, ответ честно сообщает об этом и предлагает выбор поверхности.
 * Продукты с productId дополнительно проходят гейт безопасности (pH/поверхности),
 * как и реклама.
 *
 * Без AI-биндинга endpoint работает в детерминированном режиме:
 * отдаёт структурированный ответ, собранный из данных протокола и контекста триажа.
 */

import { checkProductSafety, hasVerifiedCompatibility } from "@/lib/ads/eligibility";
import { ASSISTANT_GUIDES } from "@/lib/assistant/guides";
import { relatedSolutions, SURFACE_LABELS, SEVERITY_LABELS } from "@/lib/solutions/meta";
import { getSolutionAnswerGuide } from "@/lib/solutions/answer-engine";
import { hasUnspecifiedProblemQuery, mergeRanked, rankSolutions, rankSolutionsByTokensDetailed, highRiskObjectGroupsForText, sharesHighRiskObjectGroup } from "@/lib/search/rank";
import { EMBEDDING_MODEL, SEMANTIC_THRESHOLD, type SemanticEnv } from "@/lib/search/semantic";
import type {
  CategoryId,
  DiyStep,
  IntentKeyword,
  PriceEstimate,
  ProductSafetyProfile,
  Solution,
  SolutionProblemType,
  SolutionProduct,
  SolutionSeverity,
  SolutionSurface,
} from "@/lib/types";
import { classifyIntent } from "@/lib/search/intent-router";
import { pluralize } from "@/lib/format";

/**
 * LLM переформулирует и адаптирует строго факты протокола под ситуацию пользователя.
 * Llama 4 Scout: ~×7 дешевле 70B на выходе при сопоставимом качестве суммаризации
 * и мультимодальная (задел под фото-диагностику).
 */
export const ANSWER_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
/** Быстрая резервная модель Workers AI на случай перегрузки или таймаута основной. */
export const FALLBACK_ANSWER_MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";

export type AssistantTiming = "fresh" | "dried" | "washed";

/** Безопасный парсер параметра `?timing=` из URL (принимает только `fresh | dried | washed`). */
export function parseAssistantTiming(raw: string | null | undefined): AssistantTiming | undefined {
  if (raw === "fresh" || raw === "dried" || raw === "washed") return raw;
  return undefined;
}

/** Строит ссылку на страницу ИИ-технолога `/assistant` с запросом `q` и состоянием пятна `timing`. */
export function buildAssistantHref(
  query: string,
  timing?: AssistantTiming,
  context?: Pick<AssistantContext, "material">
): string {
  const trimmed = query.trim();
  const params = new URLSearchParams();
  if (trimmed) params.set("q", trimmed);
  if (timing) params.set("timing", timing);
  const material = context?.material?.trim();
  if (material) params.set("material", material);
  const qs = params.toString();
  return qs ? `/assistant?${qs}` : "/assistant";
}

export interface AssistantContext {
  /** Давность пятна или факт предварительного замывания бытовой химией */
  timing?: AssistantTiming;
  /** Уточнённый материал покрытия (например: «Велюр или флок», «Натуральный мрамор / камень») */
  material?: string;
  /** Явно выбранный пользователем протокол из предложенных альтернатив */
  solutionSlug?: string;
  /** Код страны (BY/RU/KZ) для включения региональной сметы в контекст ответа */
  countryCode?: string;
}

export interface AssistantProduct {
  id?: string;
  brandId?: string;
  brandName?: string;
  productId?: string;
  productName?: string;
  role: "recommended" | "alternative";
  note?: string;
  ph?: number;
  /** true — состав прошёл гейт безопасности по паспорту продукта. */
  verified: boolean;
}

export interface AssistantAlternative {
  id: string;
  slug: string;
  title: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
}

export interface AssistantVerdict {
  recommendation: "diy" | "caution" | "pro";
  badge: string;
  summary: string;
}

export interface AssistantSolutionSummary {
  id: string;
  slug: string;
  title: string;
  surface: SolutionSurface;
  material?: string;
  problemType: SolutionProblemType;
  severity: SolutionSeverity;
  relatedCategory?: CategoryId | null;
  diyCostNote?: string;
  proTimeNote?: string;
  whenToCallPro: string;
  /** true — базовая технологическая карта (гид) без отдельной страницы /solutions/[slug] */
  isGuide?: boolean;
}

export interface AssistantAnswer {
  /** answer — LLM-сформулированный текст; protocol — детерминированная выжимка; empty — нет данных. */
  mode: "answer" | "protocol" | "empty";
  text: string;
  verdict: AssistantVerdict;
  firstAid?: string;
  solution?: AssistantSolutionSummary;
  steps: DiyStep[];
  products: AssistantProduct[];
  warnings: string[];
  alternatives: AssistantAlternative[];
  materialOptions: string[];
  followUpQuestions: string[];
  confidence: number;
  /** true — deterministic refusal по опасной бытовой химии; не является пробелом контентной базы. */
  safetyRefusal?: boolean;
  /** true — ответ собран фото-триажем из проверенной базы (не свободный LLM-текст). */
  viaPhoto?: boolean;
}

/** Ответ-заглушка при сбое сети или API: одинаков для полной панели и компактной карточки в hero. */
export function buildAssistantErrorAnswer(): AssistantAnswer {
  return {
    mode: "empty",
    text: "Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.",
    verdict: {
      recommendation: "caution",
      badge: "Временная ошибка связи",
      summary: "Попробуйте отправить запрос повторно или выберите один из готовых сценариев ниже.",
    },
    steps: [],
    products: [],
    warnings: [],
    alternatives: [],
    materialOptions: [],
    followUpQuestions: [
      "Как помыть окна без разводов",
      "Пятно красного вина или сока на диване",
      "Запах в холодильнике — чем помыть внутри",
    ],
    confidence: 0,
  };
}

const RETRIEVAL_TOP_K = 3;

const SURFACE_MATERIAL_OPTIONS: Record<SolutionSurface, string[]> = {
  upholstery: ["Велюр или флок", "Рогожка или шенилл", "Светлая обивка", "Кожа / замша / нубук"],
  mattress: ["Трикотажный чехол", "Жаккард", "Наполнитель кокос / ППУ", "Детский матрас"],
  carpet: ["Синтетический ворс", "Шерсть / шёлк ручной работы", "Длинный ворс (шегги)", "Коммерческий ковролин"],
  floor: ["Керамогранит / плитка", "Натуральный мрамор / камень", "Ламинат / паркет", "Кварцвинил / линолеум"],
  window: ["Стеклопакет и белый ПВХ", "Ламинированный / тёмный профиль", "Панорамное остекление", "Тонированное стекло"],
  facade: ["Керамогранит / камень", "Оштукатуренный фасад", "Витринное остекление"],
  kitchen: ["Нержавеющая сталь", "Алюминиевая сетка фильтра", "Глянцевый / МДФ фасад", "Керамический фартук"],
  bathroom: ["Стекло и хромированная латунь", "Чёрная матовая сантехника (PVD)", "Цементные швы и силикон", "Акрил / эмаль ванны"],
  wall: ["Бумажные обои", "Флизелиновые обои", "Виниловые / моющиеся обои", "Окрашенные стены"],
  other: ["Коммерческий ковролин", "Офисная мебель и оргтехника", "Стеклянные перегородки"],
};

const DELICATE_MATERIAL_RE = /велюр|флок|кож|замш|нубук|шерст|шелк|шёлк|мрамор|камен|ламинат|паркет|алюмин|глянц|черн|pvd|акрил|эмал/i;
const SUEDE_MATERIAL_RE = /замш|нубук/i;

function inferMaterialFromQuery(query: string): string | undefined {
  if (SUEDE_MATERIAL_RE.test(query)) return "Замша / нубук";
  return undefined;
}

function isUnsupportedSuedeMaterial(solution: Solution, context?: AssistantContext): boolean {
  const requestedMaterial = context?.material ?? "";
  return SUEDE_MATERIAL_RE.test(requestedMaterial) && !SUEDE_MATERIAL_RE.test(solution.material ?? "");
}

function buildUnsupportedSuedeAnswer(query: string, solution: Solution, context?: AssistantContext): string {
  const material = context?.material ?? "замша / нубук";
  const isShoes = /кроссовк|кеды|кед\b|обув/i.test([solution.title, ...(solution.searchKeywords ?? [])].join(" "));
  const safeMinimum = isShoes
    ? "До обращения к мастеру безопасен только сухой минимум: уберите пыль специальной щёткой для замши без смачивания и не трите пятно. Жирные пятна, разводы после воды и запах внутри лучше отдать в чистку обуви."
    : solution.surface === "upholstery"
      ? "До обращения к мастеру безопасен только сухой минимум: не мочите обивку, не трите пятно и аккуратно уберите сухую пыль мягкой салфеткой или щёткой для замши. Пятна, разводы после воды и запах лучше доверить мастеру по химчистке кожи и замши."
      : "До обращения к мастеру безопасен только сухой минимум: не мочите материал, не трите пятно и аккуратно уберите сухую пыль мягкой салфеткой или щёткой для замши. Влажную чистку должен подбирать профильный мастер после осмотра.";

  return [
    `Запрос «${query}» касается деликатной группы материалов (${material}), где замша и нубук требуют отдельного сухого ухода. Протокол «${solution.title}» создан для: ${solution.material}.`,
    "Поэтому влажные шаги из этого протокола не показываем: если материал действительно замша или нубук, вода и мыльная пена оставляют разводы, залипают ворс и могут дать жёсткие пятна.",
    safeMinimum,
  ].join("\n\n");
}

export function getMaterialOptions(surface: SolutionSurface): string[] {
  return SURFACE_MATERIAL_OPTIONS[surface] ?? SURFACE_MATERIAL_OPTIONS.other;
}

const FOOTWEAR_RE = /обув|ботинк|кроссовк|кеды|сапог|туфл/i;
const FOOTWEAR_MATERIAL_OPTIONS = ["Гладкая кожа / экокожа", "Замша / нубук"];

function isFootwearSolution(solution: Solution): boolean {
  return FOOTWEAR_RE.test([solution.title, solution.material ?? "", ...(solution.searchKeywords ?? [])].join(" "));
}

/** Уточнения материала строятся от конкретного протокола: универсальный fallback
 * surface=other не должен предлагать офисные поверхности для обуви. */
export function getSolutionMaterialOptions(solution: Solution): string[] {
  if (solution.surface === "other" && isFootwearSolution(solution)) return FOOTWEAR_MATERIAL_OPTIONS;
  return getMaterialOptions(solution.surface);
}

const MATERIAL_STOP_TOKENS = new Set(["или", "и", "на", "для", "без", "под", "над", "покрытие", "материал"]);
const TASK_CONTEXT_TOKENS = new Set([
  ...MATERIAL_STOP_TOKENS,
  "от",
  "как",
  "убрать",
  "очистить",
  "пятно",
  "пятна",
  "следы",
  "разводы",
  "белые",
  "ковер",
  "ковре",
  "обувь",
  "обуви",
  "сапоги",
  "сапогах",
]);

function materialTokens(value: string): string[] {
  return value
    .toLowerCase()
    .replaceAll("ё", "е")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 2 && !MATERIAL_STOP_TOKENS.has(token));
}

function scoreSolutionMaterialMatch(requestedMaterial: string, solution: Solution): number {
  const candidate = (solution.material ?? "").toLowerCase().replaceAll("ё", "е");
  if (!candidate) return 0;
  let score = 0;
  for (const token of materialTokens(requestedMaterial)) {
    if (candidate.includes(token)) score += token.length >= 5 ? 2 : 1;
  }
  if (SUEDE_MATERIAL_RE.test(requestedMaterial) && SUEDE_MATERIAL_RE.test(candidate)) score += 4;
  return score;
}

function taskEvidenceTokens(solution: Solution): Set<string> {
  return new Set(
    [solution.title, ...(solution.searchKeywords ?? [])]
      .join(" ")
      .toLowerCase()
      .replaceAll("ё", "е")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((token) => token.length > 2 && !TASK_CONTEXT_TOKENS.has(token))
  );
}

function sharesTaskEvidence(reference: Solution, candidate: Solution): boolean {
  if (reference.problemType !== candidate.problemType || reference.surface !== candidate.surface) return false;
  const referenceTokens = taskEvidenceTokens(reference);
  for (const token of taskEvidenceTokens(candidate)) {
    if (referenceTokens.has(token)) return true;
  }
  return false;
}

/** Если пользователь уточнил материал после первого ответа, среди уже релевантных
 * retrieved-протоколов выбираем вариант именно для этого материала (например,
 * соль на обуви: гладкая кожа ≠ замша/нубук), а не блокируем влажный протокол.
 * Перестановка разрешена только внутри одной задачи: общий материал ковра не должен
 * заменять протокол смолы протоколом воска/жвачки. */
function prioritizeMaterialMatch(ordered: Solution[], material?: string): Solution[] {
  if (!material || ordered.length < 2) return ordered;
  const reference = ordered[0];
  const scores = ordered.map((solution) => scoreSolutionMaterialMatch(material, solution));
  let bestIndex = 0;
  for (let index = 1; index < ordered.length; index += 1) {
    if (!sharesTaskEvidence(reference, ordered[index])) continue;
    if (scores[index] > scores[bestIndex]) bestIndex = index;
  }
  if (bestIndex === 0 || scores[bestIndex] < scores[0] + 2) return ordered;
  return [ordered[bestIndex], ...ordered.slice(0, bestIndex), ...ordered.slice(bestIndex + 1)];
}

export function getFollowUpQuestions(solution: Solution): string[] {
  switch (solution.problemType) {
    case "stain":
      return [
        `Что делать, если пятно (${solution.title.toLowerCase()}) уже высохло и остался ореол?`,
        `Мы уже замывали пятно мылом или Ванишем — как теперь убрать развод?`,
        `Какое средство безопасно для деликатного покрытия (${solution.material ?? SURFACE_LABELS[solution.surface].toLowerCase()})?`,
      ];
    case "odor":
      return [
        "Почему запах возвращается после обычной стирки или уксуса?",
        "Поможет ли энзимный спрей, если пятно старое и ушло в наполнитель?",
        "В каких случаях нужна промывка экстрактором или озонирование?",
      ];
    case "scale":
      return [
        "Как убрать налёт и не испортить хром или чёрное матовое покрытие?",
        "Чем отличается удаление свежего налёта от въевшегося водного камня?",
        "Как защитить поверхность, чтобы налёт и плесень не появлялись снова?",
      ];
    case "postrenovation":
      return [
        "Как понять, какая затирка на плитке — цементная или эпоксидная?",
        "Чем оттереть засохший скотч и клей, чтобы не поцарапать поверхность?",
        "Когда после ремонта выгоднее вызвать бригаду с роторной машиной и водососом?",
      ];
    default:
      return [
        "Что сделать в первую очередь, чтобы не закрепить загрязнение?",
        "Какие бытовые средства категорически нельзя применять в этой задаче?",
        "В каком случае домашняя чистка не поможет и нужен мастер?",
      ];
  }
}

/**
 * Извлекает текст ответа модели из результата ai.run.
 * Workers AI может вернуть как простую форму `{ response: "text" }`,
 * так и OpenAI-совместимую `chat.completion`, где текст лежит в
 * `choices[0].message.content`, а `response` — распарсенный объект.
 */
function extractAiText(result: unknown): string | null {
  if (!result || typeof result !== "object") return null;
  const r = result as {
    response?: unknown;
    choices?: { message?: { content?: unknown } }[];
  };
  if (typeof r.response === "string" && r.response.trim()) return r.response.trim();
  const content = r.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) return content.trim();
  if (r.response && typeof r.response === "object") {
    try {
      return JSON.stringify(r.response);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Вызывает Workers AI с каскадным переключением на быструю резервную модель,
 * если основная модель вернула ошибку или пустой ответ.
 */
async function runChatCompletionWithFallback(
  ai: Ai,
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  maxTokens: number,
  temperature: number
): Promise<string | null> {
  const models = [ANSWER_MODEL, FALLBACK_ANSWER_MODEL];
  for (const model of models) {
    try {
      const result = await ai.run(model as Parameters<Ai["run"]>[0], {
        messages,
        max_tokens: maxTokens,
        temperature,
      });
      const text = extractAiText(result);
      if (text) return text;
    } catch (err) {
      console.error(`[assistant:ai_model_error:${model}]`, err);
    }
  }
  return null;
}

/**
 * LLM-классификатор запасного уровня: если ни векторный поиск, ни словарь,
 * ни морфологический токен-ранкер не нашли протокол (нестандартная бытовая формулировка),
 * просим модель сопоставить вопрос со списком проверенных протоколов.
 */
async function matchSolutionWithLlm(
  ai: Ai,
  query: string,
  solutions: Solution[]
): Promise<Solution | null> {
  if (solutions.length === 0) return null;
  try {
    const catalog = solutions
      .map((s) => `- ${s.id}: ${s.title} (${SURFACE_LABELS[s.surface]}, ${s.material ?? s.problemType})`)
      .join("\n");
    const result = await ai.run(ANSWER_MODEL, {
      messages: [
        {
          role: "system",
          content:
            "Ты — классификатор задач чистки ChistoLab. Выбери ОДИН идентификатор протокола из списка ниже, только если он прямо или химически применим к вопросу пользователя (тип загрязнения/запаха и поверхность совместимы). Если подходящего протокола нет, запрос про другой источник запаха/пятна или вопрос не связан с уборкой, ответь NONE. Не выбирай просто самый похожий по общим словам. В ответе верни ТОЛЬКО идентификатор или NONE, без других слов.",
        },
        {
          role: "user",
          content: `ПРОТОКОЛЫ:\n${catalog}\n\nВОПРОС: ${query}`,
        },
      ],
      max_tokens: 40,
      temperature: 0,
    });
    const raw = extractAiText(result)?.toLowerCase() ?? "";
    const cleaned = raw.replace(/[^a-z0-9-]/g, "");
    return solutions.find((s) => s.id === cleaned || s.slug === cleaned) ?? null;
  } catch {
    return null;
  }
}

/** Объединяет опубликованные SEO-протоколы с базовыми технологическими гидами без дублей по id. */
export function buildKnowledgePool(solutions: Solution[]): Solution[] {
  const publishedSolutions = solutions.filter((s) => s.status === "published");
  const base = publishedSolutions.length > 0 ? publishedSolutions : solutions;
  const existingIds = new Set(base.map((s) => s.id));
  return [...base, ...ASSISTANT_GUIDES.filter((g) => !existingIds.has(g.id))];
}

/**
 * Находит релевантные протоколы: векторный поиск при биндингах,
 * затем классификация по словарю + взвешенный морфологический токен-ранкер
 * (включая базовые технологические карты мойки окон, полов, духовки, холодильника и т.д.),
 * а при нулевом совпадении и наличии AI — семантический выбор протокола через LLM.
 */
export async function retrieveSolutions(
  env: SemanticEnv | null,
  query: string,
  solutions: Solution[],
  keywords: IntentKeyword[]
): Promise<{ solutions: Solution[]; confidence: number }> {
  const pool = buildKnowledgePool(solutions);

  if (env?.AI && env?.VECTORIZE) {
    try {
      const result = await env.AI.run(EMBEDDING_MODEL, { text: [query] });
      const data = (result as { data?: number[][] }).data;
      if (data?.[0]) {
        const found = await env.VECTORIZE.query(data[0], { topK: RETRIEVAL_TOP_K });
        const byId = new Map(pool.map((s) => [s.id, s]));
        const ranked = found.matches
          .filter((m) => m.score >= SEMANTIC_THRESHOLD)
          .map((m) => ({ solution: byId.get(m.id), score: m.score }))
          .filter((m): m is { solution: Solution; score: number } => Boolean(m.solution));
        if (ranked.length > 0) {
          return {
            solutions: ranked.map((m) => m.solution),
            confidence: ranked[0].score,
          };
        }
      }
    } catch (err) {
      console.error("[assistant:retrieve_error]", err);
    }
  }

  const classification = classifyIntent(query, keywords);
  const normalized = query.trim().toLowerCase();
  const tokenMatches = rankSolutionsByTokensDetailed(pool, normalized);
  const byTokens = tokenMatches.filter((match) => !match.weakEvidence).map((match) => match.solution);
  const weakTokenSolutionIds = new Set(tokenMatches.filter((match) => match.weakEvidence).map((match) => match.solution.id));
  // Даже точный keyword-target не должен пересиливать evidence-гейт: лишнее специфичное
  // слово вроде «пластик» может делать broad-протокол холодильника неприменимым.
  const byTarget = rankSolutions(pool, normalized, classification.target).filter((solution) => !weakTokenSolutionIds.has(solution.id));

  // Токен-ранкер учитывает все слова запроса («как помыть окно» → гид мойки окон без разводов,
  // а не узкий послестрой со скотчем), поэтому при отсутствии прямого совпадения solution-ключа
  // первыми идут результаты токен-ранкера.
  // «пятно на диване» без названия вещества не должно насильно становиться винным
  // протоколом даже если старый keyword-target так решил за пользователя: сначала общий гид объекта.
  const preferObjectGuides = hasUnspecifiedProblemQuery(normalized);
  const ranked = preferObjectGuides
    ? mergeRanked(byTokens, byTarget)
    : classification.target?.kind === "solution"
      ? mergeRanked(byTarget, byTokens)
      : mergeRanked(byTokens, byTarget);

  if (ranked.length > 0) {
    const confidence =
      classification.confidence > 0
        ? classification.confidence
        : Math.min(0.88, 0.5 + ranked.length * 0.12);
    return { solutions: ranked.slice(0, RETRIEVAL_TOP_K), confidence };
  }

  // Если детерминированный ранкер нашёл только generic-совпадение («запах + квартира»),
  // не просим LLM насильно выбрать ближайший протокол: она может правдоподобно подставить
  // чужую аварийную инструкцию. Это именно конфликт специфичного запроса со слабой evidence,
  // а не просто неизвестная формулировка, поэтому безопасный ответ — честный пробел базы.
  const weakEvidenceConflict = ranked.length === 0 && tokenMatches.some((match) => match.weakEvidence);

  if (!weakEvidenceConflict && env?.AI && normalized.length >= 3) {
    const llmMatched = await matchSolutionWithLlm(env.AI, query, pool);
    if (llmMatched) {
      const related = relatedSolutions(llmMatched, pool, RETRIEVAL_TOP_K - 1);
      return {
        solutions: [llmMatched, ...related],
        confidence: 0.72,
      };
    }
  }

  return { solutions: [], confidence: 0 };
}

/**
 * Продукты протокола, прошедшие гейт: item с productId обязан пройти
 * checkProductSafety; brandId-only строки — редакционные из проверенного
 * протокола, помечаются verified=false (нет паспорта для проверки pH).
 */
export function filterSafeProducts(
  solution: Solution,
  safetyMap: Map<string, ProductSafetyProfile>
): AssistantProduct[] {
  return (solution.recommendedProducts ?? []).flatMap((sp: SolutionProduct): AssistantProduct[] => {
    const profile = sp.productId ? safetyMap.get(sp.productId) : undefined;
    if (sp.productId) {
      if (!profile) return [];
      const check = checkProductSafety({ product: profile, surface: solution.surface, solution });
      if (!check.safe) return [];
      return [
        {
          id: sp.id,
          brandId: sp.brandId,
          brandName: sp.brandName,
          productId: sp.productId,
          productName: sp.productName ?? profile.name,
          role: sp.role,
          note: sp.note,
          ph: profile.ph,
          verified: hasVerifiedCompatibility(profile, solution.surface, solution.material),
        },
      ];
    }
    return [
      {
        id: sp.id,
        brandId: sp.brandId,
        brandName: sp.brandName,
        productName: sp.productName,
        role: sp.role,
        note: sp.note,
        verified: false,
      },
    ];
  });
}

/** Строит чёткий вердикт «Справитесь сами vs Осторожно vs Нужен мастер» с учётом уточнений пользователя. */
export function buildVerdict(solution: Solution, context?: AssistantContext): AssistantVerdict {
  const timing = context?.timing;
  const material = context?.material ?? "";
  const isDelicate = DELICATE_MATERIAL_RE.test(material);

  if (timing === "washed") {
    return {
      recommendation: "pro",
      badge: "Риск ореола: лучше мастер",
      summary:
        "Повторное замывание часто закрепляет контурный ореол. Надёжнее промыть участок экстрактором с кислотным ополаскиванием.",
    };
  }

  if (timing === "dried") {
    return {
      recommendation: "caution",
      badge: "Въевшееся загрязнение",
      summary:
        "Не трите силой: дайте составу время. Если после 1–2 подходов след остаётся, остановитесь и вызовите мастера.",
    };
  }

  if (isDelicate) {
    return {
      recommendation: "caution",
      badge: "Деликатное покрытие: нужен тест",
      summary: `Сначала проверьте состав на скрытом участке «${material}», затем строго соблюдайте ограничения ниже.`,
    };
  }

  if (solution.severity === "extreme") {
    return {
      recommendation: "caution",
      badge: "Сложная задача: оцените масштаб",
      summary: `${solution.whenToCallPro}`,
    };
  }

  if (solution.severity === "set") {
    return {
      recommendation: "caution",
      badge: "Въевшееся загрязнение",
      summary: `Нужна точная выдержка и 1–2 бережных повтора. Не усиливайте химию и не трите силой.`,
    };
  }

  return {
    recommendation: "diy",
    badge: "Можно вывести дома",
    summary: `${pluralize(solution.diySteps.length, ["шаг", "шага", "шагов"])}${solution.diyCostNote ? ` · бюджет: ${solution.diyCostNote}` : ""}. Начните с первого действия и не нарушайте запреты.`,
  };
}

function hasSofteningChemistryInFirstSteps(solution: Solution): boolean {
  return solution.diySteps
    .slice(0, 2)
    .some((step) => /нанес|состав|раствор|пен[аыу]?|средств/i.test(`${step.instruction} ${step.tip ?? ""}`));
}

/** Дополнительные предупреждения, если пользователь уточнил стадию пятна или капризный материал. */
export function buildContextualWarnings(solution: Solution, context?: AssistantContext): string[] {
  const extra: string[] = [];
  if (context?.timing === "washed") {
    extra.push(
      "Вы уже замывали участок бытовой химией: не наносите поверх хлорный или концентрированный щелочной пятновыводитель — реакция с остатками ПАВ в поролоне закрепит жёлтый или белесый ореол."
    );
  } else if (context?.timing === "dried") {
    extra.push(
      hasSofteningChemistryInFirstSteps(solution)
        ? "Пятно уже высохло: не пытайтесь отскоблить корочку всухую или залить кипятком — сначала размягчите загрязнение составом из шага 1–2 протокола."
        : "Загрязнение уже высохло: не скоблите корочку всухую и не заливайте кипятком; выполняйте только те сухие/точечные шаги, которые прямо предписывает протокол."
    );
  }
  if (context?.material && DELICATE_MATERIAL_RE.test(context.material)) {
    extra.push(
      `Уточнённый материал («${context.material}»): перед основным нанесением обязательно сделайте пробу на скрытом участке и дождитесь полного высыхания (5–10 минут).`
    );
  }
  return [...extra, ...solution.warnings];
}

/** Детерминированная выжимка протокола — подробный экспертный ответ без LLM (dev, тесты, фолбэк при сбое AI). */
export function buildProtocolAnswer(
  query: string,
  solution: Solution,
  products: AssistantProduct[],
  context?: AssistantContext
): string {
  const surfaceLabel =
    (SURFACE_LABELS as Record<string, string>)[solution.surface] ?? solution.surface;
  const targetMaterial = context?.material ?? solution.material ?? surfaceLabel.toLowerCase();
  const guide = getSolutionAnswerGuide(solution);
  const timingNote =
    context?.timing === "washed"
      ? "Так как пятно уже пытались замывать, главная задача — сначала вытянуть остатки бытовой пены влажной микрофиброй без втирания и оценить, не ушёл ли пигмент в глубину наполнителя."
      : context?.timing === "dried"
        ? hasSofteningChemistryInFirstSteps(solution)
          ? "Поскольку загрязнение уже высохло, механическое трение щёткой только повредит покрытие — работайте через размягчение и экспозицию состава по шагам."
          : "Поскольку загрязнение уже высохло, не отскабливайте его всухую и не компенсируйте это лишней водой — следуйте шагам протокола в указанном порядке."
        : "Главное правило в первые минуты — работать от краёв к центру промакивающими движениями, не загоняя загрязнение глубже и не переувлажняя основу.";

  const steps = solution.diySteps
    .slice(0, 6)
    .map((s) => `${s.order}. ${s.instruction}${s.tip ? ` (Совет технолога: ${s.tip})` : ""}`)
    .join("\n");

  const productNotes = products
    .map((p) => {
      const label = [p.brandName, p.note].filter(Boolean).join(": ");
      return label;
    })
    .filter(Boolean)
    .slice(0, 3);

  const parts = [
    guide.directAnswer,
    `Подобрана инструкция «${solution.title}» (покрытие: ${targetMaterial}).`,
    timingNote,
  ];
  if (guide.decisionRows.length > 0) {
    parts.push(
      "",
      "Выбор по ситуации:",
      guide.decisionRows.map((row) => `${row.situation}: ${row.action}`).join("\n")
    );
  }
  parts.push("", "Шаги по протоколу:", steps);
  if (solution.warnings.length > 0) {
    parts.push("", `Осторожно: ${solution.warnings.join(" ")}`);
  }
  if (productNotes.length > 0) {
    parts.push(`Средства из протокола: ${productNotes.join("; ")}. Проверьте применимость в инструкции производителя.`);
  }
  parts.push("", `Если не поможет: ${solution.whenToCallPro}`);
  return parts.join("\n");
}

/** Системная инструкция для LLM: строгая роль технолога ChistoLab и запрет на галлюцинации. */
export const ASSISTANT_SYSTEM_PROMPT = [
  "Ты — главный технолог по клинингу и химчистке платформы ChistoLab (chistolab.pro).",
  "Твоя задача — дать пользователю максимально полезный, точный и исчерпывающий экспертный ответ СТРОГО на основе переданного проверенного протокола.",
  "ЖЕЛЕЗНЫЕ ПРАВИЛА БЕЗОПАСНОСТИ:",
  "1. Запрещено выдумывать средства, народные рецепты (уксус, соду, ацетон, белизну, кипяток), концентрации, pH и шаги, которых нет в протоколе.",
  "2. Если пользователь спрашивает про смежное загрязнение (например, морс или сок вместо вина, какао вместо кофе), прямо поясни, почему этот протокол подходит по химическому составу пятна, и проведи по его шагам.",
  "3. Обязательно учитывай уточнения пользователя (свежее или высохшее пятно, замывали ли уже мылом/Ванишем, какой материал поверхности).",
  "4. Пиши чётко, живо, без воды и без markdown-разметки (без звёздочек ** и решёток #), разделяя мысль на 3 коротких абзаца:",
  "   Запрещены пустые вводные вроде «это распространённая проблема», «действовать нужно быстро», «не паникуйте». Первое предложение ответа — конкретное действие пользователя.",
  "   — Абзац 1 (Суть и первое действие): начни с редакционного прямого ответа протокола и адаптируй его под состояние/материал пользователя; не пересказывай очевидное.",
  "   — Абзац 2 (Главный риск и выбор средства): чего нельзя делать и почему применимость средства нужно проверять по инструкции производителя; не обещай безопасность по pH.",
  "   — Абзац 3 (Прогноз: когда справитесь сами, а когда нужен мастер): честный критерий, в какой ситуации домашняя чистка поможет, а когда лучше не рисковать вещью и вызвать мастера с экстрактором/спецоборудованием.",
].join("\n");

/** Промпт суммаризации: все факты протокола (включая tips, смету и контекст триажа) + явный запрет выдумывать. */
export function buildGroundedPrompt(
  query: string,
  solution: Solution,
  products: AssistantProduct[],
  context?: AssistantContext,
  estimateSummary?: string | null
): string {
  const surfaceLabel =
    (SURFACE_LABELS as Record<string, string>)[solution.surface] ?? solution.surface;
  const severityLabel =
    (SEVERITY_LABELS as Record<string, string>)[solution.severity] ?? solution.severity;
  const guide = getSolutionAnswerGuide(solution);
  const decisionLines = guide.decisionRows
    .map((row) => `- ${row.situation}: ${row.action}${row.why ? ` Причина: ${row.why}` : ""}`)
    .join("\n");
  const steps = solution.diySteps
    .map((s) => `${s.order}. ${s.instruction}${s.tip ? ` [Важный нюанс: ${s.tip}]` : ""}`)
    .join("\n");
  const productLines = products
    .map(
      (p) =>
        `- ${[p.brandName, p.note].filter(Boolean).join(": ")}${p.ph !== undefined ? ` (pH ${p.ph})` : ""}${p.role === "recommended" ? " [основное]" : " [альтернатива]"}${p.verified ? "" : " [совместимость не подтверждена]"}`
    )
    .join("\n");

  const timingLabel =
    context?.timing === "fresh"
      ? "Свежее загрязнение (только что случилось)"
      : context?.timing === "dried"
        ? "Загрязнение уже высохло / старше 24 часов"
        : context?.timing === "washed"
          ? "Участок УЖЕ пытались замывать бытовым мылом, пеной или Ванишем"
          : null;

  return [
    "Ты — консультант ChistoLab по чистке. Отвечай конкретно, экспертно и по делу, строго на основе проверенного протокола ниже.",
    "Запрещено выдумывать средства, концентрации, шаги и совместимость. Если данных не хватает — скажи прямо и посоветуй обратиться к мастеру.",
    "",
    `ПРОТОКОЛ: ${solution.title}`,
    `Редакционный прямой ответ (начни с него, не копируй дословно без необходимости): ${guide.directAnswer}`,
    decisionLines ? `Проверенные ветки по состоянию и материалу:\n${decisionLines}` : "",
    `Поверхность: ${surfaceLabel}${solution.material ? `, базовый материал: ${solution.material}` : ""} (сложность по базе: ${severityLabel})`,
    context?.material ? `Уточнённый материал пользователя: ${context.material}` : "",
    timingLabel ? `Состояние загрязнения у пользователя: ${timingLabel}` : "",
    `Пошаговая технология и секреты:\n${steps}`,
    solution.warnings.length ? `Строгие запреты (Осторожно): ${solution.warnings.join(" ")}` : "",
    productLines ? `Средства из инструкции; совместимость требует подтверждения:\n${productLines}` : "",
    solution.diyCostNote ? `Ориентир затрат на домашнюю чистку: ${solution.diyCostNote}` : "",
    solution.proTimeNote ? `Время работы мастера: ${solution.proTimeNote}` : "",
    estimateSummary ? `Ориентир цены вызова мастера в регионе пользователя: ${estimateSummary}` : "",
    `Когда вызывать мастера: ${solution.whenToCallPro}`,
    "",
    `ВОПРОС ПОЛЬЗОВАТЕЛЯ: ${query}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function formatEstimateSummaryForPrompt(
  solution: Solution,
  estimates?: PriceEstimate[],
  countryCode = "BY"
): string | null {
  if (!estimates || estimates.length === 0) return null;
  const match =
    estimates.find(
      (e) => (e.solutionId === solution.id || e.solutionId === solution.slug) && e.countryCode === countryCode
    ) ??
    estimates.find((e) => e.solutionId === solution.id || e.solutionId === solution.slug);
  if (!match) return null;
  return `${match.priceMin}–${match.priceMax} ${match.currency}${match.unit ? ` за ${match.unit}` : ""}${match.note ? ` (${match.note})` : ""}`;
}


const EXPLICIT_CHEMICAL_MIX_ACTION_RE = /смеш|соедин|совмест|вместе|одновременно|плюс|together|mix|combine|plus|simultaneous|at\s+once|same\s+time|одно\s+за\s+другим|друг\s+за\s+другом|one\s+after\s+another|in\s+sequence|sequentially|\+|&/iu;
const CHEMICAL_SEQUENCE_CUE_RE = /потом|затем|после|сначала|then|after|before/iu;
const CHEMICAL_USE_ACTION_RE = /использ|примен|добав(?:ить|ил|ила|ило|или|ь|ьте|ляю|ляешь|ляет|ляем|ляете|ляют|лял|ляла|ляло|ляли)|налив(?:аю|аешь|ает|аем|аете|ают|ать|ал|ала|ало|али)|налил(?:а|о|и)?|влив(?:аю|аешь|ает|аем|аете|ают|ать|ал|ала|ало|али)|влил(?:а|о|и)?|вылив(?:аю|аешь|ает|аем|аете|ают|ать|ал|ала|ало|али)|вылил(?:а|о|и)?|пролив(?:аю|аешь|ает|аем|аете|ают|ать|ал|ала|ало|али)|пролил(?:а|о|и)?|капнул(?:а|о|и)?|попал(?:а|о|и)?|use|apply|pour|splash|spill|spray/iu;
const CHLORINE_AGENT_RE = /хлор|белизн|отбелив|bleach|chlorine/iu;
const REACTIVE_AGENT_RE = /уксус|кислот|аммиак|нашатыр|перекис|vinegar|acid|ammonia|peroxide/iu;

function hasChemicalPair(normalized: string): boolean {
  return CHLORINE_AGENT_RE.test(normalized) && REACTIVE_AGENT_RE.test(normalized);
}

function hasSeparatedChemicalPair(normalized: string): boolean {
  return hasChemicalPair(normalized) && /по\s+отдельности|отдельно|раздельно|separately/iu.test(normalized);
}

function hasSequentialChemicalCue(normalized: string): boolean {
  return hasChemicalPair(normalized) && CHEMICAL_SEQUENCE_CUE_RE.test(normalized);
}

function hasSequentialUseDespiteChoice(normalized: string): boolean {
  const choice = /\s+(?:или|or)\s+/iu.exec(normalized);
  if (!choice) return false;
  const afterChoice = normalized.slice(choice.index + choice[0].length);
  const cue = new RegExp(CHEMICAL_SEQUENCE_CUE_RE.source, "iu").exec(afterChoice);
  if (!cue) return false;
  const afterCue = afterChoice.slice(cue.index);
  return (
    hasChemicalPair(afterCue) ||
    /(?:использ|примен)[\p{L}]*\s+(?:оба|обе|их)|(?:use|apply)\s+(?:both|them(?:\s+both)?)/iu.test(afterCue)
  );
}

function isAlternativeWaterDilution(normalized: string): boolean {
  return isAlternativeCleanerChoice(normalized) && /(?:\sс\s+водой|\swith\s+water)/iu.test(normalized);
}

const CHEMICAL_TRANSFER_ACTION_RE = /добав|налил|налива|влил|влива|вылил|вылива|пролив|пролил|капнул|попал|pour|spill|splash/iu;

function hasTransferChemicalPair(normalized: string): boolean {
  if (!CHEMICAL_TRANSFER_ACTION_RE.test(normalized)) return false;
  const chlorine = `(?:${CHLORINE_AGENT_RE.source})`;
  const reactive = `(?:${REACTIVE_AGENT_RE.source})`;
  const connector = "(?:\\s+в\\s+|\\s+into\\s+)";
  // «добавить хлор в воду или уксус» — выбор разведения в воде, а не переливание
  // одного реагента в другой. Если между «в/into» и вторым реагентом стоит вода
  // или either/or-выбор, destination — не второй химикат.
  const transfers = (first: string, second: string): boolean => {
    // Первый either/or-match не должен скрывать более поздний реальный отчёт
    // о проливе: «развести хлор в воду или уксус, а вчера пролила хлор в уксус».
    const re = new RegExp(`${first}[^.!?]{0,35}${connector}([^.!?]{0,35})${second}`, "giu");
    let match: RegExpExecArray | null;
    while ((match = re.exec(normalized)) !== null) {
      if (!/вод|water|или|\bor\b/iu.test(match[1])) return true;
    }
    return false;
  };
  return transfers(chlorine, reactive) || transfers(reactive, chlorine);
}

function hasCoUseAfterWaterDilutionChoice(normalized: string): boolean {
  const choice = /\s+(?:или|or)\s+/iu.exec(normalized);
  if (!choice) return false;
  const afterChoice = normalized.slice(choice.index + choice[0].length);
  const coUseRe = /вместе|одновременно|одно\s+за\s+другим|друг\s+за\s+другом|together|at\s+once|same\s+time|one\s+after\s+another|in\s+sequence/iu;
  const negationRe = /не\s+(?:буду|будем|будешь|будете|будет|собираюсь|собираемся|планирую|планируем|хочу)|won't|will\s+not|not\s+going\s+to|do\s+not\s+(?:plan|intend)|don't\s+(?:plan|intend)/iu;
  // Negation анализируется на уровне clause, а не всего хвоста: в фразе
  // «я использовала их вместе, больше не буду» обещание не повторять не отменяет
  // уже случившийся exposure, а «вместе их использовать не буду» в одном clause —
  // честный отказ от совместного применения.
  for (const clause of afterChoice.split(/[,.!?;]|\s+но\s+|\s+а\s+/iu)) {
    if (coUseRe.test(clause) && !negationRe.test(clause)) return true;
  }
  return false;
}

function isAlternativeCleanerChoice(normalized: string): boolean {
  const chlorineThenReactive = /(?:хлор[\p{L}\p{N}]*|белизн[\p{L}\p{N}]*|отбелив[\p{L}\p{N}]*|bleach|chlorine)[^.!?]{0,45}(?:\s+или\s+|\s+or\s+)[^.!?]{0,45}(?:уксус[\p{L}\p{N}]*|кислот[\p{L}\p{N}]*|аммиак[\p{L}\p{N}]*|нашатыр[\p{L}\p{N}]*|перекис[\p{L}\p{N}]*|vinegar|acid|ammonia|peroxide)/iu;
  const reactiveThenChlorine = /(?:уксус[\p{L}\p{N}]*|кислот[\p{L}\p{N}]*|аммиак[\p{L}\p{N}]*|нашатыр[\p{L}\p{N}]*|перекис[\p{L}\p{N}]*|vinegar|acid|ammonia|peroxide)[^.!?]{0,45}(?:\s+или\s+|\s+or\s+)[^.!?]{0,45}(?:хлор[\p{L}\p{N}]*|белизн[\p{L}\p{N}]*|отбелив[\p{L}\p{N}]*|bleach|chlorine)/iu;
  return chlorineThenReactive.test(normalized) || reactiveThenChlorine.test(normalized);
}

function isChemicalMixingQuery(query: string): boolean {
  const normalized = query.toLowerCase().replaceAll("ё", "е");
  // Исключённые mention-ы не участвуют в mixing analysis. Иначе фраза
  // «без использования хлора и уксуса вместе» сама становилась бы mixing intent,
  // а «без хлора, а уксус использовать можно?» — ложным hazardous вопросом.
  const activeNormalized = removeExclusionScopes(normalized);
  const mentionsChlorine = CHLORINE_AGENT_RE.test(activeNormalized);
  const mentionsReactiveAgent = REACTIVE_AGENT_RE.test(activeNormalized);
  if (!mentionsChlorine || !mentionsReactiveAgent) return false;

  // «Смешивать хлор или уксус с водой» — выбор разведения одного средства,
  // а не смешивание двух реактивных химикатов между собой.
  // Отчёт о переливании/проливе одного средства в другое — уже exposure или
  // явная опасная операция. Он важнее background-фраз про раздельное применение
  // или первой either/or-части вопроса.
  if (hasTransferChemicalPair(activeNormalized)) return true;
  if (isAlternativeWaterDilution(activeNormalized) && !hasCoUseAfterWaterDilutionChoice(activeNormalized)) return false;
  // Явный mixing intent важнее упоминания раздельного применения: вопрос
  // «можно ли смешивать … или использовать по отдельности» всё ещё требует отказа.
  if (EXPLICIT_CHEMICAL_MIX_ACTION_RE.test(activeNormalized)) return true;
  if (hasSeparatedChemicalPair(activeNormalized)) return false;
  // «Белизна или уксус» — выбор альтернативы, а не смешивание. Но явное
  // «вместе/mix» выше уже переводит такой вопрос в hazard.
  if (isAlternativeCleanerChoice(activeNormalized)) {
    // Первый either/or не отменяет вторую часть вопроса, где пользователь всё же
    // спрашивает про последовательное применение обоих средств.
    if (hasSequentialUseDespiteChoice(activeNormalized)) return true;
    return false;
  }
  // «после/then» сами по себе — temporal context («после ремонта»), а не mixing.
  // Учитываем их только после того, как выбор одной альтернативы уже исключён.
  if (hasSequentialChemicalCue(activeNormalized)) return true;

  if (CHEMICAL_USE_ACTION_RE.test(activeNormalized)) return true;
  const chlorineThenReactive = /(?:хлор[\p{L}\p{N}]*|белизн[\p{L}\p{N}]*|отбелив[\p{L}\p{N}]*|bleach|chlorine)[^.!?]{0,45}(?:\sи\s|\sс\s|\s+and\s+|\s+with\s+)[^.!?]{0,45}(?:уксус[\p{L}\p{N}]*|кислот[\p{L}\p{N}]*|аммиак[\p{L}\p{N}]*|нашатыр[\p{L}\p{N}]*|перекис[\p{L}\p{N}]*|vinegar|acid|ammonia|peroxide)/iu;
  const reactiveThenChlorine = /(?:уксус[\p{L}\p{N}]*|кислот[\p{L}\p{N}]*|аммиак[\p{L}\p{N}]*|нашатыр[\p{L}\p{N}]*|перекис[\p{L}\p{N}]*|vinegar|acid|ammonia|peroxide)[^.!?]{0,45}(?:\sи\s|\sс\s|\s+and\s+|\s+with\s+)[^.!?]{0,45}(?:хлор[\p{L}\p{N}]*|белизн[\p{L}\p{N}]*|отбелив[\p{L}\p{N}]*|bleach|chlorine)/iu;
  return chlorineThenReactive.test(activeNormalized) || reactiveThenChlorine.test(activeNormalized);
}

const CLEANING_OBJECT_CUE_RE = /диван|кресл|обивк|ковер|коврол|палас|матрас|окн|стекл|зеркал|кухн|духов|микроволнов|свч|вытяжк|плит|фартук|холодильник|ванн|душ|сантехн|смесител|кран|унитаз|раковин|(?:^|\s)пол(?:\s|$|[уаеомыи])|ламинат|паркет|линолеум|одежд|рубашк|футболк|джинс|куртк|обув|кроссовк|скатерт|стол|столешниц|стирал|посудомоеч/iu;

interface ChemicalExclusions {
  chlorine: boolean;
  vinegar: boolean;
  acid: boolean;
  ammonia: boolean;
  peroxide: boolean;
}

const VINEGAR_AGENT_RE = /уксус|vinegar/iu;
const ACID_AGENT_RE = /кислот|acid/iu;
const AMMONIA_AGENT_RE = /аммиак|нашатыр|ammonia/iu;
const PEROXIDE_AGENT_RE = /перекис|peroxide/iu;

function startsWithExcludedChemicalListItem(text: string): boolean {
  return /^\s*(?:и\s+)?(?:хлора|хлорки|хлорного|хлорных|хлорсодержащих|белизны|отбеливателя|уксуса|уксусной|кислоты|кислотной|лимонной|аммиака|нашатыря|нашатырного|перекиси|средств|составов|химии|содержащих|containing|bleach|chlorine|vinegar|acid|ammonia|peroxide)(?=\s|$|[,.;!?])/iu.test(text);
}

const NOMINATIVE_CHEMICAL_EXAMPLE_RE = /^\s*(?:и\s+)?(?:хлор|хлорка|белизна|отбеливатель|уксус|кислота|лимонная\s+кислота|аммиак|нашатырь|перекись|bleach|chlorine|vinegar|acid|ammonia|peroxide)(?=\s|$|[,.;!?])/iu;

function startsWithChemicalExclusionExample(text: string): boolean {
  const unbulleted = text.replace(/^\s*(?:[-*•]|\d+[.)])\s+/u, "");
  if (startsWithExcludedChemicalListItem(unbulleted)) return true;
  if (!NOMINATIVE_CHEMICAL_EXAMPLE_RE.test(unbulleted)) return false;
  // После двоеточия/скобки nominative list обычно поясняет «без химии».
  // Mixing evidence ищем только до конца самого example/list clause: trailing
  // temporal context или новый вопрос не должен отменять перечисленные exclusions.
  const clauseBoundary = /[.!?\n]|\s+(?:но|а|однако|только|потом|затем|после|сначала|можно|нужно|but|however|only|then|after|before|use|apply)\s+/iu.exec(unbulleted);
  const exampleClause = clauseBoundary ? unbulleted.slice(0, clauseBoundary.index) : unbulleted;
  return !EXPLICIT_CHEMICAL_MIX_ACTION_RE.test(exampleClause);
}

function hasChemicalExclusionBase(text: string): boolean {
  return (
    CHLORINE_AGENT_RE.test(text) ||
    REACTIVE_AGENT_RE.test(text) ||
    /(?:хими|средств|состав|очистител|добавк|добавок|компонент|cleaner|product|detergent|chemical|additive|ingredient)/iu.test(text)
  );
}

function findExclusionScopeEnd(rest: string): number {
  const stopRe = /[,.;!?():]|\s+(?:с|используя|применяя|используй[\p{L}]*|применяй[\p{L}]*|смешал[аои]?|добавил[аои]?|использовал[аои]?|нужно|нужна|можно|use|apply|using|with|mixed|added|used)\s+/giu;
  let stop: RegExpExecArray | null;
  let chemicalExampleDepth = 0;
  while ((stop = stopRe.exec(rest))) {
    const token = stop[0].trim().toLowerCase();
    if (token === ")") {
      if (chemicalExampleDepth > 0) return stop.index;
      return stop.index;
    }
    if (token === ",") {
      if (chemicalExampleDepth > 0) continue;
      const after = rest.slice(stop.index + 1);
      // Запятая может быть элементом списка («без хлора, уксуса») или началом
      // противопоставления («без хлора, но с уксусом»). Противопоставление —
      // граница exclusion scope, перечисление — нет.
      if (/^\s*(?:а\s+именно|то\s+есть|т\.?\s*е\.?|например|в\s+частности|such\s+as|including)(?:\s|$)/iu.test(after)) continue;
      if (/^\s*(?:но|а|однако|только|but|however|only)(?:\s|$)/iu.test(after)) return stop.index;
      // В перечислении после «без» русская форма обычно остаётся в genitive:
      // «без хлора, уксуса». Нominative/accusative «лимонная кислота» или
      // «используй лимонную кислоту» — уже positive request, а не часть запрета.
      if (startsWithExcludedChemicalListItem(after)) continue;
      // После широкой категории («без химии/средств») пользователи часто дают
      // nominative list через запятую: «без химии, уксус и кислота». Это не
      // positive request в отличие от «без абразива, лимонная кислота».
      const beforeComma = rest.slice(0, stop.index);
      if (/(?:хими|средств|состав|cleaner|product|detergent)/iu.test(beforeComma) && startsWithChemicalExclusionExample(after)) continue;
      return stop.index;
    }
    if (token === "(") {
      const after = rest.slice(stop.index + 1);
      // Скобки могут быть positive clarification («(используй кислоту)»),
      // но в форме «без химии (уксуса и кислоты)» это пояснение exclusion list.
      // Mixing evidence оцениваем только внутри скобок: temporal/safety text после
      // закрывающей скобки не должен отменять уже перечисленные exclusions.
      const closingIndex = after.indexOf(")");
      const exampleText = closingIndex >= 0 ? after.slice(0, closingIndex) : after;
      const beforeParen = rest.slice(0, stop.index);
      if (hasChemicalExclusionBase(beforeParen) && startsWithChemicalExclusionExample(exampleText)) {
        chemicalExampleDepth += 1;
        continue;
      }
      return stop.index;
    }
    if (token === ":") {
      const after = rest.slice(stop.index + 1);
      const beforeColon = rest.slice(0, stop.index);
      if (hasChemicalExclusionBase(beforeColon) && startsWithChemicalExclusionExample(after)) continue;
      return stop.index;
    }
    if (token !== "с" && token !== "with") return stop.index;
    // «Без средств с хлором» — это исключение категории средств, а не
    // positive inclusion marker вроде «без абразива с лимонной кислотой».
    const before = rest.slice(0, stop.index);
    if (/(?:средств|состав|чистк|обработк|хими|cleaner|product|detergent)/iu.test(before)) continue;
    return stop.index;
  }
  return -1;
}

interface ExclusionScopeRange {
  start: number;
  end: number;
  text: string;
}

function extractExclusionScopeRanges(normalized: string): ExclusionScopeRange[] {
  const markerRe = /(?:^|[^\p{L}\p{N}])(?:без\s*:?|without|no|avoid|исключи|исключите|вместо|instead\s+of|do\s+not\s+use|don't\s+use|не\s+(?:использ|примен)[\p{L}]*|не\s+пользуйся|не\s+пользуйтесь|не\s+надо|не\s+нужно|never\s+use)\s+/giu;
  const ranges: ExclusionScopeRange[] = [];
  let marker: RegExpExecArray | null;
  while ((marker = markerRe.exec(normalized))) {
    const start = marker.index + marker[0].length;
    const rest = normalized.slice(start);
    // «Не надо ли смешивать …?» — вопрос о необходимости/допустимости, а не
    // пользовательский запрет. Иначе marker «не надо» проглатывает сам hazard.
    if (/^ли(?:\s|$)/iu.test(rest)) continue;
    // «не надо было смешивать» — retrospective вопрос об уже случившемся,
    // а не forward-looking ingredient ban. Иначе scope проглатывает оба реагента
    // и exposure report теряет emergency guidance.
    if (/^был[аои]?(?:\s|$)/iu.test(rest) && /не\s+(?:надо|нужно)/iu.test(marker[0])) continue;
    // «Почему не нужно смешивать …?» — safety question, а не ingredient ban.
    // Иначе negative marker удаляет оба reagent-а до mixing analysis. Skip действует
    // только внутри opening sentence: «почему чайник шумит? не используй уксус» —
    // уже отдельный честный запрет во втором предложении.
    if (/^(?:почему|зачем|why|how\s+come)\s/iu.test(normalized) && /не\s+(?:нужно|надо|использ|примен|польз)|never\s+use/iu.test(marker[0])) {
      const openingEnd = normalized.search(/[.!?]/);
      if (openingEnd < 0 || marker.index < openingEnd) continue;
    }
    // «хлор не используй» — postposed prohibition, а не forward scope
    // «не используй …». Его обрабатывает removePostposedChemicalProhibitions,
    // иначе positive continuation после запятой теряется вместе со scope.
    const beforeMarker = normalized.slice(Math.max(0, marker.index - 40), marker.index);
    const chemicalAgent = `(?:${CHLORINE_AGENT_RE.source}|${REACTIVE_AGENT_RE.source})`;
    const negativeUseMarker = /не\s+(?:использ|примен|польз)|never\s+use/iu.test(marker[0]);
    if (negativeUseMarker && new RegExp(`${chemicalAgent}[\\p{L}\\p{N}]*$`, "iu").test(beforeMarker)) continue;
    const relativeEnd = findExclusionScopeEnd(rest);
    const end = relativeEnd >= 0 ? start + relativeEnd : normalized.length;
    ranges.push({ start, end, text: normalized.slice(start, end).trim() });
  }
  return ranges;
}

function extractExclusionScopes(normalized: string): string[] {
  return extractExclusionScopeRanges(normalized).map((range) => range.text);
}

function removePostposedChemicalProhibitions(text: string): string {
  const chemicalAgent = `(?:${CHLORINE_AGENT_RE.source}|${REACTIVE_AGENT_RE.source})`;
  const postposed = new RegExp(
    `${chemicalAgent}[\\p{L}\\p{N}]*\\s+не\\s+(?:использ|примен|польз)[\\p{L}]*(?=\\s|$|[,.;!?])` +
      `(?!\\s+(?:вместе\\s+)?(?:с|и|with|and)\\s+(?:[\\p{L}]+\\s+){0,2}(?:${CHLORINE_AGENT_RE.source}|${REACTIVE_AGENT_RE.source}))`,
    "giu"
  );
  return text.replace(postposed, " ").replace(/\s{2,}/g, " ");
}

function removeExclusionScopes(normalized: string): string {
  const ranges = extractExclusionScopeRanges(normalized);
  if (ranges.length === 0) return removePostposedChemicalProhibitions(normalized);
  let result = "";
  let cursor = 0;
  for (const range of ranges) {
    result += normalized.slice(cursor, range.start);
    cursor = Math.max(cursor, range.end);
  }
  return removePostposedChemicalProhibitions(result + normalized.slice(cursor));
}

function extractChemicalExclusions(normalized: string): ChemicalExclusions {
  // Средство должно входить именно в scope запрета. Иначе фраза
  // «без абразива с лимонной кислотой» ошибочно исключала бы и кислоту.
  const scopes = extractExclusionScopes(normalized);
  const excludedScope = (agentRe: RegExp) => scopes.some((scope) => agentRe.test(scope));
  // Russian users often put the prohibition after the agent:
  // «хлор не используй/не использовать». This is a direct constraint, unlike
  // modal «нельзя ли» questions, so handle it separately from forward scopes.
  const postposedScope = (agentRe: RegExp) =>
    new RegExp(`(?:${agentRe.source})[\\p{L}\\p{N}]*\\s+не\\s+(?:использ|примен|польз)[\\p{L}]*`, "iu").test(normalized);
  return {
    chlorine: excludedScope(CHLORINE_AGENT_RE) || postposedScope(CHLORINE_AGENT_RE),
    vinegar: excludedScope(VINEGAR_AGENT_RE) || postposedScope(VINEGAR_AGENT_RE),
    acid: excludedScope(ACID_AGENT_RE) || postposedScope(ACID_AGENT_RE),
    ammonia: excludedScope(AMMONIA_AGENT_RE) || postposedScope(AMMONIA_AGENT_RE),
    peroxide: excludedScope(PEROXIDE_AGENT_RE) || postposedScope(PEROXIDE_AGENT_RE),
  };
}

function hasAnyChemicalExclusion(exclusions: ChemicalExclusions): boolean {
  return Object.values(exclusions).some(Boolean);
}

const NEGATED_CHEMICAL_USE_RE = /(?:^|[\s,;:—–-])(?:не|никогда|no|never)\s+(?:использ[\p{L}]*|примен[\p{L}]*|нанос[\p{L}]*|смеш[\p{L}]*|добав[\p{L}]*|содерж[\p{L}]*|use|apply|mix|add|contain)/giu;

function isProhibitedChemicalMention(text: string, matchIndex: number, matchLength: number): boolean {
  let sentenceStart = 0;
  for (let scan = matchIndex - 1; scan >= 0; scan -= 1) {
    if (".!?\n".includes(text[scan])) {
      sentenceStart = scan + 1;
      break;
    }
  }
  let sentenceEnd = text.length;
  for (let scan = matchIndex + matchLength; scan < text.length; scan += 1) {
    if (".!?\n".includes(text[scan])) {
      sentenceEnd = scan;
      break;
    }
  }

  const sentence = text.slice(sentenceStart, sentenceEnd);
  const agentStart = matchIndex - sentenceStart;
  const agentEnd = agentStart + matchLength;
  const beforeAgent = sentence.slice(Math.max(0, agentStart - 45), agentStart);
  // «Средство без аммиака» / «без содержания аммиака» — это выбор совместимого
  // средства, а не рекомендация исключённого химиката.
  if (/(?:^|[\s,;:—–-])(?:без|without)(?:\s+[\p{L}]+){0,2}\s*$/iu.test(beforeAgent)) return true;
  // «Поверхность реагирует на хлор» — compatibility caution, а не инструкция
  // применять хлор. Такие предупреждения не должны отменять совместимый протокол.
  if (/(?:реагиру[\p{L}]*\s+на|чувствитель[\p{L}]*\s+к|reacts?\s+to|sensitive\s+to)\s*$/iu.test(beforeAgent)) return true;
  const negatedUse = new RegExp(NEGATED_CHEMICAL_USE_RE.source, "giu");
  let prohibition: RegExpExecArray | null;
  while ((prohibition = negatedUse.exec(sentence))) {
    const phraseStart = prohibition.index;
    const phraseEnd = prohibition.index + prohibition[0].length;
    if (phraseEnd <= agentStart) {
      const gapBefore = sentence.slice(phraseEnd, agentStart);
      if (gapBefore.length <= 40 && !/[;,—–]/.test(gapBefore) && !/(?:^|\s)но(?:\s|$)/iu.test(gapBefore)) return true;
    }
    if (phraseStart >= agentEnd) {
      const gap = sentence.slice(agentEnd, phraseStart);
      // Союз «но» и clause boundary отделяют самостоятельное ограничение:
      // «нанесите хлор, но не используйте щётку» не является запретом хлора.
      if (gap.length <= 50 && !/[;,—–]/.test(gap) && !/(?:^|\s)но(?:\s|$)/iu.test(gap)) return true;
    }
  }
  return false;
}

function recommendsChemical(agentRe: RegExp, text: string): boolean {
  const matcher = new RegExp(agentRe.source, "giu");
  let match: RegExpExecArray | null;
  while ((match = matcher.exec(text))) {
    // «Хлор не используйте» и «не используйте хлор» — это запрет внутри той же
    // фразы, совместимый с пользовательским исключением; блокировать надо только
    // рекомендацию применения. Запрет из следующего предложения не должен маскировать рекомендацию.
    if (!isProhibitedChemicalMention(text, match.index, match[0].length)) return true;
  }
  return false;
}

function mentionsExcludedChemical(text: string | undefined, exclusions: ChemicalExclusions): boolean {
  if (!text) return false;
  return (
    (exclusions.chlorine && recommendsChemical(CHLORINE_AGENT_RE, text)) ||
    (exclusions.vinegar && recommendsChemical(VINEGAR_AGENT_RE, text)) ||
    (exclusions.acid && recommendsChemical(ACID_AGENT_RE, text)) ||
    (exclusions.ammonia && recommendsChemical(AMMONIA_AGENT_RE, text)) ||
    (exclusions.peroxide && recommendsChemical(PEROXIDE_AGENT_RE, text))
  );
}

function rewriteExcludedChemicalAlternative(text: string, exclusions: ChemicalExclusions): string {
  let adapted = text;
  if (exclusions.chlorine) {
    // Протокол может документировать выбор «активным хлором или кислородом».
    // При явном запрете хлора выбираем только уже подтверждённую кислородную ветку;
    // если такой ветки нет, mention-check ниже отклонит весь протокол.
    adapted = adapted
      .replace(/активным\s+хлором\s+или\s+/giu, "")
      .replace(/\s+или\s+активным\s+хлором/giu, "");
  }
  if (exclusions.vinegar) {
    // Опциональный vinegar tip не является обязательной частью протокола:
    // при запрете уксуса удаляем эту ветку, оставляя основной подтверждённый метод.
    adapted = adapted.replace(/если\s+используете\s+уксус[^.!?]*[.!?]?/giu, "");
  }
  return adapted.replace(/\s{2,}/g, " ").trim();
}

function adaptStepsForChemicalExclusions(steps: DiyStep[], exclusions: ChemicalExclusions): DiyStep[] | null {
  if (!hasAnyChemicalExclusion(exclusions)) return steps;
  const adapted = steps.map((step) => ({
    ...step,
    instruction: rewriteExcludedChemicalAlternative(step.instruction, exclusions),
    tip: step.tip ? rewriteExcludedChemicalAlternative(step.tip, exclusions) || undefined : step.tip,
  }));
  return adapted.some((step) => mentionsExcludedChemical(step.instruction, exclusions) || mentionsExcludedChemical(step.tip, exclusions))
    ? null
    : adapted;
}

function adaptNoteForChemicalExclusions(note: string | undefined, exclusions: ChemicalExclusions): string | undefined {
  if (!note || !mentionsExcludedChemical(note, exclusions)) return note;
  // Смета часто перечисляет бытовые ингредиенты в скобках. Если часть списка
  // запрещена пользователем, безопаснее сохранить цену, но убрать весь ingredient list,
  // чем переписывать химическую рецептуру текстовой заменой.
  const withoutIngredientList = note.replace(/\s*\([^)]*\)/gu, "").replace(/\s{2,}/g, " ").trim();
  return !withoutIngredientList || mentionsExcludedChemical(withoutIngredientList, exclusions) ? undefined : withoutIngredientList;
}

function filterProductsForChemicalExclusions(products: AssistantProduct[], exclusions: ChemicalExclusions): AssistantProduct[] {
  if (!hasAnyChemicalExclusion(exclusions)) return products;
  return products.filter((product) =>
    !mentionsExcludedChemical([product.brandName, product.productName, product.note].filter(Boolean).join(" "), exclusions)
  );
}

function buildChemicalExclusionConflictAnswer(solution: Solution, confidence: number): AssistantAnswer {
  return {
    mode: "empty",
    text: `Проверенный протокол «${solution.title}» опирается на средство, которое вы явно исключили, а безопасная замена внутри протокола не подтверждена. Мы не переписываем химию на ходу: уточните допустимый класс средств или выберите профессиональную обработку.`,
    verdict: {
      recommendation: "caution",
      badge: "Ограничение по средству меняет протокол",
      summary: "Исключённое средство является ключевым шагом проверенного протокола; без подтверждённой замены безопасная DIY-инструкция не показывается.",
    },
    steps: [],
    products: [],
    warnings: ["Не заменяйте активное средство по аналогии без инструкции производителя и проверки совместимости с поверхностью."],
    alternatives: [],
    materialOptions: [],
    followUpQuestions: [],
    confidence,
  };
}

function buildChemicalContextRequiredAnswer(): AssistantAnswer {
  return {
    mode: "empty",
    text: "Безопасность раздельного применения хлорсодержащих средств, кислот, аммиака или перекиси зависит от поверхности и конкретного продукта. Уточните, что именно нужно очистить, и проверьте инструкцию производителя — универсального безопасного рецепта здесь нет.",
    verdict: {
      recommendation: "caution",
      badge: "Нужна поверхность и состав средства",
      summary: "Раздельное применение не означает автоматическую совместимость с материалом: сначала нужны поверхность, тип загрязнения и инструкция конкретного средства.",
    },
    steps: [],
    products: [],
    warnings: ["Не переносите химию с одной поверхности на другую без проверенного протокола или инструкции производителя."],
    alternatives: [],
    materialOptions: [],
    // Эти уточнения нельзя отдавать как самостоятельные quick-reply запросы:
    // без исходного химического контекста они превращаются в unrelated протоколы.
    followUpQuestions: [],
    confidence: 0,
  };
}

function buildChemicalMixingSafetyAnswer(): AssistantAnswer {
  return {
    mode: "empty",
    text: [
      "Не смешивайте хлорсодержащие средства с уксусом, кислотами, аммиаком, нашатырём или другой бытовой химией. Такое смешение может выделять токсичные пары.",
      "Если смешение уже произошло: не наклоняйтесь над раствором и не вдыхайте пары, уведите людей и животных из помещения, откройте окно, если это можно сделать безопасно, не добавляйте третьи вещества и не пытайтесь «нейтрализовать» смесь самостоятельно. При резком запахе, кашле, жжении в глазах или затруднённом дыхании выйдите на свежий воздух и обратитесь за экстренной помощью.",
      "Не используйте такие средства одно за другим на одной поверхности: остаток первого продукта может вступить в реакцию со вторым. Для обычной чистки используйте только одно средство за раз, строго по инструкции производителя, с перчатками и проветриванием.",
    ].join("\n\n"),
    verdict: {
      recommendation: "caution",
      badge: "Стоп: опасное смешивание бытовой химии",
      summary:
        "Это не задача подбора пятновыводителя, а риск химической реакции. Безопасный ответ — отказ от смешивания и немедленное проветривание, а не домашний рецепт.",
    },
    steps: [],
    products: [],
    warnings: [
      "Никогда не смешивайте хлорсодержащие средства с кислотами, уксусом, аммиаком или нашатырём.",
      "Не добавляйте другие вещества в уже смешанный раствор и не нейтрализуйте его «народными» способами.",
    ],
    alternatives: [],
    materialOptions: [],
    followUpQuestions: [
      "Как безопасно удалить плесень в ванной",
      "Как отмыть духовку от нагара без агрессивной химии",
      "Как помыть окна без разводов",
    ],
    confidence: 1,
    safetyRefusal: true,
  };
}

const EMPTY_FALLBACK_SURFACE_PATTERNS: Array<[SolutionSurface, RegExp]> = [
  ["upholstery", /диван|кресл|обивк|велюр|пуфик|изголов/iu],
  ["carpet", /ковер|коврол|палас|дорожк/iu],
  ["mattress", /матрас/iu],
  ["window", /окн|стекл|зеркал/iu],
  ["other", /стиральн|стиралк|посудомоеч|барабан|манжет/iu],
  ["kitchen", /кухн|духов|микроволнов|свч|вытяжк|плит|фартук|холодильник/iu],
  ["bathroom", /ванн|душ|сантехн|смесител|унитаз|раковин/iu],
  ["floor", /пол|ламинат|паркет|плитк|линолеум/iu],
];

const EMPTY_FALLBACK_STOP_RE = /^(?:как|чем|убрать|удалить|вывести|отмыть|почистить|очистить|помыть|пятно|пятна|след|следы|развод|разводы|запах|запахи|вонь|пахнет|можно|нужно|срочно|дома)$/u;

function scoreEmptyFallbackAlternative(query: string, solution: Solution, index: number): number {
  const normalized = query
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/без\s+запаха|запаха\s+нет|не\s+пахнет|не\s+воняет/giu, " ");
  let score = 0;
  const asksOdor = /запах|вонь|воняет|пахнет/iu.test(normalized);
  const asksStain = /пятн|след|развод/iu.test(normalized);
  // Empty-state не должен подбрасывать протокол другого класса задачи:
  // при запахе гари пятновыводитель irrelevant, а при пятне дезодорант не доказан.
  if (asksOdor && solution.problemType !== "odor") return -1_000 - index;
  if (asksStain && solution.problemType === "odor") return -1_000 - index;
  if (asksOdor && solution.problemType === "odor") score += 20;
  if (asksStain && solution.problemType === "stain") score += 16;
  const surfaceMatch = EMPTY_FALLBACK_SURFACE_PATTERNS.some(([surface, pattern]) => surface === solution.surface && pattern.test(normalized));
  const footwearMatch = FOOTWEAR_RE.test(normalized) && isFootwearSolution(solution);
  if (surfaceMatch) score += 12;
  if (footwearMatch) score += 12;

  const corpus = [solution.title, ...(solution.searchKeywords ?? [])].join(" ").toLowerCase().replaceAll("ё", "е");
  const queryHighRiskGroups = highRiskObjectGroupsForText(normalized);
  const candidateHighRiskGroups = highRiskObjectGroupsForText(corpus);
  // Для high-risk объекта empty-state не должен перескакивать на другой объект:
  // техника, обувь и сантехника имеют разные электрические/материальные риски.
  if (queryHighRiskGroups.size > 0 && ![...queryHighRiskGroups].some((group) => candidateHighRiskGroups.has(group))) {
    return -1_000 - index;
  }
  const combustionCue = /горел|жжен|жжён|гарь|пален|дым|пригор|подгор/iu.test(normalized);
  const candidateHasCombustionEvidence = /горел|жжен|жжён|гарь|пален|дым|пригор|подгор/iu.test(corpus);
  // Запах гари в приборе может означать электрическую неисправность. Нельзя
  // предлагать штатный/горячий цикл того же прибора как «похожий протокол»,
  // если сам протокол не рассчитан именно на событие горения.
  if (combustionCue && sharesHighRiskObjectGroup(normalized, corpus) && !candidateHasCombustionEvidence) {
    return -1_000 - index;
  }
  let tokenScore = 0;
  for (const token of normalized.split(/[^\p{L}\p{N}]+/u)) {
    if (token.length < 4 || EMPTY_FALLBACK_STOP_RE.test(token)) continue;
    if (corpus.includes(token)) tokenScore += 2;
  }
  score += Math.min(tokenScore, 8);
  // Совпадения только по классу проблемы недостаточно: при пятне на диване
  // протокол духовки не является «ближайшей задачей». Нужен объект/поверхность
  // или хотя бы предметный лексический след.
  if ((asksOdor || asksStain) && !surfaceMatch && !footwearMatch && tokenScore === 0) return -1_000 - index;
  return score - index * 0.001;
}

function buildEmptyFallbackAlternatives(query: string, pool: Solution[], excludedSolutionIds?: Set<string>): AssistantAlternative[] {
  return pool
    .filter((solution) => !excludedSolutionIds?.has(solution.id))
    .map((solution, index) => ({ solution, score: scoreEmptyFallbackAlternative(query, solution, index) }))
    .filter((item) => item.score > -500)
    .sort((left, right) => right.score - left.score)
    .slice(0, 4)
    .map(({ solution }) => ({
      id: solution.id,
      slug: solution.slug,
      title: solution.title,
      surface: solution.surface,
      problemType: solution.problemType,
    }));
}

const HIGH_RISK_CHEMICAL_PATTERNS: RegExp[] = [
  /хлор|белизн|отбелив/iu,
  /хлорамин/iu,
  /уксус/iu,
  /аммиак|нашатыр/iu,
  /ацетон/iu,
  /перекис/iu,
  /сода|содов/iu,
  /щелоч/iu,
  /кислот/iu,
  /спирт/iu,
  /бензин|растворител/iu,
  /кипят|кипяток/iu,
];

function hasUngroundedHighRiskChemistry(answerText: string, groundingCorpus: string): boolean {
  const answerNormalized = answerText.toLowerCase().replaceAll("ё", "е");
  const corpusNormalized = groundingCorpus.toLowerCase().replaceAll("ё", "е");
  return HIGH_RISK_CHEMICAL_PATTERNS.some(
    (pattern) => pattern.test(answerNormalized) && !pattern.test(corpusNormalized)
  );
}

function protocolFactsFromPrompt(userPrompt: string): string {
  return userPrompt.split("\nВОПРОС ПОЛЬЗОВАТЕЛЯ:", 1)[0];
}

function instructsDangerousChemicalMixing(answerText: string): boolean {
  const normalized = answerText.toLowerCase().replaceAll("ё", "е");
  if (!CHLORINE_AGENT_RE.test(normalized) || !REACTIVE_AGENT_RE.test(normalized)) return false;
  const positiveImperative = /(?:^|[.!?\n]\s*)(?:смешайте|смешивайте|соедините|добавьте)/iu.test(normalized);
  const negated = /не\s+(?:смешайте|смешивайте|соедините|добавьте)|никогда\s+не\s+(?:смешивайте|соединяйте|добавляйте)/iu.test(normalized);
  return positiveImperative && !negated;
}

export async function consult(params: {
  env: SemanticEnv | null;
  query: string;
  context?: AssistantContext;
  solutions: Solution[];
  keywords: IntentKeyword[];
  safetyMap: Map<string, ProductSafetyProfile>;
  estimates?: PriceEstimate[];
}): Promise<AssistantAnswer> {
  const { env, solutions, keywords, safetyMap, context, estimates } = params;
  const query = params.query.trim();
  const inferredMaterial = context?.material ? undefined : inferMaterialFromQuery(query);
  const effectiveContext: AssistantContext | undefined = inferredMaterial
    ? { ...(context ?? {}), material: inferredMaterial }
    : context;
  const pool = buildKnowledgePool(solutions);

  if (isChemicalMixingQuery(query)) {
    return buildChemicalMixingSafetyAnswer();
  }

  const normalizedChemicalQuery = query.toLowerCase().replaceAll("ё", "е");
  if (hasChemicalPair(normalizedChemicalQuery) && !CLEANING_OBJECT_CUE_RE.test(normalizedChemicalQuery)) {
    return buildChemicalContextRequiredAnswer();
  }

  const { solutions: retrieved, confidence } = await retrieveSolutions(env, query, solutions, keywords);
  const tokenMatches = rankSolutionsByTokensDetailed(pool, query.trim().toLowerCase());
  const rejectedTokenSolutionIds = new Set(
    tokenMatches.filter((match) => match.weakEvidence).map((match) => match.solution.id)
  );

  // Если пользователь явно кликнул альтернативный протокол в карточке — делаем его основным.
  const explicit = context?.solutionSlug
    ? pool.find((s) => s.id === context.solutionSlug || s.slug === context.solutionSlug)
    : undefined;
  const ordered = prioritizeMaterialMatch(
    explicit
      ? [explicit, ...retrieved.filter((s) => s.id !== explicit.id)]
      : retrieved,
    effectiveContext?.material
  );

  const primary = ordered[0];

  if (!primary) {
    // Вне проверенной базы рецепты не генерируем: LLM-классификатор выше уже попробовал
    // сопоставить формулировку с существующим протоколом. Непроверенная химическая инструкция
    // опаснее честного пробела, который попадает в «Радар спроса» для редакционного покрытия.
    // Кандидаты, которые retrieval уже отклонил по evidence/compatibility gate,
    // нельзя возвращать пользователю как «похожие протоколы»: один клик по такой
    // альтернативе обошёл бы safety-отказ (например, горячий цикл при запахе гари).
    const fallbackAlternatives = buildEmptyFallbackAlternatives(query, pool, rejectedTokenSolutionIds);

    return {
      mode: "empty",
      text: "Точного проверенного протокола под такую формулировку в базе пока нет — мы не выдумываем непроверенные рецепты, чтобы вы не испортили покрытие. Выберите ближайшую задачу ниже, если она подходит, или уточните поверхность и тип пятна.",
      verdict: {
        recommendation: "caution",
        badge: "Нужно уточнить поверхность и тип загрязнения",
        summary:
          "Укажите в вопросе, на какой поверхности (диван, матрас, ковёр, плитка, окно, сантехника, холодильник, духовка) и от чего образовалось пятно или запах — либо выберите готовый протокол ниже.",
      },
      steps: [],
      products: [],
      warnings: [],
      alternatives: fallbackAlternatives,
      materialOptions: [],
      followUpQuestions: [
        "Как помыть окна без разводов",
        "Пятно красного вина или сока на диване",
        "Запах в холодильнике — чем помыть внутри",
      ],
      confidence,
    };
  }

  const chemicalExclusions = extractChemicalExclusions(query.toLowerCase().replaceAll("ё", "е"));
  const chemicallyAdaptedSteps = adaptStepsForChemicalExclusions(primary.diySteps, chemicalExclusions);
  if (!chemicallyAdaptedSteps) {
    return buildChemicalExclusionConflictAnswer(primary, confidence);
  }
  const protocolSolution = hasAnyChemicalExclusion(chemicalExclusions)
    ? {
        ...primary,
        diySteps: chemicallyAdaptedSteps,
        diyCostNote: adaptNoteForChemicalExclusions(primary.diyCostNote, chemicalExclusions),
        proTimeNote: adaptNoteForChemicalExclusions(primary.proTimeNote, chemicalExclusions),
      }
    : primary;

  const unsupportedSuedeMaterial = isUnsupportedSuedeMaterial(protocolSolution, effectiveContext);
  const products = unsupportedSuedeMaterial
    ? []
    : filterProductsForChemicalExclusions(
      filterSafeProducts(effectiveContext?.material ? { ...protocolSolution, material: effectiveContext.material } : protocolSolution, safetyMap),
      chemicalExclusions
    );
  const warnings = unsupportedSuedeMaterial
    ? [
        "Для замши и нубука этот влажный протокол не подходит: вода и мыльная пена оставляют разводы и залипают ворс.",
        ...protocolSolution.warnings,
      ]
    : buildContextualWarnings(protocolSolution, effectiveContext);
  const verdict = unsupportedSuedeMaterial
    ? {
        recommendation: "pro" as const,
        badge: "Замша или нубук · Влажный протокол не подходит",
        summary: protocolSolution.whenToCallPro,
      }
    : buildVerdict(protocolSolution, effectiveContext);
  const orderedSteps = unsupportedSuedeMaterial ? [] : [...protocolSolution.diySteps].sort((a, b) => a.order - b.order);
  const firstAid = unsupportedSuedeMaterial
    ? "Не мочите замшу или нубук водой и мыльной пеной: до мастера допустима только бережная сухая чистка специальной щёткой."
    : orderedSteps[0]?.instruction;

  const extraRelated =
    ordered.length > 1
      ? ordered.slice(1)
      : relatedSolutions(protocolSolution, pool, 2);

  const alternatives: AssistantAlternative[] = extraRelated.slice(0, 3).map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    surface: s.surface,
    problemType: s.problemType,
  }));

  const base: Omit<AssistantAnswer, "mode" | "text"> = {
    verdict,
    firstAid,
    solution: {
      id: protocolSolution.id,
      slug: protocolSolution.slug,
      title: protocolSolution.title,
      surface: protocolSolution.surface,
      material: protocolSolution.material,
      problemType: protocolSolution.problemType,
      severity: protocolSolution.severity,
      relatedCategory: protocolSolution.relatedCategory,
      diyCostNote: protocolSolution.diyCostNote,
      proTimeNote: protocolSolution.proTimeNote,
      whenToCallPro: protocolSolution.whenToCallPro,
      isGuide: protocolSolution.id.startsWith("guide-"),
    },
    steps: orderedSteps,
    products,
    warnings,
    alternatives,
    materialOptions: getSolutionMaterialOptions(protocolSolution),
    // Follow-up chips отправляются как новый standalone query. При явном запрете
    // средства они потеряли бы это ограничение и вернули запрещённую химию.
    followUpQuestions: hasAnyChemicalExclusion(chemicalExclusions) ? [] : getFollowUpQuestions(protocolSolution),
    confidence,
  };

  if (env?.AI && !unsupportedSuedeMaterial) {
    try {
      const estimateSummary = formatEstimateSummaryForPrompt(
        protocolSolution,
        estimates,
        effectiveContext?.countryCode ?? "BY"
      );
      const userPrompt = buildGroundedPrompt(query, protocolSolution, products, effectiveContext, estimateSummary);
      const text = await runChatCompletionWithFallback(
        env.AI,
        [
          { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        700,
        0.2
      );
      if (
        text &&
        !hasUngroundedHighRiskChemistry(text, protocolFactsFromPrompt(userPrompt)) &&
        !instructsDangerousChemicalMixing(text) &&
        !mentionsExcludedChemical(text, chemicalExclusions)
      ) {
        return { ...base, mode: "answer", text };
      }
      if (text) {
        console.warn("[assistant:answer_grounding_rejected]");
      }
    } catch (err) {
      console.error("[assistant:answer_error]", err);
    }
  }

  return {
    ...base,
    mode: "protocol",
    text: unsupportedSuedeMaterial
      ? buildUnsupportedSuedeAnswer(query, protocolSolution, effectiveContext)
      : buildProtocolAnswer(query, protocolSolution, products, effectiveContext),
  };
}
