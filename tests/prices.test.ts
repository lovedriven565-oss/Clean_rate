import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { getFallbackPriceEstimates, getFallbackSolutions } from "../lib/db/fallback.js";
import { CLOTHING_STAINS_SOLUTION_SLUGS } from "../lib/solutions/clothing-stains.js";
import { editorialCollectionsForSolution } from "../lib/solutions/editorial-collections.js";
import { buildCategoryPriceRows, buildSolutionPriceRows, formatPriceRange, priceIndexStats } from "../lib/prices.js";

const pricesPage = readFileSync(new URL("../app/ceny/page.tsx", import.meta.url), "utf8");
const contactsPage = readFileSync(new URL("../app/contacts/page.tsx", import.meta.url), "utf8");
const footer = readFileSync(new URL("../components/Footer.tsx", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
const llms = readFileSync(new URL("../app/llms.txt/route.ts", import.meta.url), "utf8");
const organization = readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");

describe("price index data architecture", () => {
  it("builds six category rows only for open BY/RU markets", () => {
    const rows = buildCategoryPriceRows(getFallbackPriceEstimates());
    assert.equal(rows.length, 6);
    for (const row of rows) {
      assert.deepEqual(row.marketPrices.map((point) => point.countryCode).sort(), ["BY", "RU"]);
      assert.ok(row.marketPrices.every((point) => point.priceMin > 0 && point.priceMax >= point.priceMin));
      assert.ok(row.marketPrices.every((point) => point.cityName === "Минск" || point.cityName === "Москва"));
    }
  });

  it("covers every published solution without exposing disabled-market KZ prices", () => {
    const solutions = getFallbackSolutions();
    const rows = buildSolutionPriceRows(getFallbackPriceEstimates(), solutions);
    assert.equal(rows.length, solutions.length);
    assert.ok(rows.every((row) => row.marketPrices.length >= 2));
    assert.ok(rows.every((row) => row.marketPrices.every((point) => point.countryCode !== "KZ")));
    assert.ok(rows.every((row) => row.marketPrices.every((point) => point.priceMin > 0 && point.priceMax >= point.priceMin)));
  });

  it("keeps units explicit because mixed units are the main comparison trap", () => {
    const row = buildCategoryPriceRows(getFallbackPriceEstimates())[0];
    const formatted = formatPriceRange(row.marketPrices[0]);
    assert.ok(formatted.includes("/"), formatted);
    assert.ok(row.marketPrices[0].unit && formatted.includes(row.marketPrices[0].unit));
  });

  it("reports the real published dataset size used in page copy", () => {
    const estimates = getFallbackPriceEstimates();
    const categoryRows = buildCategoryPriceRows(estimates);
    const solutionRows = buildSolutionPriceRows(estimates, getFallbackSolutions());
    const stats = priceIndexStats(categoryRows, solutionRows);
    assert.equal(stats.categoryCount, 6);
    assert.equal(stats.solutionCount, 58);
    assert.equal(stats.marketCount, 2);
    assert.equal(stats.cityCount, 2);
  });
});

describe("price and contact editorial transparency", () => {
  it("does not present editorial ranges as an offer or final contractor price", () => {
    assert.ok(pricesPage.includes("не оферта"));
    assert.ok(pricesPage.includes("не обещание цены"));
    assert.ok(pricesPage.includes("не является стороной договора"));
    assert.ok(pricesPage.includes("Финальная смета зависит"));
    assert.ok(pricesPage.includes("measurementTechnique"));
  });

  it("keeps prices internally linked to indexable service and solution pages", () => {
    assert.ok(pricesPage.includes("categoryLandingHref"));
    assert.ok(pricesPage.includes('/solutions/${row.solution.slug}'));
    assert.ok(pricesPage.includes('href="/rating"'));
  });

  it("exposes one verified editorial email across UI, schema, sitemap and llms.txt", () => {
    assert.ok(organization.includes('SITE_CONTACT_EMAIL = "info@chistolab.pro"'));
    assert.ok(organization.includes("contactPoint"));
    assert.ok(contactsPage.includes("info@chistolab.pro") || contactsPage.includes("SITE_CONTACT_EMAIL"));
    assert.ok(footer.includes('href: "/contacts"'));
    assert.ok(footer.includes("SITE_CONTACT_EMAIL"));
    assert.ok(sitemap.includes('absoluteUrl("/contacts")'));
    assert.ok(sitemap.includes('absoluteUrl("/ceny")'));
    assert.ok(llms.includes('absoluteUrl("/contacts")'));
    assert.ok(llms.includes('absoluteUrl("/ceny")'));
  });
});

describe("clothing stains evergreen editorial hub", () => {
  const clothingPage = readFileSync(new URL("../app/pyatna-na-odezhde/page.tsx", import.meta.url), "utf8");

  it("states the care-label-first safety logic instead of miracle-product advice", () => {
    assert.ok(clothingPage.includes("Прямой ответ"));
    assert.ok(clothingPage.toLowerCase().includes("не сушите теплом"));
    assert.ok(clothingPage.includes("максимально допустимую обработку"));
    assert.ok(clothingPage.includes("не гарантия удаления пятна"));
    assert.ok(clothingPage.includes("химчистка"));
  });

  it("cites verifiable independent textile-care sources", () => {
    assert.ok(clothingPage.includes("cleaninginstitute.org/cleaning-tips/clothes/stain-removal-guide"));
    assert.ok(clothingPage.includes("cleaninginstitute.org/cleaning-tips/clothes/laundry-basics"));
    assert.ok(clothingPage.includes("ginetex.net/userfiles/files/Textile_care_symbols_en.pdf"));
    assert.ok(clothingPage.includes('"@type": "Article"'));
  });

  it("links only to existing published related protocols", () => {
    const published = new Set(getFallbackSolutions().map((solution) => solution.slug));
    for (const slug of CLOTHING_STAINS_SOLUTION_SLUGS) {
      assert.ok(published.has(slug), `${slug} must be published`);
      assert.ok(
        editorialCollectionsForSolution(slug).some((collection) => collection.href === "/pyatna-na-odezhde"),
        `${slug} must link back to the clothing hub`
      );
    }
  });
});
