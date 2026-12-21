import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const advertisingPage = readFileSync(new URL("../app/advertising/page.tsx", import.meta.url), "utf8");
const footer = readFileSync(new URL("../components/Footer.tsx", import.meta.url), "utf8");
const terms = readFileSync(new URL("../app/terms/page.tsx", import.meta.url), "utf8");
const ratingMethodology = readFileSync(new URL("../app/rating/methodology/page.tsx", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
const forPartners = readFileSync(new URL("../app/for-partners/page.tsx", import.meta.url), "utf8");
const forBrands = readFileSync(new URL("../app/for-brands/page.tsx", import.meta.url), "utf8");

describe("trust layer: публичная рекламная политика", () => {
  it("фиксирует разделение рекламы, химический допуск и честные ограничения статистики", () => {
    assert.ok(advertisingPage.includes("Видимость продаётся. Доверие — нет."));
    assert.ok(advertisingPage.includes("Рейтинг не продаётся"));
    assert.ok(advertisingPage.includes("химическая совместимость"));
    assert.ok(advertisingPage.includes("не является полноценной antifraud-системой"));
    assert.ok(advertisingPage.includes("не менее секунды"));
    assert.ok(!advertisingPage.includes("гарантируем клики"));
  });

  it("показывает публичную почту платформы в футере как mailto-ссылку", () => {
    assert.ok(footer.includes("SITE_CONTACT_EMAIL"));
    assert.ok(footer.includes("mailto:${SITE_CONTACT_EMAIL}"));
  });

  it("связана с футером, sitemap, terms и методологией рейтинга", () => {
    assert.ok(footer.includes('href: "/advertising"'));
    assert.ok(sitemap.includes('absoluteUrl("/advertising")'));
    assert.ok(terms.includes('href="/advertising"'));
    assert.ok(ratingMethodology.includes('href="/advertising"'));
    assert.ok(forPartners.includes('href="/advertising"'));
    assert.ok(forBrands.includes('href="/advertising"'));
  });

  it("не скрывает ограничения проверки компаний и подтверждения брендов", () => {
    assert.ok(ratingMethodology.includes("Это не лицензия, не аудит юрлица"));
    assert.ok(ratingMethodology.includes("не делает компанию официальным сервисным центром"));
  });
});
