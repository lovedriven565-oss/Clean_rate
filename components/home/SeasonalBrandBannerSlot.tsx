import type { CountryCode } from "@/lib/markets";
import type { ShelfProduct } from "@/lib/products/zone-shelf";
import type { EligibleAd } from "@/lib/types";
import { DeferredSeasonalBrandBanner } from "./DeferredHomeIslands";

interface SeasonalBrandBannerSlotProps {
  ads: Partial<Record<CountryCode, EligibleAd | null>>;
  shelfProducts?: ShelfProduct[];
}

/** Server-gate: без одобренной кампании рекламный островок вообще не рендерится. */
export function SeasonalBrandBannerSlot({ ads, shelfProducts }: SeasonalBrandBannerSlotProps) {
  if (!Object.values(ads).some(Boolean)) return null;
  return <DeferredSeasonalBrandBanner ads={ads} shelfProducts={shelfProducts} />;
}
