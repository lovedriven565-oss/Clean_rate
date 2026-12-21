"use client";

import { Globe, Mail, MessageCircle } from "lucide-react";
import type { CompanyContactInfo } from "@/lib/companies/contact";
import { PhoneButton } from "@/components/PhoneButton";
import { cn } from "@/lib/utils";
import { TrackedOutboundLink } from "@/components/analytics/TrackedOutboundLink";

/**
 * Контакты компании. Один главный CTA (телефон, иначе Telegram) — заполненная кнопка,
 * остальные каналы вторичны. `compact` — для карточек: короче кнопка, вторичные каналы только иконками.
 */
export function CompanyContactActions({ company, compact = false, placement, className }: { company: CompanyContactInfo; compact?: boolean; placement?: string; className?: string }) {
  const categoryId = company.categories[0];

  const primaryClass = cn(
    "inline-flex items-center justify-center gap-2 rounded-full bg-brand font-semibold text-brand-foreground shadow-sm shadow-brand/30 transition-transform hover:-translate-y-0.5",
    compact ? "h-11 flex-1 px-4 text-xs sm:flex-none" : "h-11 px-5 text-sm"
  );
  const secondaryClass = cn(
    "inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card font-semibold text-foreground transition-colors hover:border-brand/60 hover:text-primary",
    compact ? "h-11 w-11" : "h-11 px-4 text-sm"
  );
  const iconClass = compact ? "h-3.5 w-3.5" : "h-4 w-4";
  const phoneIsPrimary = Boolean(company.phone);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {company.phone && (
        <PhoneButton phone={company.phone} companyId={company.id} categoryId={categoryId} compact={compact} placement={placement} />
      )}
      {company.telegramUrl && (
        <TrackedOutboundLink
          outbound={{ entityType: "company", entityId: company.id, targetType: "telegram", categoryId, placement }}
          aria-label={`Telegram ${company.name}`}
          className={phoneIsPrimary ? secondaryClass : primaryClass}
        >
          <MessageCircle className={iconClass} />
          {(!compact || !phoneIsPrimary) && "Telegram"}
        </TrackedOutboundLink>
      )}
      {company.websiteUrl && (
        <TrackedOutboundLink
          outbound={{ entityType: "company", entityId: company.id, targetType: "website", categoryId, placement }}
          aria-label={`Сайт ${company.name}`}
          className={secondaryClass}
        >
          <Globe className={iconClass} />
          {!compact && "Сайт"}
        </TrackedOutboundLink>
      )}
      {company.email && !compact && (
        <a href={`mailto:${company.email}`} className={secondaryClass}>
          <Mail className={iconClass} />
          Email
        </a>
      )}
    </div>
  );
}
