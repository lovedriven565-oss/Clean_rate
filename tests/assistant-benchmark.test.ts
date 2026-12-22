import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { consult } from "../lib/assistant/engine.js";
import { getFallbackIntentKeywords, getFallbackSolutions } from "../lib/db/fallback.js";
import type { ProductSafetyProfile } from "../lib/types.js";

const keywords = getFallbackIntentKeywords();
const solutions = getFallbackSolutions();
const emptySafety = new Map<string, ProductSafetyProfile>();

/**
 * Курированный regression benchmark бытовых формулировок. Он проверяет не SEO-полноту,
 * а критичное правило качества: нельзя переносить химию/технологию между неподтверждёнными
 * одеждой, ковром, матрасом, обувью, скатертью и finish-specific сантехникой.
 */
const CASES: Array<[query: string, expected: string | "empty" | "not-black-fixture"]> = [
  ["жир на черной футболке", "empty"],
  ["кофе на белой рубашке", "empty"],
  ["мандарин на футболке", "mandarin-na-odezhde"],
  ["воск на джинсах", "empty"],
  ["кровь на джинсах", "empty"],
  ["вино на скатерти", "empty"],
  ["моча на ковре", "zapah-zhivotnyh-kover"],
  ["моча на диване", "mocha-i-zapah-matras"],
  ["моча в кроссовках", "empty"],
  ["соль на коврике в прихожей", "reagenty-na-kovre-v-prihozhey"],
  ["соль на гранитных ступенях", "reagenty-na-granitnyh-stupenyah"],
  ["соль на кожаной куртке", "empty"],
  ["белые следы на чёрном кране", "nalet-chernaya-santehnika"],
  ["белый налёт на хромированном смесителе", "not-black-fixture"],
  ["белый налёт на смесителе", "not-black-fixture"],
  ["налет на душевом стекле", "vodny-kamen-dushevaya"],
  ["плесень на силиконе в ванной", "chernaya-plesen-shvy-vannaya"],
  ["накипь в чайнике", "nakip-v-chaynike"],
  ["накипь в увлажнителе", "nakip-v-uvlazhnitele-vozduha"],
  ["запах и налет в стиральной машине", "zapah-v-stiralnoy-mashine"],
  ["нагар на утюге", "guide-chistka-utyuga"],
  ["воск на паласе", "vosk-zhvachka-na-kovre"],
  ["воск на скатерти", "vosk-ot-svechi-na-skateri"],
  ["жвачка на джинсах", "empty"],
  ["жвачка на ковре", "vosk-zhvachka-na-kovre"],
  ["мандарин на паласе", "mandarin-na-kovre"],
  ["мандарин на рубашке", "mandarin-na-odezhde"],
  ["сажа на стекле камина", "sazha-na-stekle-kamina"],
  ["моль в шкафу", "mol-v-shkafu"],
  ["запах сырости в шкафу", "zapah-syrosti-v-shkafu"],
  ["запах в машине", "empty"],
  ["запах в обуви", "empty"],
  ["запах горелой еды в микроволновке", "zhir-i-zapah-v-mikrovolnovke"],
  ["запах горелого пластика в микроволновке", "empty"],
  ["скотч на окне после ремонта", "poslestroy-okna-skotch"],
  ["клей на ламинате", "sledy-reziny-kleya-laminat"],
  ["цементная пыль на плитке после ремонта", "poslestroy-zatirka-plitka"],
  ["следы тонера на ковролине в офисе", "empty"],
];

describe("assistant household phrasing benchmark", () => {
  it("keeps the representative 38-case cross-surface benchmark correct", async () => {
    const failures: string[] = [];
    for (const [query, expected] of CASES) {
      const answer = await consult({ env: null, query, solutions, keywords, safetyMap: emptySafety });
      const slug = answer.solution?.slug;
      const ok =
        expected === "empty"
          ? answer.mode === "empty" && answer.steps.length === 0
          : expected === "not-black-fixture"
            ? slug !== "nalet-chernaya-santehnika"
            : slug === expected;
      if (!ok) failures.push(`${query}: expected ${expected}, got ${answer.mode}:${slug ?? "-"}`);
    }
    assert.deepEqual(failures, []);
  });
});
