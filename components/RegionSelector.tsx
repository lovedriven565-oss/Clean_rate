"use client";

import { ChevronDown, MapPin } from "lucide-react";
import { useRegion } from "@/components/providers/RegionProvider";
import { ENABLED_MARKETS, isEnabledCountry, openCities, type CountryCode } from "@/lib/markets";
import { cn } from "@/lib/utils";

type RegionValue = `${CountryCode}:${string}`;

const groups = ENABLED_MARKETS.map((market) => ({ market, cities: openCities(market) }));

/**
 * Выбор страны и города. Значение хранится во внешнем region-store (cookie ch_region),
 * поэтому смена региона мгновенно меняет валюту смет и список компаний без перезагрузки.
 */
export function RegionSelector({ className, variant = "pill" }: { className?: string; variant?: "pill" | "block" }) {
  const { countryCode, citySlug, resolved, setRegion } = useRegion();
  const value: RegionValue = `${countryCode}:${citySlug}`;

  function handleChange(next: string | null) {
    if (!next) return;
    const [country, slug] = next.split(":");
    if (isEnabledCountry(country)) setRegion(country, slug);
  }

  return (
    <span className={cn("relative inline-flex", variant === "block" && "w-full", className)}>
      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-primary" aria-hidden />
      <select
        aria-label="Выбрать регион"
        value={resolved ? value : ""}
        onChange={(event) => handleChange(event.target.value)}
        className={cn(
          "appearance-none border border-border/80 py-0 pl-9 pr-9 text-sm font-medium text-foreground outline-none transition-colors hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-primary/15",
          variant === "pill" ? "h-10 rounded-full bg-card/65" : "h-12 w-full rounded-control bg-card"
        )}
      >
        <option value="" disabled hidden>
          Регион
        </option>
        {groups.map(({ market: m, cities }) => (
          <optgroup key={m.countryCode} label={`${m.name} · ${m.currency}`}>
            {cities.map((c) => (
              <option key={c.slug} value={`${m.countryCode}:${c.slug}`}>
                {c.name} · {m.countryCode}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </span>
  );
}
