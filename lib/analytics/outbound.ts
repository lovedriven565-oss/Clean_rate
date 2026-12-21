import type { AcquisitionMetadata } from "./acquisition";

export type OutboundEntityType = "company" | "brand" | "product" | "campaign";
export type OutboundTargetType = "website" | "telegram";

export interface OutboundHrefOptions {
  entityType: OutboundEntityType;
  entityId: string;
  targetType?: OutboundTargetType;
  campaignId?: string;
  placement?: string;
  categoryId?: string;
  solutionId?: string;
  ctaType?: string;
  brandId?: string;
  zones?: string;
  countryCode?: string;
  /** Внутренний путь страницы-источника, без query/hash. */
  path?: string;
  /** Первичный канал привлечения, вычисленный на клиенте без cookies/visitor-ID. */
  acquisition?: AcquisitionMetadata;
  /** ID текущего просмотра страницы для воронки внутри одного визита. */
  pageViewId?: string;
}

function clean(value: string | undefined, max = 160): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, max);
}

function cleanPath(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cut = value.split(/[?#]/, 1)[0];
  if (!cut.startsWith("/") || cut.startsWith("//")) return undefined;
  return cut.slice(0, 200);
}

/**
 * Внутренняя ссылка-редирект для измеримого перехода наружу.
 * Внешний URL сюда не передаётся: `/go` разрешает цель только по id сущности
 * из каталога, поэтому endpoint нельзя использовать как открытый redirect-proxy.
 */
export function buildOutboundHref(options: OutboundHrefOptions): string {
  const params = new URLSearchParams();
  params.set("type", options.entityType);
  params.set("id", clean(options.entityId) ?? "");
  params.set("target", options.targetType ?? "website");

  const optional: Array<[string, string | undefined, number?]> = [
    ["campaign", clean(options.campaignId, 128)],
    ["placement", clean(options.placement, 120)],
    ["category", clean(options.categoryId, 64)],
    ["solution", clean(options.solutionId, 120)],
    ["cta", clean(options.ctaType, 48)],
    ["brand", clean(options.brandId, 120)],
    ["zones", clean(options.zones, 80)],
    ["cc", clean(options.countryCode, 2)?.toUpperCase()],
    ["from", cleanPath(options.path)],
    ["pvid", clean(options.pageViewId, 64)],
  ];
  for (const [key, value] of optional) {
    if (value) params.set(key, value);
  }

  const acquisition = options.acquisition;
  if (acquisition) {
    const acquisitionParams: Array<[string, string | undefined]> = [
      ["acquisitionChannel", clean(acquisition.acquisitionChannel, 80)],
      ["acquisitionSource", clean(acquisition.acquisitionSource, 80)],
      ["acquisitionMedium", clean(acquisition.acquisitionMedium, 80)],
      ["acquisitionCampaign", clean(acquisition.acquisitionCampaign, 80)],
      ["landingPath", cleanPath(acquisition.landingPath)],
    ];
    for (const [key, value] of acquisitionParams) {
      if (value) params.set(key, value);
    }
  }

  return `/go?${params.toString()}`;
}
