import type { Campaign } from "@/lib/types";

const CAMPAIGN_CLICK_EVENTS = new Set(["phone", "website", "telegram"]);

/**
 * Открыто ли окно измерения кампании. Публичные analytics endpoints не должны
 * накручивать draft/paused/completed кампании или кампании вне срока/лимита:
 * такие события либо устарели, либо пришли не из реально показанного слота.
 */
export function isCampaignMeasurementOpen(campaign: Campaign, eventType: string, now = new Date()): boolean {
  if (campaign.status !== "active") return false;
  const time = now.getTime();
  if (campaign.startsAt && campaign.startsAt.getTime() > time) return false;
  if (campaign.endsAt && campaign.endsAt.getTime() < time) return false;

  if (eventType === "impression" && campaign.maxImpressions != null && campaign.currentImpressions >= campaign.maxImpressions) {
    return false;
  }
  if (CAMPAIGN_CLICK_EVENTS.has(eventType) && campaign.maxClicks != null && campaign.currentClicks >= campaign.maxClicks) {
    return false;
  }
  return true;
}
