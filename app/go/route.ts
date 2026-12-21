import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveOutboundTarget } from "@/lib/analytics/outbound-server";
import { sanitizeMetadata, sanitizePath } from "@/lib/analytics/validation";
import { recordAnalyticsEvent } from "@/lib/db/queries";
import { checkRateLimit, isObviousAutomationRequest } from "@/lib/security/guard";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  type: z.enum(["company", "brand", "product", "campaign"]),
  id: z.string().trim().min(1).max(160),
  target: z.enum(["website", "telegram"]).default("website"),
  placement: z.string().trim().max(120).optional(),
  category: z.string().trim().max(64).optional(),
  solution: z.string().trim().max(120).optional(),
  cta: z.string().trim().max(48).optional(),
  brand: z.string().trim().max(120).optional(),
  zones: z.string().trim().max(80).optional(),
  cc: z.string().regex(/^[A-Z]{2}$/).optional(),
  from: z.string().max(400).optional(),
  pvid: z.uuid().optional(),
  acquisitionChannel: z.string().max(80).optional(),
  acquisitionSource: z.string().max(80).optional(),
  acquisitionMedium: z.string().max(80).optional(),
  acquisitionCampaign: z.string().max(80).optional(),
  landingPath: z.string().max(400).optional(),
});

function sameOriginRefererPath(request: Request): string | undefined {
  const raw = request.headers.get("referer");
  if (!raw) return undefined;
  try {
    const referer = new URL(raw);
    const current = new URL(request.url);
    if (referer.origin !== current.origin) return undefined;
    return sanitizePath(referer.pathname);
  } catch {
    return undefined;
  }
}

function badRequest() {
  return NextResponse.json({ ok: false, error: "Некорректная ссылка перехода" }, { status: 400 });
}

function notFound() {
  return NextResponse.json({ ok: false, error: "Цель перехода не найдена" }, { status: 404 });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.search.length > 1800) return badRequest();

  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
  if (!parsed.success) return badRequest();
  const query = parsed.data;

  const resolution = await resolveOutboundTarget({
    entityType: query.type,
    entityId: query.id,
    targetType: query.target,
  });
  if (!resolution) return notFound();

  const response = NextResponse.redirect(resolution.url, 302);
  response.headers.set("Cache-Control", "private, no-store");

  // UX важнее аналитики: даже при лимите или отказе хранилища пользователь
  // всё равно попадает на целевой сайт, просто такой переход не считается.
  const allowed = await checkRateLimit(request, "EVENT_LIMITER", "outbound");
  if (!allowed || isObviousAutomationRequest(request)) return response;

  const metadata = sanitizeMetadata({
    placement: query.placement,
    categoryId: query.category,
    solutionId: query.solution,
    ctaType: query.cta,
    brandId: query.brand,
    zones: query.zones,
    acquisitionChannel: query.acquisitionChannel,
    acquisitionSource: query.acquisitionSource,
    acquisitionMedium: query.acquisitionMedium,
    acquisitionCampaign: query.acquisitionCampaign,
    landingPath: query.landingPath,
    source: "outbound",
    ...resolution.metadata,
  });

  try {
    await recordAnalyticsEvent({
      eventId: crypto.randomUUID(),
      campaignId: resolution.campaignId,
      entityType: resolution.entityType,
      entityId: resolution.entityId,
      eventType: resolution.eventType,
      pageViewId: query.pvid,
      path: sanitizePath(query.from) ?? sameOriginRefererPath(request),
      countryCode: query.cc,
      metadata,
    });
  } catch {
    // Аналитика не должна превращаться в broken outbound link: redirect уже готов.
  }

  return response;
}
