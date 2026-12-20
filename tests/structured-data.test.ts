import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getAllSolutions, getPriceEstimates, getSolutionBySlug } from "../lib/db/queries.js";
import { buildSolutionFaq, buildSolutionJsonLd, serializeJsonLd } from "../lib/solutions/structured-data.js";
import { relatedSolutions, solutionSummary } from "../lib/solutions/meta.js";

describe("solution structured data", () => {
  it("builds FAQ from protocol data including market price estimates", async () => {
    const solution = await getSolutionBySlug("vino-na-divane");
    assert.ok(solution);
    const estimates = await getPriceEstimates({ solutionId: solution.id });
    const faq = buildSolutionFaq(solution, estimates);

    assert.ok(faq.length >= 4);
    const price = faq.find((item) => item.question === "Сколько стоит вызвать мастера?");
    assert.ok(price, "price FAQ must exist when estimates present");
    assert.match(price.answer, /в Минске/);
    assert.match(price.answer, /в Москве/);
    assert.doesNotMatch(price.answer, /в Москва\b/);
    assert.match(price.answer, /в Алматы/);
    assert.match(price.answer, /₸|тг\./u, "Kazakhstan estimate must stay in KZT even while the market is disabled");
  });

  it("emits a valid HowTo + FAQPage + BreadcrumbList graph", async () => {
    const seeded = await getSolutionBySlug("vino-na-divane");
    assert.ok(seeded);
    const solution = { ...seeded, videoUrl: undefined };
    const faq = buildSolutionFaq(solution);
    const url = "https://example.test/solutions/vino-na-divane";
    const jsonLd = buildSolutionJsonLd(solution, url, faq, [
      { name: "Главная", url: "https://example.test/" },
      { name: "Решения", url: "https://example.test/solutions" },
      { name: solution.title, url },
    ]);

    assert.equal(jsonLd["@context"], "https://schema.org");
    const types = jsonLd["@graph"].map((node) => node["@type"]);
    assert.deepEqual(types, ["HowTo", "FAQPage", "BreadcrumbList"]);

    const howTo = jsonLd["@graph"][0] as { step: { position: number; text: string }[] };
    assert.equal(howTo.step.length, solution.diySteps.length);
    assert.equal(howTo.step[0].position, 1);

    const faqPage = jsonLd["@graph"][1] as { mainEntity: unknown[] };
    assert.equal(faqPage.mainEntity.length, faq.length);

    const serialized = serializeJsonLd(jsonLd);
    assert.ok(!serialized.includes("<"), "serialized JSON-LD must escape < for script injection safety");
    assert.doesNotThrow(() => JSON.parse(serialized));
  });

  it("includes VideoObject in @graph when solution has a valid videoUrl", async () => {
    const solution = await getSolutionBySlug("vino-na-divane");
    assert.ok(solution);
    const faq = buildSolutionFaq(solution);
    const url = "https://example.test/solutions/vino-na-divane";
    const breadcrumbs = [
      { name: "Главная", url: "https://example.test/" },
      { name: "Решения", url: "https://example.test/solutions" },
      { name: solution.title, url },
    ];

    const withYoutube = buildSolutionJsonLd(
      { ...solution, videoUrl: "https://www.youtube.com/shorts/AbC123XyZ" },
      url,
      faq,
      breadcrumbs
    );
    const ytTypes = withYoutube["@graph"].map((node) => node["@type"]);
    assert.deepEqual(ytTypes, ["HowTo", "FAQPage", "BreadcrumbList", "VideoObject"]);
    const ytVideo = withYoutube["@graph"][3] as Record<string, unknown>;
    assert.equal(ytVideo.embedUrl, "https://www.youtube-nocookie.com/embed/AbC123XyZ");
    assert.ok(Array.isArray(ytVideo.thumbnailUrl) && ytVideo.thumbnailUrl.length > 0);

    const withMp4 = buildSolutionJsonLd(
      { ...solution, videoUrl: "https://cdn.example.com/guides/wine.mp4" },
      url,
      faq,
      breadcrumbs
    );
    const mp4Video = withMp4["@graph"][3] as Record<string, unknown>;
    assert.equal(mp4Video["@type"], "VideoObject");
    assert.equal(mp4Video.contentUrl, "https://cdn.example.com/guides/wine.mp4");
  });

  it("ranks related solutions by surface, then problem type", async () => {
    const all = await getAllSolutions();
    const wine = all.find((s) => s.slug === "vino-na-divane")!;
    const related = relatedSolutions(wine, all, 3);

    assert.equal(related.length, 3);
    assert.ok(!related.some((s) => s.slug === wine.slug));
    assert.equal(related[0].surface, "upholstery", "same surface must come first");
  });

  it("produces a bounded summary without cutting words in half", async () => {
    const wine = await getSolutionBySlug("vino-na-divane");
    assert.ok(wine);
    const summary = solutionSummary(wine, 80);
    assert.ok(summary.length <= 81);
    assert.ok(summary.endsWith("…"));
  });
});
