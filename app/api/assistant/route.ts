import { z } from "zod";
import { NextResponse } from "next/server";
import { consult } from "@/lib/assistant/engine";
import {
  getAllSolutions,
  getIntentKeywords,
  getPriceEstimates,
  recordAnalyticsEvent,
} from "@/lib/db/queries";
import { getProductsSafetyMap } from "@/lib/ads/queries";
import { checkStrictRateLimit, tooManyRequests } from "@/lib/security/guard";
import { getSearchBindings } from "@/lib/search/semantic";
import { extractDemandTopicQuery } from "@/lib/search/demand";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_000;

const contextSchema = z
  .object({
    timing: z.enum(["fresh", "dried", "washed"]).optional(),
    material: z.string().trim().max(120).optional(),
    solutionSlug: z.string().trim().max(120).optional(),
    countryCode: z.string().trim().max(8).optional(),
  })
  .optional();

const bodySchema = z.object({
  message: z.string().trim().min(2).max(500),
  context: contextSchema,
});

async function readBoundedBody(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * POST /api/assistant — AI-консультант ChistoLab по чистке.
 * Отвечает строго по проверенным протоколам: без LLM отдаёт детерминированную
 * выжимку протокола с учётом уточнений триажа, с LLM — персонализированный
 * разбор технолога. Продукты с паспортом проходят гейт безопасности.
 */
export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.split(";", 1)[0].trim() !== "application/json") {
    return NextResponse.json({ error: "unsupported_media_type" }, { status: 415 });
  }

  const limit = await checkStrictRateLimit(request, "ASSISTANT_LIMITER", "assistant");
  if (limit === "unavailable") {
    return NextResponse.json({ error: "assistant_unavailable" }, { status: 503 });
  }
  if (limit === "limited") {
    return tooManyRequests();
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }

  const rawBody = await readBoundedBody(request, MAX_BODY_BYTES);
  if (rawBody === null) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }

  let rawJson: unknown = null;
  try {
    rawJson = JSON.parse(rawBody);
  } catch {
    rawJson = null;
  }
  const parsed = bodySchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const [env, solutions, keywords, safetyMap, estimates] = await Promise.all([
    getSearchBindings(),
    getAllSolutions(),
    getIntentKeywords(),
    getProductsSafetyMap(),
    getPriceEstimates(),
  ]);

  const answer = await consult({
    env,
    query: parsed.data.message,
    context: parsed.data.context,
    solutions,
    keywords,
    safetyMap,
    estimates,
  });

  // Промахи консультанта — дорожная карта новых протоколов. В analytics
  // попадает не свободный текст пользователя, а только тема из редакционного
  // словаря: имя, улица, район и любые неизвестные слова физически отбрасываются.
  const demandCorpusTexts = [
    ...solutions.flatMap((solution) => [
      solution.title,
      solution.material ?? "",
      ...(solution.searchKeywords ?? []),
      ...solution.diySteps.flatMap((step) => [step.instruction, step.tip ?? ""]),
      ...solution.warnings,
      solution.whenToCallPro,
    ]),
    ...keywords.map((keyword) => keyword.keyword),
  ];
  const safeDemandQuery = extractDemandTopicQuery(parsed.data.message, demandCorpusTexts);
  if (answer.mode === "empty" && !answer.safetyRefusal && safeDemandQuery) {
    await recordAnalyticsEvent({
      entityType: "page",
      entityId: "assistant",
      eventType: "view",
      path: "/assistant",
      countryCode: parsed.data.context?.countryCode,
      metadata: { placement: "assistant.miss", query: safeDemandQuery, capture: "domain-topic-v2" },
    });
  }

  return NextResponse.json(answer, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
