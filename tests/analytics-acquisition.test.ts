import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyAcquisition } from "../lib/analytics/acquisition.js";
import { parseClickEvent, sanitizeMetadata } from "../lib/analytics/validation.js";

describe("analytics acquisition classification", () => {
  it("classifies organic search by referrer host without storing path or query", () => {
    const result = classifyAcquisition(
      "https://chistolab.pro/solutions/vino-na-divane",
      "https://www.google.com/search?q=%D0%B2%D0%B8%D0%BD%D0%BE+%D0%BD%D0%B0+%D0%B4%D0%B8%D0%B2%D0%B0%D0%BD%D0%B5"
    );
    assert.equal(result.acquisitionChannel, "organic_search");
    assert.equal(result.acquisitionSource, "google");
    assert.equal(result.landingPath, "/solutions/vino-na-divane");
    assert.equal(JSON.stringify(result).includes("search?q"), false);
  });

  it("classifies Yandex as organic search and Telegram as social", () => {
    assert.equal(
      classifyAcquisition("https://chistolab.pro/", "https://yandex.ru/search/?text=test").acquisitionSource,
      "yandex"
    );
    assert.equal(
      classifyAcquisition("https://chistolab.pro/", "https://t.me/cleaning_channel/123").acquisitionChannel,
      "social"
    );
  });

  it("uses explicit safe UTM labels and rejects contact-like values", () => {
    const clean = classifyAcquisition(
      "https://chistolab.pro/?utm_source=Google&utm_medium=organic&utm_campaign=winter-launch"
    );
    assert.equal(clean.acquisitionChannel, "organic_search");
    assert.equal(clean.acquisitionSource, "google");

    const unsafe = classifyAcquisition("https://chistolab.pro/?utm_source=boss%40example.com&utm_medium=cpc");
    assert.equal(unsafe.acquisitionSource, "utm");
    assert.equal(unsafe.acquisitionChannel, "paid_search");
  });

  it("separates direct, internal and generic referral visits", () => {
    assert.equal(classifyAcquisition("https://chistolab.pro/").acquisitionChannel, "direct");
    assert.equal(
      classifyAcquisition("https://chistolab.pro/solutions", "https://chistolab.pro/").acquisitionChannel,
      "internal"
    );
    const referral = classifyAcquisition("https://chistolab.pro/", "https://blog.example.com/post/1");
    assert.equal(referral.acquisitionChannel, "referral");
    assert.equal(referral.acquisitionSource, "blog.example.com");
  });
});

describe("analytics acquisition validation", () => {
  it("keeps allowlisted acquisition metadata and strips query from landingPath", () => {
    const metadata = sanitizeMetadata({
      acquisitionChannel: "Organic_Search!",
      acquisitionSource: "google",
      acquisitionMedium: "organic",
      acquisitionCampaign: "winter-launch",
      landingPath: "/solutions/vino-na-divane?utm_source=secret",
      query: "private text",
    });
    assert.deepEqual(metadata, {
      acquisitionChannel: "organic_search",
      acquisitionSource: "google",
      acquisitionMedium: "organic",
      acquisitionCampaign: "winter-launch",
      landingPath: "/solutions/vino-na-divane",
    });
  });

  it("accepts a page view with acquisition metadata", () => {
    const event = parseClickEvent({
      entityType: "page",
      entityId: "/solutions/vino-na-divane",
      eventType: "view",
      path: "/solutions/vino-na-divane?utm_source=test",
      metadata: { acquisitionChannel: "organic_search", acquisitionSource: "yandex" },
    });
    assert.equal(event?.eventType, "view");
    assert.equal(event?.metadata?.acquisitionChannel, "organic_search");
    assert.equal(event?.path, "/solutions/vino-na-divane");
  });
});
