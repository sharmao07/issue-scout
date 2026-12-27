import { describe, expect, it } from "vitest";
import {
  isAllowedGitHubUrl,
  isValidSegment,
  parseGitHubRepoFromApiUrl,
  parsePositiveInt,
} from "./github";
import { checkRateLimit } from "./rate-limit";
import { isScoutIssue } from "@/types/issue";

describe("GitHub URL and input validation", () => {
  it("allows only clean https://github.com URLs", () => {
    expect(isAllowedGitHubUrl("https://github.com/acme/demo/issues/1")).toBe(true);
    expect(isAllowedGitHubUrl("http://github.com/acme/demo")).toBe(false);
    expect(isAllowedGitHubUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedGitHubUrl("https://github.com.evil.test/acme/demo")).toBe(false);
    expect(isAllowedGitHubUrl("https://user:pass@github.com/acme/demo")).toBe(false);
    expect(isAllowedGitHubUrl("https://github.com:8443/acme/demo")).toBe(false);
    expect(isAllowedGitHubUrl(null)).toBe(false);
  });

  it("rejects traversal-like segments and unsafe issue numbers", () => {
    expect(isValidSegment("acme")).toBe(true);
    expect(isValidSegment("..")).toBe(false);
    expect(isValidSegment("a..b")).toBe(false);
    expect(isValidSegment("a/b")).toBe(false);
    expect(isValidSegment("../other")).toBe(false);
    expect(parseGitHubRepoFromApiUrl("https://api.github.com/repos/acme/demo")).toBe("acme/demo");
    expect(parseGitHubRepoFromApiUrl("https://evil.test/repos/acme/demo")).toBeNull();
    expect(parsePositiveInt("42")).toBe(42);
    expect(parsePositiveInt("-1")).toBeNull();
    expect(parsePositiveInt("1e3")).toBeNull();
  });

  it("rejects saved issues carrying non-GitHub URLs", () => {
    const base = {
      id: 1,
      number: 1,
      title: "Test",
      url: "https://github.com/acme/demo/issues/1",
      repository: "acme/demo",
      repositoryUrl: "https://github.com/acme/demo",
      author: "alice",
      body: "Body",
      labels: [{ name: "bug", color: "d73a4a" }],
      comments: 0,
      createdAt: "2026-10-18T12:00:00Z",
      updatedAt: "2026-10-18T12:00:00Z",
      state: "open" as const,
      level: "beginner" as const,
    };
    expect(isScoutIssue(base)).toBe(true);
    expect(isScoutIssue({ ...base, url: "javascript:alert(1)" })).toBe(false);
    expect(isScoutIssue({ ...base, repositoryUrl: "javascript:alert(1)" })).toBe(false);
    expect(isScoutIssue({ ...base, repository: "../etc/passwd" })).toBe(false);
    expect(isScoutIssue({ ...base, body: "x".repeat(200_001) })).toBe(false);
  });
});

describe("checkRateLimit", () => {
  it("allows requests up to the limit and blocks the next one", () => {
    const now = 1_000_000;
    expect(checkRateLimit("test-key", 2, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit("test-key", 2, 60_000, now + 10).allowed).toBe(true);
    const blocked = checkRateLimit("test-key", 2, 60_000, now + 20);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    // Window resets.
    expect(checkRateLimit("test-key", 2, 60_000, now + 60_001).allowed).toBe(true);
  });
});
