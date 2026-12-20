import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFallbackSolutions } from "../lib/db/fallback.js";
import {
  CDC_BLEACH_URL,
  EPA_MOLD_URL,
  getSolutionDefaultSources,
  VANTAGE_MATTE_CARE_URL,
  NIKE_SHOE_CARE_URL,
  SOLUTION_METHODOLOGY_URL,
  SOLUTION_SOURCE_LABELS,
  CROWN_NORTHAMPTON_SALT_SHOES_URL,
  CANADA_GOOSE_CARE_URL,
  SOLUTION_PUBLISHED_DATES,
  SOLUTION_STAGE17_REVIEW_DATE,
  solutionSeedDateModified,
} from "../lib/solutions/editorial.js";

describe("solution editorial sources", () => {
  it("uses surface-aware external references instead of generic text-only attribution", () => {
    const mold = getSolutionDefaultSources({ slug: "chernaya-plesen-shvy-vannaya", surface: "bathroom" });
    assert.ok(mold.includes(EPA_MOLD_URL));
    assert.ok(mold.includes(CDC_BLEACH_URL));
    assert.ok(mold.includes(SOLUTION_METHODOLOGY_URL));

    const faucet = getSolutionDefaultSources({ slug: "nalet-chernaya-santehnika", surface: "bathroom" });
    assert.ok(faucet.includes(VANTAGE_MATTE_CARE_URL));

    const sneakers = getSolutionDefaultSources({ slug: "gryaz-na-belyh-krossovkah", surface: "shoes" });
    assert.ok(sneakers.includes(NIKE_SHOE_CARE_URL));
  });

  it("has a human-readable evidence label for every external protocol source", () => {
    for (const solution of getFallbackSolutions()) {
      for (const source of solution.sources ?? []) {
        if (!/^https?:\/\//.test(source) || source === SOLUTION_METHODOLOGY_URL) continue;
        assert.ok(SOLUTION_SOURCE_LABELS[source], `${solution.slug}: unlabeled source ${source}`);
      }
    }
  });


  it("has a documented publication date for every published fallback solution", () => {
    const solutions = getFallbackSolutions();
    assert.equal(SOLUTION_PUBLISHED_DATES.size, solutions.length);
    for (const solution of solutions) {
      assert.ok(SOLUTION_PUBLISHED_DATES.has(solution.slug), `${solution.slug}: publication batch missing`);
    }
  });

  it("uses shoe-specific salt care references instead of outerwear care for winter footwear", () => {
    for (const slug of ["sol-na-kozhanoy-obuvi", "sol-na-zamshevoy-obuvi"]) {
      const sources = getSolutionDefaultSources({ slug });
      assert.ok(sources.includes(CROWN_NORTHAMPTON_SALT_SHOES_URL), `${slug}: shoe salt source missing`);
      assert.ok(!sources.includes(CANADA_GOOSE_CARE_URL), `${slug}: outerwear source is irrelevant`);
    }
  });

  it("does not cite plant-care material as evidence for carpet de-icer removal", () => {
    const sources = getSolutionDefaultSources({ slug: "reagenty-na-kovre-v-prihozhey" });
    assert.ok(sources.some((source) => source.includes("carpet-rug.org/spot-solver/calcium-chloride-de-icer")));
    assert.ok(!sources.some((source) => source.includes("hort.extension.wisc.edu")));
  });

  it("marks flomaster upholstery corrections with the real stage17 review date", () => {
    assert.equal(solutionSeedDateModified("flomaster-ruchka-na-divane"), SOLUTION_STAGE17_REVIEW_DATE);
  });

  it("gives every published fallback solution at least one external URL plus methodology", () => {
    for (const solution of getFallbackSolutions()) {
      assert.ok(solution.sources?.includes(SOLUTION_METHODOLOGY_URL), `${solution.slug}: methodology missing`);
      assert.ok(
        solution.sources?.some((source) => /^https?:\/\//.test(source) && source !== SOLUTION_METHODOLOGY_URL),
        `${solution.slug}: external source missing`
      );
    }
  });
});
