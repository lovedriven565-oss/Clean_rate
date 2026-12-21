import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { POST as clickPOST } from "../app/api/analytics/click/route.js";
import { GET } from "../app/go/route.js";
import { buildOutboundHref } from "../lib/analytics/outbound.js";
import { resolveOutboundTarget } from "../lib/analytics/outbound-server.js";
import { buildShelfProducts } from "../lib/products/zone-shelf.js";
import { seedAffiliateProducts, seedBrands, seedProducts, seedSolutionProducts } from "../db/seed-data.js";
import { activateDemoCampaigns } from "./helpers/demo-campaigns.js";

describe("server-side outbound tracking /go", () => {
  it("строит внутреннюю ссылку без внешнего URL и query-параметров страницы-источника", () => {
    const href = buildOutboundHref({
      entityType: "company",
      entityId: "spectrclean",
      targetType: "telegram",
      categoryId: "offices",
      placement: "rating.row",
      path: "/rating?utm_source=secret",
    });

    assert.ok(href.startsWith("/go?"));
    assert.equal(href.includes("t.me"), false);
    assert.equal(href.includes("utm_source"), false);
    const params = new URLSearchParams(href.slice(4));
    assert.equal(params.get("type"), "company");
    assert.equal(params.get("id"), "spectrclean");
    assert.equal(params.get("target"), "telegram");
    assert.equal(params.get("from"), "/rating");
  });

  it("разрешает telegram компании только по id из каталога", async () => {
    const resolution = await resolveOutboundTarget({ entityType: "company", entityId: "spectrclean", targetType: "telegram" });
    assert.equal(resolution?.url, "https://t.me/Spectr_Cleaning_Bot");
    assert.equal(resolution?.eventType, "telegram");
    assert.equal(resolution?.entityId, "spectrclean");
  });

  it("товары объединённой home-витрины используют affiliate id и редиректятся наружу", async () => {
    const shelf = buildShelfProducts(seedAffiliateProducts, seedProducts, seedSolutionProducts, seedBrands);
    const puzzi = shelf.find((product) => product.slug === "karcher-puzzi-10-1");
    assert.equal(puzzi?.id, "p1");
    const resolution = await resolveOutboundTarget({ entityType: "product", entityId: puzzi?.id ?? "", targetType: "website" });
    assert.equal(resolution?.url, "https://karchershop.by/moyushhij-pylesos-puzzi-10-1");
  });

  it("разрешает аффилиат-товар витрины, которого нет в safety-каталоге D1", async () => {
    const resolution = await resolveOutboundTarget({ entityType: "product", entityId: "p1", targetType: "website" });
    assert.equal(resolution?.url, "https://karchershop.by/moyushhij-pylesos-puzzi-10-1");
    assert.equal(resolution?.entityType, "product");
  });

  it("не хранит подтверждённо битые коммерческие redirect destinations", () => {
    const urls = [
      ...seedBrands.flatMap((brand) => [brand.websiteUrl, brand.affiliateUrl]),
      ...seedAffiliateProducts.map((product) => product.affiliateUrl),
    ].filter(Boolean);
    const forbidden = [
      "www.karcher.by",
      "bosch-professional.com/by/ru",
      "onliner.by/catalog/dreame",
      "21vek.by/dyson/",
      "www.dreame.com",
    ];
    for (const url of urls) {
      for (const fragment of forbidden) assert.ok(!url?.includes(fragment), `${url} still uses confirmed-broken ${fragment}`);
    }
  });

  it("не использует draft-кампанию как redirect endpoint", async () => {
    const resolution = await resolveOutboundTarget({ entityType: "campaign", entityId: "camp-prochem-stainpro", targetType: "website" });
    assert.equal(resolution, null);
  });

  it("click API не считает draft-кампанию даже при корректной сущности", async () => {
    const response = await clickPOST(new Request("http://localhost/api/analytics/click", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        entityType: "product",
        entityId: "prod-prochem-stainpro",
        eventType: "website",
        campaignId: "camp-prochem-stainpro",
        metadata: { placement: "solution.sponsored_product" },
      }),
    }));
    assert.equal(response.status, 400);
  });

  describe("active campaign", () => {
    let restore: () => void;
    before(() => {
      restore = activateDemoCampaigns();
    });
    after(() => restore());

    it("активная кампания атрибутируется её продукту и placement из серверных данных", async () => {
      const resolution = await resolveOutboundTarget({ entityType: "campaign", entityId: "camp-prochem-stainpro", targetType: "website" });
      assert.equal(resolution?.url, "https://www.prochem.co.uk/");
      assert.equal(resolution?.entityType, "product");
      assert.equal(resolution?.entityId, "prod-prochem-stainpro");
      assert.equal(resolution?.campaignId, "camp-prochem-stainpro");
      assert.equal(resolution?.metadata?.placement, "solution.sponsored_product");
    });

    it("click API принимает активную кампанию внутри срока", async () => {
      const response = await clickPOST(new Request("http://localhost/api/analytics/click", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          entityType: "product",
          entityId: "prod-prochem-stainpro",
          eventType: "website",
          campaignId: "camp-prochem-stainpro",
          metadata: { placement: "solution.sponsored_product" },
        }),
      }));
      assert.equal(response.status, 200);
    });
  });

  it("GET редиректит на цель каталога и запрещает кеширование", async () => {
    const href = buildOutboundHref({ entityType: "company", entityId: "spectrclean", targetType: "website", path: "/rating" });
    const response = await GET(new Request(`http://localhost${href}`, {
      headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36" },
    }));
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "https://spectrclean.by/");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  });

  it("GET не является open redirect: клиентский url-параметр игнорируется", async () => {
    const response = await GET(new Request("http://localhost/go?type=company&id=spectrclean&target=website&url=https%3A%2F%2Fevil.example", {
      headers: { "user-agent": "Mozilla/5.0" },
    }));
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "https://spectrclean.by/");
  });

  it("GET возвращает 404 для неизвестной сущности", async () => {
    const response = await GET(new Request("http://localhost/go?type=company&id=no-such-company&target=website"));
    assert.equal(response.status, 404);
  });
});
