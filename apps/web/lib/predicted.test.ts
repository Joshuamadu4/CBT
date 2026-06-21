// apps/web/lib/predicted.test.ts
import { describe, it, expect } from "vitest";
import { predictedScore, type Topic } from "@schora/adaptive-engine";

describe("engine wiring", () => {
  it("computes a predicted score from topics the app can import", () => {
    const topics: Topic[] = [{ id: "t1", subjectId: "s1", name: "Algebra", examWeight: 1 }];
    const score = predictedScore(new Map(), topics);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(400);
  });
});
