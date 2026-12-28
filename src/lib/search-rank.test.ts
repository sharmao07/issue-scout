import { describe, expect, it } from "vitest";
import { diversifyByRepo, isClaimed, rankIssues, queryTerms, scoreIssueForRanking } from "./search-rank";
import type { ScoutIssue } from "@/types/issue";

const NOW = Date.parse("2026-12-28T00:00:00Z");
const DAY = 86_400_000;

function makeIssue(overrides: Partial<ScoutIssue> = {}): ScoutIssue {
  return {
    id: 1,
    number: 1,
    title: "Improve the documentation",
    url: "https://github.com/acme/demo/issues/1",
    repository: "acme/demo",
    repositoryUrl: "https://github.com/acme/demo",
    author: "alice",
    body: "A detailed description of the task with enough context to get started.",
    labels: [{ name: "help wanted", color: "008672" }],
    comments: 0,
    createdAt: new Date(NOW - 2 * DAY).toISOString(),
    updatedAt: new Date(NOW - 2 * DAY).toISOString(),
    state: "open",
    level: "unspecified",
    ...overrides,
  };
}

describe("queryTerms", () => {
  it("normalizes, de-duplicates, and limits search terms", () => {
    expect(queryTerms("Fix  the BUG fix bug")).toEqual(["fix", "the", "bug"]);
    expect(queryTerms("a b c")).toEqual([]);
  });
});

describe("rankIssues", () => {
  const options = { query: "keyboard shortcuts", label: "", level: "all" as const, now: NOW };

  it("ranks title-relevant issues above unrelated fresher ones", () => {
    const relevant = makeIssue({
      id: 1,
      title: "Add keyboard shortcuts to the palette",
      createdAt: new Date(NOW - 10 * DAY).toISOString(),
    });
    const unrelated = makeIssue({
      id: 2,
      title: "Update the changelog",
      createdAt: new Date(NOW - 1 * DAY).toISOString(),
    });

    const ranked = rankIssues([unrelated, relevant], options);
    expect(ranked.map((issue) => issue.id)).toEqual([1, 2]);
  });

  it("boosts good first issue labels for non-advanced searches", () => {
    const gfi = makeIssue({
      id: 1,
      title: "Same title",
      labels: [{ name: "good first issue", color: "7057ff" }],
      level: "beginner",
    });
    const plain = makeIssue({ id: 2, title: "Same title" });

    expect(rankIssues([plain, gfi], { ...options, query: "" }).map((i) => i.id)).toEqual([1, 2]);
    expect(
      rankIssues([gfi, plain], { ...options, query: "", level: "advanced" }).map((i) => i.id),
    ).toEqual([2, 1]);
  });

  it("penalizes huge comment threads and empty descriptions", () => {
    const healthy = makeIssue({ id: 1, title: "Same", comments: 3 });
    const noisy = makeIssue({ id: 2, title: "Same", comments: 80, body: null });

    expect(rankIssues([noisy, healthy], { ...options, query: "" }).map((i) => i.id)).toEqual([1, 2]);
  });

  it("prefers fresh issues over year-old ones", () => {
    const fresh = makeIssue({ id: 1, title: "Same", createdAt: new Date(NOW - 2 * DAY).toISOString() });
    const stale = makeIssue({
      id: 2,
      title: "Same",
      createdAt: new Date(NOW - 400 * DAY).toISOString(),
      updatedAt: new Date(NOW - 400 * DAY).toISOString(),
    });

    expect(rankIssues([stale, fresh], { ...options, query: "" }).map((i) => i.id)).toEqual([1, 2]);
  });

  it("gives a GSoC-scoped boost and stays deterministic on ties", () => {
    const a = makeIssue({ id: 10, title: "Same" });
    const b = makeIssue({ id: 11, title: "Same" });
    expect(rankIssues([a, b], { ...options, query: "" }).map((i) => i.id)).toEqual([10, 11]);
    expect(scoreIssueForRanking(a, { ...options, query: "", gsocOrg: "aossie" }, NOW)).toBeGreaterThan(
      scoreIssueForRanking(a, { ...options, query: "" }, NOW),
    );
  });
  it("deprioritizes claimed and assigned issues", () => {
    const open = makeIssue({ id: 1, title: "Same" });
    const assigned = makeIssue({ id: 2, title: "Same", assignees: ["bob"] });
    const labelled = makeIssue({
      id: 3,
      title: "Same",
      labels: [{ name: "claimed", color: "d73a4a" }],
    });

    expect(isClaimed(open)).toBe(false);
    expect(isClaimed(assigned)).toBe(true);
    expect(isClaimed(labelled)).toBe(true);
    expect(rankIssues([assigned, labelled, open], { ...options, query: "" })[0].id).toBe(1);
  });

  it("caps a single repo at two issues in the first pass", () => {
    const sameRepo = [1, 2, 3, 4].map((id) =>
      makeIssue({ id, title: "Same", repository: "acme/demo" }),
    );
    const other = makeIssue({ id: 5, title: "Same", repository: "other/repo" });

    const diversified = diversifyByRepo([...sameRepo, other]);
    expect(diversified.map((i) => i.id)).toEqual([1, 2, 5, 3, 4]);

    const ranked = rankIssues([...sameRepo, other], { ...options, query: "" });
    expect(ranked.slice(0, 3).filter((i) => i.repository === "acme/demo")).toHaveLength(2);
    expect(ranked).toHaveLength(5);
  });
});
