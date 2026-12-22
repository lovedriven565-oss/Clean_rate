import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Биндинги Workers Rate Limiting из wrangler.jsonc (`ratelimits`). */
export type LimiterName = "LEAD_LIMITER" | "EVENT_LIMITER" | "SEARCH_LIMITER" | "ASSISTANT_LIMITER";

/**
 * IP клиента. Для анонимных форм и событий другого стабильного идентификатора нет,
 * поэтому лимиты заданы с запасом на общий NAT/мобильные сети.
 */
export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/**
 * true — запрос можно обрабатывать. Вне Workers (next dev, тесты) биндинга нет → пропускаем:
 * лимит — защита прода, а не бизнес-правило.
 */
export async function checkRateLimit(request: Request, limiter: LimiterName, scope: string): Promise<boolean> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const binding = (ctx.env as Partial<Record<LimiterName, RateLimit>>)[limiter];
    if (!binding) {
      if (process.env.NODE_ENV === "production") console.warn(`[guard] биндинг ${limiter} не найден, лимит не применён`);
      return true;
    }
    const { success } = await binding.limit({ key: `${scope}:${clientIp(request)}` });
    return success;
  } catch {
    return true;
  }
}

/**
 * Транзитная проверка очевидных роботов: user-agent не сохраняется и не попадает
 * в analytics metadata. Нужна, чтобы сканеры и headless-проверки не становились
 * спросом или кликами в партнёрской статистике. Не является полноценной bot-management системой.
 */
export function isObviousAutomationRequest(request: Request): boolean {
  const ua = request.headers.get("user-agent")?.toLowerCase() ?? "";
  if (!ua) return true;
  return /(?:bot|crawler|spider|curl|wget|python-requests|headless|lighthouse|pagespeed|pingdom|gtmetrix|scanner|sqlmap|nikto|nmap|undici|axios|postmanruntime|^node)/i.test(ua);
}

export function tooManyRequests() {
  return NextResponse.json(
    { ok: false, error: "Слишком много запросов. Попробуйте через минуту." },
    { status: 429, headers: { "Retry-After": "60" } }
  );
}

/**
 * Строгий лимит для дорогих операций (платный ИИ): в отличие от checkRateLimit,
 * отсутствие биндинга или сбой в production — это "unavailable", а не пропуск.
 * В dev/тестах без Workers-контекста возвращаем "ok", чтобы локально работало.
 */
export type StrictLimitResult = "ok" | "limited" | "unavailable";

/** Строгий лимит для платных AI-операций: сбой защиты в production закрывает endpoint. */
export async function checkStrictRateLimit(
  request: Request,
  limiter: LimiterName | "PHOTO_LIMITER",
  scope: string
): Promise<StrictLimitResult> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const binding = (ctx.env as Partial<Record<LimiterName | "PHOTO_LIMITER", RateLimit>>)[limiter];
    if (!binding) {
      return process.env.NODE_ENV === "production" ? "unavailable" : "ok";
    }
    const { success } = await binding.limit({ key: `${scope}:${clientIp(request)}` });
    return success ? "ok" : "limited";
  } catch {
    return process.env.NODE_ENV === "production" ? "unavailable" : "ok";
  }
}

export async function checkPhotoRateLimit(request: Request): Promise<StrictLimitResult> {
  return checkStrictRateLimit(request, "PHOTO_LIMITER", "photo");
}

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Серверная проверка токена Cloudflare Turnstile. Без TURNSTILE_SECRET_KEY (dev) проверка
 * пропускается; в проде секрет обязателен, иначе формы открыты для ботов.
 */
export async function verifyTurnstile(token: string | undefined, request: Request): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") console.warn("[guard] TURNSTILE_SECRET_KEY не задан, проверка бота отключена");
    return true;
  }
  if (!token) return false;
  try {
    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    body.append("remoteip", clientIp(request));
    const res = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/**
 * Строгая проверка Turnstile для платных AI-операций: в production без
 * настроенного секрета — отказ (fail closed), в dev без секрета — пропуск,
 * как у обычных форм.
 */
export async function verifyTurnstileRequired(
  token: string | undefined,
  request: Request
): Promise<boolean> {
  if (process.env.NODE_ENV === "production" && !process.env.TURNSTILE_SECRET_KEY) {
    console.error("[guard] TURNSTILE_SECRET_KEY не задан — защищённый эндпоинт закрыт");
    return false;
  }
  return verifyTurnstile(token, request);
}
