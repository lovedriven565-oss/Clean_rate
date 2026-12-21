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
