import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  getAllSolutions,
  getIntentKeywords,
  getPriceEstimates,
  getSolutionBySlug,
  getSolutionSlugs,
} from "../lib/db/queries.js";
import { classifyIntent } from "../lib/search/intent-router.js";
import { buildSolutionFaq, buildSolutionJsonLd } from "../lib/solutions/structured-data.js";
import { howToTitle, solutionMetaTitle } from "../lib/solutions/meta.js";
import { NEW_YEAR_SOLUTION_SLUGS } from "../lib/solutions/new-year.js";
import { PRE_NEW_YEAR_SOLUTION_SLUGS } from "../lib/solutions/pre-new-year.js";
import { WINTER_SOLUTION_SLUGS } from "../lib/solutions/winter.js";
import type { SolutionProblemType, SolutionSurface } from "../lib/types.js";

const STAGE4_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "flomaster-ruchka-na-divane", surface: "upholstery", problemType: "stain", sampleKeyword: "фломастер на диване" },
  { slug: "vosk-zhvachka-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "жвачка на ковре" },
  { slug: "zapah-zhivotnyh-kover", surface: "carpet", problemType: "odor", sampleKeyword: "моча на ковре" },
  { slug: "chernaya-plesen-shvy-vannaya", surface: "bathroom", problemType: "scale", sampleKeyword: "плесень в ванной" },
  { slug: "nalet-chernaya-santehnika", surface: "bathroom", problemType: "scale", sampleKeyword: "черный смеситель" },
  { slug: "sledy-reziny-kleya-laminat", surface: "floor", problemType: "postrenovation", sampleKeyword: "клей на ламинате" },
];

const STAGE5_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "zheltyy-nalet-unitaz", surface: "bathroom", problemType: "scale", sampleKeyword: "желтый налет в унитазе" },
  { slug: "chay-na-obivke", surface: "upholstery", problemType: "stain", sampleKeyword: "чай на диване" },
  { slug: "sok-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "сок на ковре" },
  { slug: "shokolad-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "шоколад на ковре" },
  { slug: "krov-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "кровь на ковре" },
  { slug: "plesen-na-stenah", surface: "bathroom", problemType: "scale", sampleKeyword: "плесень на стене" },
  { slug: "zhir-na-kuhonnyh-fasadah", surface: "kitchen", problemType: "stain", sampleKeyword: "жир на кухонных фасадах" },
  { slug: "pota-na-obivke", surface: "upholstery", problemType: "odor", sampleKeyword: "пот на диване" },
];

const STAGE6_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "mel-flomaster-na-oboyah", surface: "wall", problemType: "stain", sampleKeyword: "мел на обоях" },
];

const STAGE7_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "zapah-v-stiralnoy-mashine", surface: "other", problemType: "odor", sampleKeyword: "запах в стиральной машине" },
  { slug: "zapah-v-holodilnike", surface: "kitchen", problemType: "odor", sampleKeyword: "запах в холодильнике" },
  { slug: "zhir-v-duhovom-shkafu", surface: "kitchen", problemType: "stain", sampleKeyword: "как отмыть духовку от жира" },
  { slug: "zhir-i-zapah-v-mikrovolnovke", surface: "kitchen", problemType: "stain", sampleKeyword: "как отмыть микроволновку" },
  { slug: "nakip-v-chaynike", surface: "kitchen", problemType: "scale", sampleKeyword: "как убрать накипь в чайнике" },
];

const STAGE8_WINTER_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "sol-na-kozhanoy-obuvi", surface: "other", problemType: "stain", sampleKeyword: "реагенты на обуви" },
  { slug: "sol-na-zamshevoy-obuvi", surface: "other", problemType: "stain", sampleKeyword: "соль на замше" },
  { slug: "razvody-na-puhovike-posle-stirki", surface: "other", problemType: "stain", sampleKeyword: "разводы на пуховике после стирки" },
  { slug: "nakip-v-uvlazhnitele-vozduha", surface: "other", problemType: "scale", sampleKeyword: "накипь в увлажнителе воздуха" },
  { slug: "bely-nalet-ot-uvlazhnitelya-na-mebeli", surface: "other", problemType: "scale", sampleKeyword: "белый налет от увлажнителя на мебели" },
  { slug: "kondensat-plesen-na-otkosah-okna", surface: "window", problemType: "general", sampleKeyword: "плесень на откосах окна" },
  { slug: "zapah-tabaka-v-kvartire", surface: "other", problemType: "odor", sampleKeyword: "запах табака в квартире" },
  { slug: "vosk-ot-svechi-na-skateri", surface: "other", problemType: "stain", sampleKeyword: "воск от свечи на скатерти" },
  { slug: "glintveyn-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "глинтвейн на ковре" },
];


const STAGE9_NEW_YEAR_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "mandarin-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "пятно от мандарина" },
  { slug: "krasnaya-ikra-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "красная икра на ковре" },
  { slug: "blestki-na-kovre", surface: "carpet", problemType: "general", sampleKeyword: "блестки на ковре" },
  { slug: "smola-ot-elki-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "смола от елки на ковре" },
  { slug: "kopot-ot-svechi-na-potolke", surface: "wall", problemType: "stain", sampleKeyword: "копоть от свечей на потолке" },
  { slug: "sazha-na-stekle-kamina", surface: "other", problemType: "stain", sampleKeyword: "сажа на стекле камина" },
  { slug: "reagenty-na-kovre-v-prihozhey", surface: "carpet", problemType: "stain", sampleKeyword: "реагенты на ковре в прихожей" },
  { slug: "zapah-syrosti-v-shkafu", surface: "other", problemType: "odor", sampleKeyword: "запах сырости в шкафу" },
  { slug: "mol-v-shkafu", surface: "other", problemType: "general", sampleKeyword: "моль в шкафу" },
];

const STAGE10_HOLIDAY_DEMAND_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "shampanskoe-na-kovre", surface: "carpet", problemType: "stain", sampleKeyword: "шампанское на ковре" },
  { slug: "mandarin-na-odezhde", surface: "other", problemType: "stain", sampleKeyword: "пятна от мандаринов на одежде" },
  { slug: "zhir-na-skateri", surface: "other", problemType: "stain", sampleKeyword: "жир на скатерти после праздника" },
  { slug: "igolki-elki-v-kovre", surface: "carpet", problemType: "general", sampleKeyword: "иголки елки в ковре" },
  { slug: "hrustalnaya-lyustra", surface: "other", problemType: "general", sampleKeyword: "как почистить хрустальную люстру" },
  { slug: "plesen-na-balkone-zimoy", surface: "wall", problemType: "general", sampleKeyword: "плесень на балконе зимой" },
];


const STAGE11_FACILITY_PROTOCOLS: {
  slug: string;
  surface: SolutionSurface;
  problemType: SolutionProblemType;
  sampleKeyword: string;
}[] = [
  { slug: "reagenty-na-granitnyh-stupenyah", surface: "floor", problemType: "stain", sampleKeyword: "удаление реагентов с гранитных ступеней" },
  { slug: "uborka-gryazezashitnyh-kovrov", surface: "carpet", problemType: "general", sampleKeyword: "очистка грязезащитных ковров в бизнес центре" },
  { slug: "razvody-na-nerzhaveyke-lifta", surface: "other", problemType: "stain", sampleKeyword: "отмыть лифт из нержавейки от разводов" },
];

// Для этих протоколов универсальный «основной» продукт был бы небезопасен:
// материал/покрытие определяет допустимую химию, поэтому отсутствие рекомендации честнее.
const NO_SAFE_PRIMARY_PRODUCT_SLUGS = new Set([
  "sledy-reziny-kleya-laminat",
  "plesen-na-stenah",
  "zhir-na-kuhonnyh-fasadah",
]);

describe("howToTitle", () => {
  it("turns a noun phrase into a search-style «Как убрать …» question", () => {
    assert.equal(
      howToTitle({ title: "Пятно красного вина на диване", problemType: "stain" }),
      "Как убрать пятно красного вина на диване",
    );
  });

  it("uses accusative case for feminine stain objects without touching genitive complements", () => {
    assert.equal(
      howToTitle({ title: "Чёрная плесень на стенах", problemType: "scale" }),
      "Как убрать чёрную плесень на стенах",
    );
    assert.equal(
      howToTitle({ title: "Пятно чая или кофе на диване", problemType: "stain" }),
      "Как убрать пятно чая или кофе на диване",
    );
    assert.equal(
      howToTitle({ title: "Фломастер, маркер или шариковая ручка на диване", problemType: "stain" }),
      "Как убрать фломастер, маркер или шариковую ручку на диване",
    );
  });

  it("keeps cleaning-service titles unchanged", () => {
    const title = "Срочная уборка офиса после корпоративного мероприятия";
    assert.equal(howToTitle({ title, problemType: "general" }), title);
  });
});

describe("solutionMetaTitle", () => {
  it("builds a concise high-intent title from the user's search phrasing", () => {
    assert.equal(
      solutionMetaTitle({ searchKeywords: ["вино на диване"], title: "Пятно красного вина на диване" } as never),
      "Вино на диване: убрать самому или с мастером",
    );
    assert.equal(
      solutionMetaTitle({ searchKeywords: ["как отмыть духовку от жира"], title: "Застарелый жир" } as never),
      "Как отмыть духовку от жира: дома или мастер",
    );
    assert.equal(
      solutionMetaTitle({ searchKeywords: ["белые разводы от соли на замшевых сапогах"], title: "Соль на замше" } as never),
      "Белые разводы от соли на замшевых сапогах",
    );
  });
});

describe("solutions graph and data layer", () => {
  it("loads 58 published solutions with complete protocol data", async () => {
    const solutions = await getAllSolutions();
    assert.equal(solutions.length, 58);

    for (const sol of solutions) {
      assert.ok(sol.id, "solution must have an id");
      assert.ok(sol.slug, "solution must have a slug");
      assert.ok(sol.title, "solution must have a title");
      assert.ok(sol.diySteps.length >= 3, `solution ${sol.slug} must have >= 3 diySteps`);
      assert.ok(sol.warnings.length >= 1, `solution ${sol.slug} must have warnings`);
      assert.ok(sol.whenToCallPro.length > 20, `solution ${sol.slug} must have whenToCallPro description`);
      assert.ok(sol.searchKeywords.length >= 3, `solution ${sol.slug} must have searchKeywords`);
      assert.ok(
        (sol.recommendedProducts && sol.recommendedProducts.length > 0) || sol.diyCostNote,
        `solution ${sol.slug} must have recommended products or an explicit household-cost fallback`,
      );
    }
  });

  it("includes all 6 new high-frequency SEO protocols with surfaces, products and BY/RU/KZ estimates", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of STAGE4_PROTOCOLS) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      if (NO_SAFE_PRIMARY_PRODUCT_SLUGS.has(expected.slug)) {
        assert.ok(
          !solution.recommendedProducts?.some((p) => p.role === "recommended"),
          `${expected.slug} must not present a universal primary chemical as safe`
        );
      } else {
        assert.ok(
          solution.recommendedProducts?.some((p) => p.role === "recommended"),
          `${expected.slug} must have a primary recommended product`
        );
        assert.ok(
          solution.recommendedProducts?.some((p) => p.role === "alternative"),
          `${expected.slug} must have an alternative product`
        );
      }

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);
    }
  });

  it("includes all 8 stage-5 protocols with surfaces, products and BY/RU/KZ estimates", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of STAGE5_PROTOCOLS) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      if (NO_SAFE_PRIMARY_PRODUCT_SLUGS.has(expected.slug)) {
        assert.ok(
          !solution.recommendedProducts?.some((p) => p.role === "recommended"),
          `${expected.slug} must not present a universal primary chemical as safe`
        );
      } else {
        assert.ok(
          solution.recommendedProducts?.some((p) => p.role === "recommended"),
          `${expected.slug} must have a primary recommended product`
        );
        assert.ok(
          solution.recommendedProducts?.some((p) => p.role === "alternative"),
          `${expected.slug} must have an alternative product`
        );
      }

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);
    }
  });

  it("includes the stage-6 wall protocol with products, BY/RU/KZ estimates and intent routing", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of STAGE6_PROTOCOLS) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      if (NO_SAFE_PRIMARY_PRODUCT_SLUGS.has(expected.slug)) {
        assert.ok(
          !solution.recommendedProducts?.some((p) => p.role === "recommended"),
          `${expected.slug} must not present a universal primary chemical as safe`
        );
      } else {
        assert.ok(
          solution.recommendedProducts?.some((p) => p.role === "recommended"),
          `${expected.slug} must have a primary recommended product`
        );
        assert.ok(
          solution.recommendedProducts?.some((p) => p.role === "alternative"),
          `${expected.slug} must have an alternative product`
        );
      }

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);

      // Варианты запроса тоже должны попадать в этот протокол
      for (const variant of ["фломастер на стене", "как отмыть мел"]) {
        const result = classifyIntent(variant, keywords);
        assert.equal(result.target?.kind, "solution", `variant "${variant}" must route to a solution`);
        assert.equal(result.target?.slug, expected.slug, `variant "${variant}" must route to ${expected.slug}`);
      }
    }
  });

  it("includes stage-7 appliance protocols with practical household steps, BY/RU/KZ estimates and intent routing", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of STAGE7_PROTOCOLS) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      assert.ok(solution.diySteps.length >= 4, `${expected.slug} must have detailed household steps`);
      assert.ok(solution.warnings.length >= 3, `${expected.slug} must warn about unsafe cleaning`);
      assert.ok(solution.diyCostNote, `${expected.slug} must have household cost fallback`);

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);
    }
  });

  it("includes the sneaker protocol with video, household fallback and BY/RU/KZ estimates", async () => {
    const solution = await getSolutionBySlug("gryaz-na-belyh-krossovkah");
    assert.ok(solution);
    assert.equal(solution.problemType, "stain");
    assert.equal(solution.videoUrl, "https://chistolab.pro/media/gryaz-na-belyh-krossovkah-9x16.mp4");
    assert.ok(solution.diyCostNote?.includes("мыльная пена"));
    for (const countryCode of ["BY", "RU", "KZ"] as const) {
      const estimates = await getPriceEstimates({ solutionId: solution.id, countryCode });
      assert.equal(estimates.length, 1, `${countryCode} must have one sneaker-cleaning estimate`);
    }
  });

  it("includes winter demand protocols with intent routing and BY/RU/KZ estimates", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of STAGE8_WINTER_PROTOCOLS) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing winter protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      assert.ok(solution.diySteps.length >= 3, `${expected.slug} must have practical household steps`);
      assert.ok(solution.warnings.length >= 3, `${expected.slug} must warn about unsafe cleaning`);
      assert.ok(solution.diyCostNote, `${expected.slug} must have household cost fallback`);

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);
    }
  });


  it("includes new-year demand protocols with safe steps, intent routing and BY/RU/KZ estimates", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of [...STAGE9_NEW_YEAR_PROTOCOLS, ...STAGE10_HOLIDAY_DEMAND_PROTOCOLS, ...STAGE11_FACILITY_PROTOCOLS]) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing new-year protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      assert.ok(solution.diySteps.length >= 3, `${expected.slug} must have practical household steps`);
      assert.ok(solution.warnings.length >= 3, `${expected.slug} must warn about unsafe cleaning`);
      assert.ok(solution.diyCostNote, `${expected.slug} must have household cost fallback`);
      assert.ok(solution.sources?.some((source) => source.includes("methodology")), `${expected.slug} must cite the editorial methodology`);

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);
    }
  });

  it("includes stage-11 facility protocols with safe B2B guidance, sources, estimates and intent routing", async () => {
    const keywords = await getIntentKeywords();

    for (const expected of STAGE11_FACILITY_PROTOCOLS) {
      const solution = await getSolutionBySlug(expected.slug);
      assert.ok(solution, `missing facility protocol ${expected.slug}`);
      assert.equal(solution.surface, expected.surface);
      assert.equal(solution.problemType, expected.problemType);
      assert.equal(solution.audience, "b2b");
      assert.ok(solution.diySteps.length >= 4, `${expected.slug} must have detailed facility steps`);
      assert.ok(solution.warnings.length >= 3, `${expected.slug} must warn about material, slip and equipment risks`);
      assert.ok(solution.diyCostNote, `${expected.slug} must have in-house cost fallback`);
      assert.ok(solution.sources?.some((source) => source !== "https://chistolab.pro/solutions/methodology"), `${expected.slug} must cite an external reference`);

      const estimates = await getPriceEstimates({ solutionId: expected.slug });
      const countries = estimates.map((e) => e.countryCode).sort();
      assert.deepEqual(countries, ["BY", "KZ", "RU"], `${expected.slug} must have BY, RU, KZ estimates`);

      const classified = classifyIntent(expected.sampleKeyword, keywords);
      assert.equal(classified.target?.kind, "solution");
      assert.equal(classified.target?.slug, expected.slug);
    }

    const granite = await getSolutionBySlug("reagenty-na-granitnyh-stupenyah");
    assert.ok(granite);
    assert.ok(!granite.recommendedProducts?.length, "granite must not invent a universal safe chemical or machine recommendation");

    const mats = await getSolutionBySlug("uborka-gryazezashitnyh-kovrov");
    assert.ok(mats);
    assert.ok(!mats.recommendedProducts?.some((p) => p.role === "recommended"), "mat extraction equipment is conditional, not a universal primary recommendation");

    const lift = await getSolutionBySlug("razvody-na-nerzhaveyke-lifta");
    assert.ok(lift);
    assert.ok(lift.recommendedProducts?.some((p) => p.role === "recommended" && p.brandId === "vileda-pro"));
  });

  it("finds a specific solution by slug with resolved brand recommendations", async () => {
    const solution = await getSolutionBySlug("vino-na-divane");
    assert.ok(solution);
    assert.equal(solution.problemType, "stain");
    assert.equal(solution.surface, "upholstery");
    assert.equal(solution.relatedCategory, "upholstery");
    assert.ok(solution.recommendedProducts?.some((p) => p.brandId === "prochem"));
  });

  it("returns unique solution slugs for SSG generateStaticParams", async () => {
    const slugs = await getSolutionSlugs();
    assert.equal(slugs.length, 58);
    assert.ok(slugs.includes("vino-na-divane"));
    assert.ok(slugs.includes("poslestroy-zatirka-plitka"));
    assert.ok(slugs.includes("gryaz-na-belyh-krossovkah"));
    for (const { slug } of [...STAGE4_PROTOCOLS, ...STAGE5_PROTOCOLS, ...STAGE6_PROTOCOLS, ...STAGE7_PROTOCOLS, ...STAGE8_WINTER_PROTOCOLS, ...STAGE9_NEW_YEAR_PROTOCOLS, ...STAGE10_HOLIDAY_DEMAND_PROTOCOLS, ...STAGE11_FACILITY_PROTOCOLS]) {
      assert.ok(slugs.includes(slug), `slugs must include ${slug}`);
    }
  });

  it("keeps seasonal editorial collections free of missing or unpublished slugs", async () => {
    const solutions = await getAllSolutions();
    const published = new Set(solutions.map((solution) => solution.slug));

    assert.equal(NEW_YEAR_SOLUTION_SLUGS.length, 13);
    assert.equal(PRE_NEW_YEAR_SOLUTION_SLUGS.length, 8);
    assert.equal(WINTER_SOLUTION_SLUGS.length, 14);
    for (const slug of [...NEW_YEAR_SOLUTION_SLUGS, ...PRE_NEW_YEAR_SOLUTION_SLUGS, ...WINTER_SOLUTION_SLUGS]) {
      assert.ok(published.has(slug), `seasonal collection references missing/unpublished ${slug}`);
    }
  });

  it("returns regional price estimates for BY, RU and KZ", async () => {
    const byEstimates = await getPriceEstimates({ solutionId: "vino-na-divane", countryCode: "BY" });
    const ruEstimates = await getPriceEstimates({ solutionId: "vino-na-divane", countryCode: "RU" });
    const kzEstimates = await getPriceEstimates({ solutionId: "vino-na-divane", countryCode: "KZ" });

    assert.equal(byEstimates.length, 1);
    assert.equal(byEstimates[0].currency, "BYN");
    assert.equal(ruEstimates.length, 1);
    assert.equal(ruEstimates[0].currency, "RUB");
    assert.equal(kzEstimates.length, 1);
    assert.equal(kzEstimates[0].currency, "KZT");
  });

  it("returns classified intent keywords covering b2c, b2b and pro", async () => {
    const keywords = await getIntentKeywords();
    assert.ok(keywords.length >= 80, `expected >= 80 keywords, got ${keywords.length}`);

    const b2c = keywords.filter((k) => k.intent === "b2c");
    const b2b = keywords.filter((k) => k.intent === "b2b");
    const pro = keywords.filter((k) => k.intent === "pro");

    assert.ok(b2c.length >= 30, "expected >= 30 b2c keywords");
    assert.ok(b2b.length >= 15, "expected >= 15 b2b keywords");
    assert.ok(pro.length >= 15, "expected >= 15 pro keywords");
  });

  it("emits VideoObject in solution JSON-LD only when videoUrl is provided", async () => {
    const solution = await getSolutionBySlug("flomaster-ruchka-na-divane");
    assert.ok(solution);
    const faq = buildSolutionFaq(solution);
    const url = "https://example.test/solutions/flomaster-ruchka-na-divane";
    const breadcrumbs = [
      { name: "Главная", url: "https://example.test/" },
      { name: "Решения", url: "https://example.test/solutions" },
      { name: solution.title, url },
    ];

    const withoutVideo = buildSolutionJsonLd(solution, url, faq, breadcrumbs);
    assert.ok(!withoutVideo["@graph"].some((n) => n["@type"] === "VideoObject"));

    const withVideo = buildSolutionJsonLd(
      { ...solution, videoUrl: "https://www.youtube.com/shorts/dQw4w9WgXcQ" },
      url,
      faq,
      breadcrumbs
    );
    const videoNode = withVideo["@graph"].find((n) => n["@type"] === "VideoObject") as Record<string, unknown> | undefined;
    assert.ok(videoNode, "VideoObject node must be present when videoUrl is set");
    assert.equal(videoNode.embedUrl, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    assert.ok(!("uploadDate" in videoNode), "unknown video publication date must not be fabricated");
  });

  it("uses date-only publication dates for known videos instead of invented exact times", async () => {
    const solution = await getSolutionBySlug("vino-na-divane");
    assert.ok(solution);
    const jsonLd = buildSolutionJsonLd(solution, "https://example.test/solutions/vino-na-divane", buildSolutionFaq(solution), []);
    const videoNode = jsonLd["@graph"].find((node) => node["@type"] === "VideoObject") as { uploadDate?: string } | undefined;
    assert.equal(videoNode?.uploadDate, "2026-11-27");
  });

  it("keeps the stage17 production seed honest about editorial attribution", () => {
    const sql = readFileSync(new URL("../db/manual-seeds/seed-stage17.sql", import.meta.url), "utf8");
    assert.match(sql, /UPDATE `solutions` SET `reviewed_by` = 'Редакция ChistoLab'/);
    assert.doesNotMatch(sql, /SET `reviewed_by` = 'Редакция технологов ChistoLab'/);
  });

  it("marks cleaning equipment as HowToTool rather than a consumable HowToSupply", async () => {
    const solution = await getSolutionBySlug("krov-na-matrase");
    assert.ok(solution);
    const jsonLd = buildSolutionJsonLd(solution, "https://example.test/solutions/krov-na-matrase", buildSolutionFaq(solution), []);
    const howTo = jsonLd["@graph"].find((node) => node["@type"] === "HowTo") as {
      supply?: Array<{ name?: string }>;
      tool?: Array<{ name?: string }>;
    };
    assert.ok(howTo.tool?.some((item) => item.name?.includes("Kärcher Puzzi")));
    assert.ok(!howTo.supply?.some((item) => item.name?.includes("Kärcher Puzzi")));
  });
});
