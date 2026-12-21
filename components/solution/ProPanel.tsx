"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock, MessageCircle, Sparkles, Star } from "lucide-react";
import { CompanyAvatar } from "@/components/CompanyAvatar";
import { PhoneButton } from "@/components/PhoneButton";
import { useRegion } from "@/components/providers/RegionProvider";
import { StickyCallBar } from "@/components/StickyCallBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { categoryLandingHref } from "@/lib/categories";
import { formatRating } from "@/lib/format";
import { buildProCompanies } from "@/lib/solutions/diagnostic";
import type { PriceEstimate, Solution } from "@/lib/types";
import type { CompanyTrustContact } from "@/lib/companies/contact";
import { PriceRange } from "./PriceRange";
import { TrackedOutboundLink } from "@/components/analytics/TrackedOutboundLink";

export function ProPanel({
  solution,
  companies,
  estimates,
}: {
  solution: Solution;
  companies: CompanyTrustContact[];
  estimates: PriceEstimate[];
}) {
  const { market, city, resolved } = useRegion();
  // Органический порядок по доверию (как на главной); спонсор — отдельной помеченной строкой сверху.
  const { sponsor, organic } = buildProCompanies(companies, solution, {
    cities: market.cities.map((c) => c.name),
    countryCode: market.countryCode,
  });
  const picked = sponsor ? [sponsor, ...organic] : organic;
  const primary = organic[0] ?? sponsor;
  const ratingHref = solution.relatedCategory ? categoryLandingHref(city.slug, solution.relatedCategory) : "/rating";

  return (
    <section
      id="pro"
      aria-labelledby="pro-title"
      className="data-surface scroll-mt-32 flex h-full min-w-0 flex-col rounded-panel p-6 sm:p-8"
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal">
            <Sparkles className="h-3.5 w-3.5" />
            Путь 2
          </span>
          <h2 id="pro-title" className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
            Вызвать мастера
          </h2>
        </div>
        {solution.proTimeNote && (
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex">
            <Clock className="h-3.5 w-3.5" />
            {solution.proTimeNote}
          </span>
        )}
      </header>

      <p className="mt-6 text-[15px] leading-7 text-foreground">{solution.whenToCallPro}</p>

      {solution.proTimeNote && (
        <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground sm:hidden">
          <Clock className="h-3.5 w-3.5" />
          {solution.proTimeNote}
        </p>
      )}

      <PriceRange estimates={estimates} className="mt-6" />

      <div className="mt-8 flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold text-foreground">Компании{resolved ? ` · ${city.name}` : " рядом"}</h3>
        <Link href={ratingHref} className="inline-flex items-center gap-1 text-xs font-semibold text-teal">
          Весь рейтинг
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {picked.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {picked.map((company) => (
            <li key={company.id}>
              <CompanyRow company={company} sponsor={company.id === sponsor?.id} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-control border border-dashed border-border bg-card/60 p-5 text-sm leading-6 text-muted-foreground">
          {solution.relatedCategory === null ? (
            <>
              Для этой задачи в каталоге пока нет точной профильной категории, поэтому мы не подменяем мастеров соседними услугами. Перед заказом прямо уточняйте у компании опыт именно с вашей задачей.
            </>
          ) : (
            <>
              В {resolved ? city.nameIn : "вашем городе"} компании ещё подключаются к платформе.{" "}
              <Link href="/for-partners" className="font-semibold text-teal">
                Разместить компанию
              </Link>
            </>
          )}
        </div>
      )}

      <p className="mt-6 text-xs leading-5 text-muted-foreground">
        Контакт прямой: платформа не берёт комиссию и не передаёт ваши данные. Спонсорские размещения отмечены открыто и не влияют на оценку.
      </p>

      <StickyCallBar
        label={primary ? primary.name : resolved ? `Мастера · ${city.name}` : "Мастера рядом"}
        phone={primary?.phone}
        telegramUrl={primary?.telegramUrl}
        companyId={primary?.id}
        categoryId={primary?.categories[0]}
        fallbackHref={ratingHref}
        fallbackLabel="Смотреть рейтинг"
        placement="solution.sticky_bar"
      />
    </section>
  );
}

function CompanyRow({ company, sponsor = false }: { company: CompanyTrustContact; sponsor?: boolean }) {
  const hasRating =
    company.reviewCount > 0 && (company.ratingSource === "google" || company.ratingSource === "yandex");
  const categoryId = company.categories[0];

  return (
    <article className="flex flex-col gap-3 rounded-control border border-border/80 bg-card p-4 transition-colors hover:border-teal/30 sm:flex-row sm:items-center">
      <Link href={`/companies/${company.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
        <CompanyAvatar id={company.id} name={company.name} size="md" className="shrink-0" />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-foreground">{company.name}</span>
            {company.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-teal" />}
            {sponsor && <StatusBadge variant="sponsor" />}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            {hasRating ? (
              <span className="inline-flex items-center gap-1 text-ad">
                <Star className="h-3 w-3 fill-star text-star" />
                {formatRating(company.baseRating)} · {company.reviewCount}
              </span>
            ) : (
              <span>Пока нет отзывов</span>
            )}
            {company.experienceYears ? <span>· {company.experienceYears} лет опыта</span> : null}
          </span>
        </span>
      </Link>

      <div className="flex shrink-0 items-center gap-2">
        {company.phone && (
          <PhoneButton phone={company.phone} companyId={company.id} categoryId={categoryId} compact placement="solution.pro_panel" />
        )}
        {company.telegramUrl && (
          <TrackedOutboundLink
            outbound={{ entityType: "company", entityId: company.id, targetType: "telegram", categoryId, placement: "solution.pro_panel" }}
            aria-label={`Telegram ${company.name}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-teal/40 hover:text-teal"
          >
            <MessageCircle className="h-4 w-4" />
          </TrackedOutboundLink>
        )}
      </div>
    </article>
  );
}
