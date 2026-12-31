import { describe, expect, it } from "vitest";
import {
  calculateRepoSignals,
  formatDecisionTime,
  mergeRateTone,
  type PullRequestSample,
} from "./repo-signals";

function pr(
  createdAt: string,
  closedAt: string | null,
  mergedAt: string | null,
): PullRequestSample {
  return { createdAt, closedAt, mergedAt };
}

describe("calculateRepoSignals", () => {
  it("computes merge rate from recently closed PRs", () => {
    const closed = [
      pr("2026-12-01T00:00:00Z", "2026-12-03T00:00:00Z", "2026-12-03T00:00:00Z"),
      pr("2026-12-01T00:00:00Z", "2026-12-05T00:00:00Z", "2026-12-05T00:00:00Z"),
      pr("2026-12-01T00:00:00Z", "2026-12-02T00:00:00Z", "2026-12-02T00:00:00Z"),
      pr("2026-12-01T00:00:00Z", "2026-12-10T00:00:00Z", null),
    ];
    const signals = calculateRepoSignals("acme/widgets", closed, []);
    expect(signals.mergeRate).toBe(75);
    expect(signals.closedSampleSize).toBe(4);
    expect(signals.mergedCount).toBe(3);
    // decision days: 2, 4, 1, 9 -> median 3
    expect(signals.medianDecisionDays).toBe(3);
  });

  it("returns nulls when there is no closed-PR sample", () => {
    const signals = calculateRepoSignals("acme/new", [], []);
    expect(signals.mergeRate).toBeNull();
    expect(signals.medianDecisionDays).toBeNull();
    expect(signals.closedSampleSize).toBe(0);
  });

  it("ignores PRs without a close date and bad timestamps", () => {
    const closed = [
      pr("2026-12-01T00:00:00Z", null, null),
      pr("not-a-date", "2026-12-03T00:00:00Z", "2026-12-03T00:00:00Z"),
    ];
    const signals = calculateRepoSignals("acme/widgets", closed, []);
    expect(signals.closedSampleSize).toBe(1);
    expect(signals.mergeRate).toBe(100);
    expect(signals.medianDecisionDays).toBeNull();
  });

  it("counts open PRs referencing an issue, once per PR", () => {
    const open = [
      { title: "Fix login (#42)", body: "Closes #42, also see #7" },
      { title: "Another attempt", body: "fixes #42" },
      { title: "Unrelated", body: null },
    ];
    const signals = calculateRepoSignals("acme/widgets", [], open);
    expect(signals.competingPrs["42"]).toBe(2);
    expect(signals.competingPrs["7"]).toBe(1);
    expect(signals.openPrsScanned).toBe(3);
  });
});

describe("formatDecisionTime", () => {
  it("formats short and long medians", () => {
    expect(formatDecisionTime(0.4)).toBe("same day");
    expect(formatDecisionTime(3.2)).toBe("3d");
    expect(formatDecisionTime(21)).toBe("3w");
  });
});

describe("mergeRateTone", () => {
  it("buckets rates", () => {
    expect(mergeRateTone(80)).toBe("good");
    expect(mergeRateTone(45)).toBe("mixed");
    expect(mergeRateTone(10)).toBe("low");
  });
});
