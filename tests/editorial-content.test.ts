import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { editorialArticles, editorialPath } from "@/lib/editorial";
import { seedProducts, seedSolutions } from "@/db/seed-data";

describe("editorial product/SEO wave", () => {
  it("ships the planned first-wave inventory", () => {
    assert.equal(editorialArticles.length, 14);
    assert.equal(editorialArticles.filter((article) => article.kind === "ingredient").length, 6);
    assert.equal(editorialArticles.filter((article) => article.kind === "product").length, 5);
    assert.equal(editorialArticles.filter((article) => article.kind === "appliance").length, 3);
  });

  it("uses unique public paths and valid internal links", () => {
    const paths = editorialArticles.map(editorialPath);
    assert.equal(new Set(paths).size, paths.length);

    const solutionSlugs = new Set(seedSolutions.map((solution) => solution.slug));
    const articleSlugs = new Set(editorialArticles.map((article) => article.slug));
    for (const article of editorialArticles) {
      assert.ok(article.solutionSlugs.length > 0, `${article.slug} must link back to protocols`);
      for (const slug of article.solutionSlugs) {
        assert.ok(solutionSlugs.has(slug), `${article.slug} references missing solution ${slug}`);
      }
      for (const slug of article.relatedSlugs) {
        assert.ok(articleSlugs.has(slug), `${article.slug} references missing related article ${slug}`);
      }
    }
  });

  it("keeps product pages limited to verified products with URL sources", () => {
    const productsById = new Map(seedProducts.map((product) => [product.id, product]));
    const productArticles = editorialArticles.filter((article) => article.kind === "product");
    for (const article of productArticles) {
      assert.ok(article.productId, `${article.slug} must reference seed product`);
      const product = productsById.get(article.productId!);
      assert.ok(product, `${article.slug} product missing in seed`);
      assert.equal(product.compatibilityVerified, true, `${product.name} must be compatibilityVerified`);
      assert.match(product.compatibilitySource ?? "", /^https:\/\//, `${product.name} source must start with a verifiable URL`);
      assert.ok(article.sources.some((source) => source.url.startsWith("https://")), `${article.slug} must list public sources`);
    }
    assert.equal(seedProducts.filter((product) => product.compatibilityVerified).length, 5);
  });

  it("requires sources, safety boundaries and concise metadata on every page", () => {
    for (const article of editorialArticles) {
      assert.ok(article.directAnswer.length >= 80, `${article.slug} needs a real first-screen answer`);
      assert.ok(article.worksWhen.length >= 3, `${article.slug} needs positive applicability boundaries`);
      assert.ok(article.doesNotWorkWhen.length >= 3, `${article.slug} needs prohibitions`);
      assert.ok(article.mistakes.length >= 3, `${article.slug} needs stop-mistakes`);
      assert.ok(article.sources.length >= 2, `${article.slug} needs at least two sources`);
      assert.ok(article.metaDescription.length >= 90 && article.metaDescription.length <= 210, `${article.slug} meta description length`);
      for (const source of article.sources) {
        assert.match(source.url, /^https:\/\//, `${article.slug} source must be HTTPS`);
      }
    }
  });

  it("keeps production seed remediation non-destructive", () => {
    const sql = readFileSync("db/manual-seeds/seed-stage21.sql", "utf8");
    assert.ok(sql.includes("prod-kiehl-powerfix"));
    assert.ok(sql.includes("prod-kiehl-sanikal"));
    assert.ok(sql.includes("prod-kiehl-grassetplus"));
    assert.ok(!/DELETE\s+FROM/i.test(sql), "seed-stage21 must not delete rows");
    assert.ok(sql.includes("INSERT OR IGNORE INTO d1_migrations"), "seed-stage21 must document migration registration");
  });
});
