export interface AcquisitionMetadata {
  acquisitionChannel: string;
  acquisitionSource?: string;
  acquisitionMedium?: string;
  acquisitionCampaign?: string;
  landingPath?: string;
}

const SEARCH_HOST_PATTERNS: Array<[source: string, pattern: RegExp]> = [
  ["google", /(^|\.)google\.[a-z.]+$/i],
  ["yandex", /(^|\.)(yandex|ya)\.[a-z.]+$/i],
  ["bing", /(^|\.)bing\.com$/i],
  ["duckduckgo", /(^|\.)duckduckgo\.com$/i],
  ["mailru", /(^|\.)go\.mail\.ru$/i],
  ["rambler", /(^|\.)rambler\.ru$/i],
  ["yahoo", /(^|\.)yahoo\.com$/i],
];

const SOCIAL_UTM_SOURCES = new Set(["telegram", "vk", "youtube", "instagram", "facebook", "tiktok", "ok"]);

const SOCIAL_HOST_PATTERNS: Array<[source: string, pattern: RegExp]> = [
  ["telegram", /(^|\.)(t\.me|telegram\.me|telegram\.org)$/i],
  ["vk", /(^|\.)vk\.com$/i],
  ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/i],
  ["instagram", /(^|\.)instagram\.com$/i],
  ["facebook", /(^|\.)facebook\.com$/i],
  ["tiktok", /(^|\.)tiktok\.com$/i],
  ["ok", /(^|\.)ok\.ru$/i],
];

function parseUrl(raw?: string): URL | null {
  if (!raw) return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function normalizeHost(url: URL | null): string | undefined {
  return url?.hostname.toLowerCase().replace(/^www\./, "") || undefined;
}

function matchHost(host: string | undefined, patterns: Array<[source: string, pattern: RegExp]>): string | undefined {
  if (!host) return undefined;
  return patterns.find(([, pattern]) => pattern.test(host))?.[0];
}

/**
 * UTM-значения — маркетинговые ярлыки, а не свободный текст: отбрасываем
 * email/телефоноподобные строки и оставляем ограниченный machine-safe alphabet.
 */
function sanitizeUtm(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.includes("@") || /(?:\+?\d[\d\s()\-]{7,}\d)/.test(trimmed)) return undefined;
  const normalized = trimmed.replace(/\s+/g, "-").replace(/[^a-z0-9а-яё._-]/gi, "").slice(0, 80);
  return normalized || undefined;
}

/**
 * Классифицирует первый заход без cookies и visitor-ID. Хранит только канал,
 * hostname источника без пути/query, контролируемые UTM-ярлыки и landing pathname.
 */
export function classifyAcquisition(rawUrl: string, rawReferrer?: string): AcquisitionMetadata {
  const url = parseUrl(rawUrl);
  if (!url) return { acquisitionChannel: "direct" };

  const utmSource = sanitizeUtm(url.searchParams.get("utm_source"));
  const utmMedium = sanitizeUtm(url.searchParams.get("utm_medium"));
  const utmCampaign = sanitizeUtm(url.searchParams.get("utm_campaign"));
  const referrer = parseUrl(rawReferrer);
  const referrerHost = normalizeHost(referrer);
  const currentHost = normalizeHost(url);
  const searchSource = matchHost(referrerHost, SEARCH_HOST_PATTERNS);
  const socialSource = matchHost(referrerHost, SOCIAL_HOST_PATTERNS);

  let channel = "direct";
  let source: string | undefined;

  if (utmSource || utmMedium || utmCampaign) {
    source = utmSource ?? "utm";
    if (utmMedium === "organic") channel = "organic_search";
    else if (utmMedium && ["cpc", "ppc", "paid", "paid_search"].includes(utmMedium)) channel = "paid_search";
    else if (utmMedium === "email") channel = "email";
    else if (utmMedium === "referral") channel = "referral";
    else if (utmMedium === "social" || (utmSource && SOCIAL_UTM_SOURCES.has(utmSource))) channel = "social";
    else channel = "campaign";
  } else if (!referrerHost) {
    channel = "direct";
  } else if (referrerHost === currentHost) {
    channel = "internal";
    source = referrerHost;
  } else if (searchSource) {
    channel = "organic_search";
    source = searchSource;
  } else if (socialSource) {
    channel = "social";
    source = socialSource;
  } else {
    channel = "referral";
    source = referrerHost;
  }

  return {
    acquisitionChannel: channel,
    ...(source ? { acquisitionSource: source } : {}),
    ...(utmMedium ? { acquisitionMedium: utmMedium } : {}),
    ...(utmCampaign ? { acquisitionCampaign: utmCampaign } : {}),
    landingPath: url.pathname.slice(0, 200) || "/",
  };
}
