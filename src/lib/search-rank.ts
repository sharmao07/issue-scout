import type { LevelFilter, ScoutIssue } from "@/types/issue";

export type RankOptions = {
  query: string;
  label: string;
  level: LevelFilter;
  /** Set when results are already scoped to one GSoC org. */
  gsocOrg?: string;
  now?: number;
};

const STRUCTURED_BODY =
  /\b(steps to reproduce|expected behavior|actual behavior|acceptance criteria|definition of done|test case|how to reproduce|proposed solution)\b/i;

const DAY_MS = 86_400_000;

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function queryTerms(query: string): string[] {
  return Array.from(
    new Set(
      normalize(query)
        .split(" ")
        .filter((term) => term.length > 1),
    ),
  ).slice(0, 8);
}

function scoreIssue(issue: ScoutIssue, options: RankOptions, now: number): number {
  let score = 0;
  const title = normalize(issue.title);
  const body = (issue.body ?? "").toLowerCase();
  const labels = issue.labels.map((label) => normalize(label.name));
  const labelSet = new Set(labels);

  // Text relevance: title hits matter most, then labels, then body.
  const terms = queryTerms(options.query);
  if (terms.length > 0) {
    let titleHits = 0;
    let bodyHits = 0;
    let labelHits = 0;
    for (const term of terms) {
      if (title.includes(term)) titleHits += 1;
      if (labels.some((label) => label.includes(term))) labelHits += 1;
      if (body.includes(term)) bodyHits += 1;
    }
    score += (titleHits / terms.length) * 18;
    score += (labelHits / terms.length) * 8;
    score += Math.min(bodyHits, terms.length) * 2;
  }

  // Explicit label filter is a strong signal.
  if (options.label) {
    const wanted = normalize(options.label);
    if (labelSet.has(wanted)) score += 12;
  }

  // Level fit and approachability.
  if (options.level !== "all" && issue.level === options.level) {
    score += 10;
  }
  if (labelSet.has("good first issue") || labelSet.has("good first issues")) {
    score += options.level === "advanced" ? 0 : 7;
  } else if (labelSet.has("help wanted")) {
    score += 4;
  }
  if (labelSet.has("beginner friendly") || labelSet.has("beginner")) {
    score += options.level === "advanced" ? 0 : 4;
  }

  // GSoC-scoped results get a boost; org selection itself is already the filter.
  if (options.gsocOrg) score += 6;

  // Freshness: recent issues are more likely to be actionable.
  const createdMs = Date.parse(issue.createdAt);
  if (Number.isFinite(createdMs)) {
    const ageDays = Math.max(0, (now - createdMs) / DAY_MS);
    score += Math.max(0, 13 - ageDays * 0.42);
  }
  const updatedMs = Date.parse(issue.updatedAt);
  if (Number.isFinite(updatedMs)) {
    const staleDays = Math.max(0, (now - updatedMs) / DAY_MS);
    if (staleDays > 365) score -= 8;
    else if (staleDays > 150) score -= 3;
  }

  // Discussion signal: a few comments suggests maintainers are responsive;
  // huge threads are usually noisy or already contested.
  if (issue.comments >= 1 && issue.comments <= 10) score += 3;
  else if (issue.comments > 60) score -= 5;
  else if (issue.comments > 25) score -= 2;

  // Issue clarity.
  const bodyLength = issue.body?.trim().length ?? 0;
  if (bodyLength >= 200) score += 3;
  else if (bodyLength >= 80) score += 1;
  else if (bodyLength === 0) score -= 2;
  if (bodyLength > 0 && STRUCTURED_BODY.test(issue.body ?? "")) score += 1;

  // Prefer open issues when no explicit status filter is passed through.
  if (issue.state === "open") score += 1;

  // Already-claimed work is a dead end for a new contributor: push assigned
  // issues and ones labelled claimed/in-progress below unclaimed ones.
  if (isClaimed(issue)) score -= 40;

  return score;
}

const CLAIMED_LABELS = new Set([
  "claimed",
  "assigned",
  "in progress",
  "in-progress",
  "taken",
  "work in progress",
  "wip",
]);

export function isClaimed(issue: ScoutIssue): boolean {
  if (issue.assignees && issue.assignees.length > 0) return true;
  return issue.labels.some((label) => CLAIMED_LABELS.has(normalize(label.name)));
}

/** At most this many issues per repo in the first pass over ranked results. */
export const MAX_ISSUES_PER_REPO = 2;

/**
 * Diversify ranked results so one repo cannot flood the first screen:
 * keep the first MAX_ISSUES_PER_REPO issues per repository in place and
 * move the rest after all other repos' issues (nothing is dropped).
 */
export function diversifyByRepo(issues: readonly ScoutIssue[]): ScoutIssue[] {
  const counts = new Map<string, number>();
  const firstPass: ScoutIssue[] = [];
  const overflow: ScoutIssue[] = [];
  for (const issue of issues) {
    const count = counts.get(issue.repository) ?? 0;
    counts.set(issue.repository, count + 1);
    (count < MAX_ISSUES_PER_REPO ? firstPass : overflow).push(issue);
  }
  return [...firstPass, ...overflow];
}

export function rankIssues(issues: readonly ScoutIssue[], options: RankOptions): ScoutIssue[] {
  const now = options.now ?? Date.now();
  const ranked = issues
    .map((issue, index) => ({
      issue,
      index,
      score: scoreIssue(issue, options, now),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const bUpdated = Date.parse(b.issue.updatedAt);
      const aUpdated = Date.parse(a.issue.updatedAt);
      if (Number.isFinite(aUpdated) && Number.isFinite(bUpdated) && bUpdated !== aUpdated) {
        return bUpdated - aUpdated;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.issue);
  return diversifyByRepo(ranked);
}

export function scoreIssueForRanking(
  issue: ScoutIssue,
  options: RankOptions,
  now = Date.now(),
): number {
  return scoreIssue(issue, options, now);
}
