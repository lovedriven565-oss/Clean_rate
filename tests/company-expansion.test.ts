import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seedCompanies } from "../db/seed-data";
import { seedCategories } from "../lib/categories";

const expansionIds = [
  "antonia",
  "aklini",
  "klinika-chistoty",
  "expertcleaning",
  "cleans",
  "3enota",
  "vabra",
  "mosklining",
  "abbix",
  "bservice24",
  "novaclean",
  "cleanbros",
];

describe("company expansion audit wave", () => {
  it("adds exactly the audited first-wave companies without external ratings", () => {
    const wave = seedCompanies.filter((company) => expansionIds.includes(company.id));
    assert.equal(wave.length, expansionIds.length);
    assert.equal(seedCompanies.filter((company) => company.city === "Минск").length, 21);
    assert.equal(seedCompanies.filter((company) => company.city === "Москва").length, 16);
    for (const company of wave) {
      assert.equal(company.verified, false, `${company.id}: new company must stay unverified`);
      assert.equal(company.promoted, false, `${company.id}: new company must not be promoted`);
      assert.equal(company.ratingSource, "unverified", `${company.id}: no rating without external source`);
      assert.equal(company.rating, undefined, `${company.id}: rating object forbidden without source`);
    }
  });

  it("keeps every new profile specific, contactable and inside the taxonomy", () => {
    const categoryIds = new Set(seedCategories.map((category) => category.id));
    for (const id of expansionIds) {
      const company = seedCompanies.find((item) => item.id === id);
      assert.ok(company, `${id}: missing`);
      assert.match(company.websiteUrl ?? "", /^https:\/\//, `${id}: official HTTPS website required`);
      assert.ok(company.phone || company.email, `${id}: public contact required`);
      assert.ok(company.description.length >= 100, `${id}: description must carry audited specifics`);
      assert.ok(company.categories.length >= 3, `${id}: useful category coverage required`);
      assert.ok(company.categories.every((category) => categoryIds.has(category)), `${id}: unknown category`);
    }
  });

  it("keeps slugs and ids unique across the whole company seed", () => {
    assert.equal(new Set(seedCompanies.map((company) => company.id)).size, seedCompanies.length);
    assert.equal(new Set(seedCompanies.map((company) => company.slug)).size, seedCompanies.length);
  });
});
