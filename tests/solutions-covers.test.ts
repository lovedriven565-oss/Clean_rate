import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { getFallbackSolutions } from "../lib/db/fallback.js";
import { solutionCover, solutionCoverWebp } from "../lib/solutions/covers.js";

describe("solution editorial covers", () => {
  it("gives every published protocol a unique subject cover with responsive derivatives", () => {
    const solutions = getFallbackSolutions();
    const covers = solutions.map((solution) => solutionCover(solution));
    assert.equal(new Set(covers).size, covers.length, "covers must not be reused between protocols");

    for (const solution of solutions) {
      const cover = solutionCover(solution);
      assert.ok(cover.includes(solution.slug), `${solution.slug}: expected a subject cover, got fallback ${cover}`);
      for (const path of [cover, solutionCoverWebp(solution, 640), solutionCoverWebp(solution, 1280)]) {
        assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), `${solution.slug}: missing ${path}`);
      }
    }
  });
});
