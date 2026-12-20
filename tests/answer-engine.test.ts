import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getAllSolutions } from "../lib/db/queries.js";
import { getSolutionAnswerGuide, hasCuratedAnswerGuide, solutionAnswerMetaDescription } from "../lib/solutions/answer-engine.js";
import { buildSolutionFaq, buildSolutionJsonLd } from "../lib/solutions/structured-data.js";

describe("answer-engine protocol layer", () => {
  it("keeps curated direct answers inside the 40–60 word answer-engine format", async () => {
    const solutions = await getAllSolutions();
    const curated = solutions.filter((solution) => hasCuratedAnswerGuide(solution));
    assert.equal(curated.length, solutions.length, "every published protocol should have a curated direct answer");

    for (const solution of curated) {
      const guide = getSolutionAnswerGuide(solution);
      const words = guide.directAnswer.trim().split(/\s+/).length;
      assert.ok(words >= 40 && words <= 60, `${solution.slug}: direct answer has ${words} words`);
      assert.equal(guide.decisionRows.length, 3, `${solution.slug}: expected exactly three situation branches`);
      assert.ok(!/распростран[её]нная проблема|не паникуйте/i.test(guide.directAnswer), `${solution.slug}: no empty filler intro`);
    }
  });

  it("keeps corrected editorial defect phrases out of visible protocol guidance", async () => {
    const banned = [
      "соль растворения",
      "пот выводится только окислителем",
      "антистатическим спреем",
      "белым или красным падом",
      "направлению pile",
      "Нанесите щелочной обезжириватель (pH 11–12)",
      "Нанесите щелочную пену на корпус вытяжки",
    ];
    const solutions = await getAllSolutions();
    for (const solution of solutions) {
      const visible = [
        getSolutionAnswerGuide(solution).directAnswer,
        ...solution.diySteps.map((step) => `${step.instruction} ${step.tip ?? ""}`),
      ].join("\n");
      for (const phrase of banned) {
        assert.ok(!visible.includes(phrase), `${solution.slug}: banned editorial defect leaked: ${phrase}`);
      }
    }
  });

  it("builds a safe non-empty fallback for every published solution", async () => {
    const solutions = await getAllSolutions();
    for (const solution of solutions) {
      const guide = getSolutionAnswerGuide(solution);
      assert.ok(guide.directAnswer.length > 40, `${solution.slug}: empty fallback answer`);
      assert.ok(!guide.directAnswer.includes("undefined"), `${solution.slug}: fallback leaked undefined`);
      assert.ok(!guide.directAnswer.includes("NaN"), `${solution.slug}: fallback leaked NaN`);
    }
  });

  it("uses the visible direct answer in FAQ and HowTo description instead of a long concatenation", async () => {
    const solutions = await getAllSolutions();
    const solution = solutions.find((item) => item.slug === "shampanskoe-na-kovre");
    assert.ok(solution);
    const guide = getSolutionAnswerGuide(solution);
    const faq = buildSolutionFaq(solution);
    assert.equal(faq[0].answer, guide.directAnswer);
    assert.ok(faq[0].answer.length < 500, "first FAQ answer must stay answer-sized, not a concatenated protocol");

    const jsonLd = buildSolutionJsonLd(solution, "https://example.test/solutions/shampanskoe-na-kovre", faq, []);
    const howTo = jsonLd["@graph"][0] as { description?: string; step?: { name: string }[] };
    assert.equal(howTo.description, guide.directAnswer);
    assert.notEqual(howTo.step?.[0]?.name, "Шаг 1");
    assert.ok((howTo.step?.[0]?.name ?? "").includes("промокните"));
  });

  it("builds search descriptions from the visible answer within a non-truncated length budget", async () => {
    const solutions = await getAllSolutions();
    for (const solution of solutions) {
      const description = solutionAnswerMetaDescription(solution);
      assert.ok(description.length >= 70, `${solution.slug}: meta description is too thin (${description.length})`);
      assert.ok(description.length <= 155, `${solution.slug}: meta description is too long (${description.length})`);
      assert.ok(!description.includes("undefined"), `${solution.slug}: meta description leaked undefined`);
      assert.ok(!/\s[,.!?]/.test(description), `${solution.slug}: broken punctuation in meta description`);
    }
  });

});
