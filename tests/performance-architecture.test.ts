import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("browser bundle architecture", () => {
  it("keeps static category taxonomy independent from the content seed", () => {
    const categories = readFileSync("lib/categories.ts", "utf8");
    assert.ok(!categories.includes("@/db/seed-data"), "client-safe categories must not pull the whole seed into browser chunks");

    const seed = readFileSync("db/seed-data.ts", "utf8");
    assert.ok(seed.includes('export { seedCategories }'), "seed-data must re-export the single taxonomy source for D1 seeding");
  });

  it("forbids direct content-seed imports in client components", () => {
    const offenders = walk("components")
      .filter((path) => path.endsWith(".tsx") || path.endsWith(".ts"))
      .filter((path) => readFileSync(path, "utf8").startsWith('"use client"'))
      .filter((path) => {
        const source = readFileSync(path, "utf8");
        return source.split("\n").some((line) =>
          line.includes("@/db/seed-data") && /^import\s+(?!type)/.test(line.trim())
        );
      });
    assert.deepEqual(offenders, []);
  });


  it("keeps the pH helper free of a runtime content-seed dependency", () => {
    const ph = readFileSync("lib/ph.ts", "utf8");
    assert.ok(ph.includes('import type { SeedProduct } from "@/db/seed-data"'));
    assert.ok(!ph.includes('import { seedProducts'));
    assert.ok(ph.includes("catalog: readonly SeedProduct[],"), "product lookup must receive an explicit server-provided catalog");
  });

  it("keeps conversion pages server-rendered and free of content-seed browser imports", () => {
    const page = readFileSync("app/for-partners/page.tsx", "utf8");
    const conversion = readFileSync("components/partners/PartnerConversionSection.tsx", "utf8");
    const assistantPage = readFileSync("app/assistant/page.tsx", "utf8");
    const assistantPanel = readFileSync("components/assistant/AssistantPanel.tsx", "utf8");
    const solutionPage = readFileSync("app/solutions/[slug]/page.tsx", "utf8");

    assert.ok(!page.startsWith('"use client"'), "for-partners static content must stay server-rendered");
    assert.ok(conversion.startsWith('"use client"'));
    assert.ok(!conversion.includes("@/db/seed-data"), "interactive partner section must not ship the content seed");
    assert.ok(!assistantPage.includes("getAllSolutions"), "assistant must not serialize every protocol before the first question");
    assert.ok(!assistantPanel.includes("solutions?:"), "assistant answers must reconstruct the selected protocol summary instead");
    assert.ok(assistantPanel.includes("setTiming(initial.timing);"), "a new assistant URL query must clear stale timing when timing is absent");
    assert.ok(assistantPanel.includes("setMaterial(initial.material);"), "a new assistant URL query must clear stale material when material is absent");
    assert.ok(assistantPanel.includes("setSelectedSlug(undefined);"), "a new assistant URL query must not inherit the previous protocol refinement");
    assert.ok(
      assistantPanel.indexOf("if (!initial.query)") < assistantPanel.indexOf("setTiming(initial.timing);"),
      "empty assistant navigation must preserve the open answer instead of erasing checklist progress",
    );
    assert.ok(solutionPage.includes("toCompanyTrustContact"), "solution islands must receive compact company cards");

    const solutionsPage = readFileSync("app/solutions/page.tsx", "utf8");
    const explorer = readFileSync("components/solution/SolutionsExplorer.tsx", "utf8");
    assert.ok(solutionsPage.includes("toFilterItem"), "solutions index must serialize only filter metadata");
    assert.ok(solutionsPage.includes("data-solution-item"), "solution cards must stay in server-rendered HTML");
    assert.ok(explorer.includes("searchText"), "client search must use the precomputed index rather than full instructions");
    assert.ok(!explorer.includes("SolutionCard"), "filtering must hide server cards instead of remounting them in React");
    assert.ok(!explorer.includes("useSearchParams"), "solutions explorer must not bail the whole catalog out of SSR");

    const navSearch = readFileSync("components/NavSearch.tsx", "utf8");
    const navbar = readFileSync("components/Navbar.tsx", "utf8");
    assert.ok(navSearch.includes('import("@/components/NavSearchPanel")'), "mobile nav search must load its heavy panel on demand");
    assert.ok(!navSearch.includes("useSmartSearch"), "closed nav search button must not evaluate the suggestion engine");
    assert.ok(navbar.includes('window.matchMedia("(min-width: 1024px)")'), "desktop header search must not hydrate inside the mobile bundle path");
    assert.ok(solutionsPage.includes("grid grid-cols-1"), "mobile solutions grid must explicitly collapse to one fractional column");
    assert.ok(solutionsPage.includes("[contain-intrinsic-height:auto_430px]"), "deferred solution cards may reserve height only, never intrinsic width");
    assert.ok(!solutionsPage.includes("[contain-intrinsic-size:auto_430px]"), "intrinsic width reservation causes mobile horizontal overflow");

    const solutionCard = readFileSync("components/solution/SolutionCard.tsx", "utf8");
    assert.ok(solutionCard.includes("order-4"), "mobile cards must put the decorative illustration after useful text");
    assert.ok(solutionCard.includes("sm:order-1"), "desktop cards may keep the illustration-led layout");
    assert.ok(!solutionCard.includes("priority="), "catalog illustrations must not preload as LCP candidates");
    assert.ok(!solutionsPage.includes("imagePriority"), "solutions catalog must not force-preload the first illustration");
    assert.ok(navSearch.includes("useViewportContainedPanel"), "compact search loading panel must be clamped inside the viewport");
    const navPanel = readFileSync("components/NavSearchPanel.tsx", "utf8");
    assert.ok(navPanel.includes("useViewportContainedPanel"), "compact search panel must be clamped inside the viewport");
    assert.ok(navbar.includes("glass relative z-30"), "first navbar row must create the top stacking context above the secondary nav row");
  });

  it("keeps deferred home sections visible while their async chunks load", () => {
    const deferred = readFileSync("components/home/DeferredHomeIslands.tsx", "utf8");
    const videoStart = deferred.indexOf("const LazyVideoLabSection");
    const videoEnd = deferred.indexOf(") as ComponentType<{ solutions: HomeSolutionCard[] }>", videoStart);
    const videoDynamic = deferred.slice(videoStart, videoEnd);
    assert.ok(videoDynamic.includes("loading:"), "video lab must render its measured fallback instead of collapsing to null");
    assert.ok(videoDynamic.includes("min-h-[58rem] lg:min-h-[46rem]"), "video lab loading fallback must keep the reserved height");
  });

  it("serializes only the minimal company contact DTO into contact islands", () => {
    const table = readFileSync("components/CompanyTable.tsx", "utf8");
    const profile = readFileSync("app/companies/[slug]/page.tsx", "utf8");
    const actions = readFileSync("components/CompanyContactActions.tsx", "utf8");

    assert.ok(table.includes("toCompanyContactInfo(company)"));
    assert.ok(profile.includes("toCompanyContactInfo(company)"));
    assert.ok(actions.includes("CompanyContactInfo"));
    assert.ok(!actions.includes('import type { Company } from "@/lib/types"'));
  });
});
