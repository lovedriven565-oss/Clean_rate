import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFallbackSolutions } from "../lib/db/fallback.js";
import {
  CDC_BLEACH_URL,
  EPA_MOLD_URL,
  getSolutionDefaultSources,
  HANSGROHE_CARE_URL,
  NIKE_SHOE_CARE_URL,
  SOLUTION_METHODOLOGY_URL,
} from "../lib/solutions/editorial.js";

describe("solution editorial sources", () => {
  it("uses surface-aware external references instead of generic text-only attribution", () => {
    const mold = getSolutionDefaultSources({ slug: "chernaya-plesen-shvy-vannaya", surface: "bathroom" });
    assert.ok(mold.includes(EPA_MOLD_URL));
    assert.ok(mold.includes(CDC_BLEACH_URL));
    assert.ok(mold.includes(SOLUTION_METHODOLOGY_URL));

    const faucet = getSolutionDefaultSources({ slug: "nalet-chernaya-santehnika", surface: "bathroom" });
    assert.ok(faucet.includes(HANSGROHE_CARE_URL));

    const sneakers = getSolutionDefaultSources({ slug: "gryaz-na-belyh-krossovkah", surface: "shoes" });
    assert.ok(sneakers.includes(NIKE_SHOE_CARE_URL));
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
