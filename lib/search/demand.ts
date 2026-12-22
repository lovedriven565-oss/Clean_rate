import { tokenizeRussianStems } from "./intent-router";

/** true — технический probe сканера/автотеста, а не бытовой или коммерческий спрос. */
export function isNoiseDemandQuery(query: string): boolean {
  const lower = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (/^(etc|proc|var|usr|bin|boot|root)(?:\s|$)/.test(lower)) return true;
  if (lower === "env" || lower === "http" || lower === "https") return true;
  return /encodeuricomponent|meta-data|wp-admin|wp-login|xmlrpc|phpmyadmin/.test(lower);
}

/**
 * Очищает пропущенный поисковый запрос перед записью в «Радар спроса»:
 * отсекает email, телефонные номера, адреса с длинными числами и ссылки,
 * сохраняя только поисковые слова (Zero-PII).
 */
export function sanitizeDemandSearchQuery(raw: string): string | null {
  let q = raw.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "");
  q = q.replace(/[\d+()\-\s]{5,}/g, " ");
  q = q.replace(/https?:\/\/\S+/gi, " ");
  q = q.replace(/[^\p{L}\p{N}\s-]/gu, " ");
  q = q.trim().replace(/\s+/g, " ");
  if (q.length < 2 || !/\p{L}/u.test(q)) return null;

  // Сканеры уязвимостей не являются спросом на уборку. После санитизации их пути
  // выглядят как безобидные слова (`etc passwd`, `proc self environ`), поэтому
  // отсекаем именно технические шаблоны, а не только исходные slash-символы.
  if (isNoiseDemandQuery(q)) return null;
  return q.slice(0, 80);
}


const DEMAND_TOPIC_FUNCTION_WORDS = new Set([
  "и", "или", "на", "в", "во", "с", "со", "из", "от", "для", "по", "после", "без", "как", "чем", "у",
]);

function trimFunctionWords(tokens: string[]): string[] {
  const copy = [...tokens];
  while (copy[0] && DEMAND_TOPIC_FUNCTION_WORDS.has(copy[0])) copy.shift();
  while (copy.at(-1) && DEMAND_TOPIC_FUNCTION_WORDS.has(copy.at(-1) as string)) copy.pop();
  return copy;
}

/**
 * Превращает свободный вопрос assistant в тему спроса только из словаря предметной
 * области. Это строже обычного sanitize: имя, улица, район или любое другое слово,
 * которого нет в редакционном корпусе протоколов/интентов, физически не попадает
 * в analytics. Функциональные слова сохраняются лишь между словарными терминами
 * для читаемости («пятно кофе на диване»).
 */
export function extractDemandTopicQuery(raw: string, domainCorpusTexts: Iterable<string>): string | null {
  const safe = sanitizeDemandSearchQuery(raw);
  if (!safe) return null;

  const vocabulary = new Set<string>();
  for (const text of domainCorpusTexts) {
    for (const stem of tokenizeRussianStems(text)) {
      if (stem.length >= 3) vocabulary.add(stem);
    }
  }
  if (vocabulary.size === 0) return null;

  const kept = safe
    .toLowerCase()
    .split(/\s+/)
    // Дефис не должен склеивать имя/фамилию со словарным словом: каждая часть
    // проверяется отдельно, иначе «Петрова-хлор» целиком попала бы в analytics.
    .flatMap((token) => token.split("-"))
    .filter((token) => {
      if (!token) return false;
      if (DEMAND_TOPIC_FUNCTION_WORDS.has(token)) return true;
      return tokenizeRussianStems(token).some((stem) => vocabulary.has(stem));
    });

  const topic = trimFunctionWords(kept).join(" ").replace(/\s+/g, " ").trim();
  if (topic.length < 2 || !/\p{L}/u.test(topic)) return null;
  return topic.slice(0, 80);
}
