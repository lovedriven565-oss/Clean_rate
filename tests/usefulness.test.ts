import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aggregateUsefulness, type UsefulnessEventCount } from "../lib/admin/usefulness.js";
import { parseClickEvent } from "../lib/analytics/validation.js";

const rows: UsefulnessEventCount[] = [
  { entityId: "/solutions/a", solutionId: "a", result: "useful", reason: "", step: "vote", count: 7 },
  { entityId: "/solutions/a", solutionId: "a", result: "not_useful", reason: "", step: "vote", count: 3 },
  { entityId: "/solutions/a", solutionId: "a", result: "not_useful", reason: "missing_media", step: "reason", count: 2 },
  { entityId: "/", solutionId: "a", result: "not_useful", reason: "", step: "vote", count: 1 },
  { entityId: "/solutions/b", solutionId: "b", result: "useful", reason: "", step: "vote", count: 2 },
];

describe("usefulness feedback aggregation", () => {
  it("aggregates votes without double-counting reason events", () => {
    const topics = aggregateUsefulness(rows, 10);
    const a = topics.find((topic) => topic.key === "a@/solutions/a");
    assert.ok(a);
    assert.equal(a.useful, 7);
    assert.equal(a.notUseful, 3);
    assert.equal(a.total, 10);
    assert.equal(a.negativeShare, 30);
    assert.deepEqual(a.reasons, [{ reason: "missing_media", count: 2 }]);
    assert.ok(topics.some((topic) => topic.key === "a@/" && topic.notUseful === 1), "home assistant feedback keeps its own context");
  });

  it("sorts the improvement queue by negative votes first", () => {
    const topics = aggregateUsefulness(rows, 10);
    assert.equal(topics[0].key, "a@/solutions/a");
  });
});

describe("analytics validation for usefulness feedback", () => {
  it("accepts page feedback and keeps only machine-readable allowlisted metadata", () => {
    const event = parseClickEvent({
      entityType: "page",
      entityId: "/solutions/shampanskoe-na-kovre",
      eventType: "feedback",
      path: "/solutions/shampanskoe-na-kovre?utm_source=test#top",
      metadata: {
        placement: "solution.protocol",
        solutionId: "shampanskoe-na-kovre",
        result: "not_useful",
        reason: "missing_media",
        step: "reason",
        freeText: "перепишите всё",
      },
    });

    assert.ok(event);
    assert.equal(event.eventType, "feedback");
    assert.equal(event.path, "/solutions/shampanskoe-na-kovre");
    assert.deepEqual(event.metadata, {
      placement: "solution.protocol",
      solutionId: "shampanskoe-na-kovre",
      result: "not_useful",
      reason: "missing_media",
      step: "reason",
    });
  });

  it("accepts page CTA events with machine-readable destination metadata", () => {
    const event = parseClickEvent({
      entityType: "page",
      entityId: "/",
      eventType: "cta",
      metadata: { placement: "home.assistant", ctaType: "protocol", destination: "dropped" },
    });
    assert.ok(event);
    assert.equal(event.eventType, "cta");
    assert.deepEqual(event.metadata, { placement: "home.assistant", ctaType: "protocol" });
  });

  it("rejects page feedback whose entity id is not a local path", () => {
    assert.equal(
      parseClickEvent({ entityType: "page", entityId: "home.hero_assistant", eventType: "feedback" }),
      null
    );
  });
});
