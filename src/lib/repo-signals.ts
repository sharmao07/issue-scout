/**
 * Per-repository contribution signals: do maintainers merge outside PRs,
 * how fast do they decide, and is someone already working on an issue?
 *
 * Pure calculations over GitHub pull-request payloads so they can be unit
 * tested without network access. The API route fetches the raw PR lists.
 */

export type PullRequestSample = {
  createdAt: string;
  closedAt: string | null;
  mergedAt: string | null;
};

export type OpenPullRequestSample = {
  title: string;
  body: string | null;
};

export type RepoSignals = {
  repository: string;
  /** % of recently closed PRs that were merged, 0-100. Null if no sample. */
  mergeRate: number | null;
  /** How many recently closed PRs the merge rate is based on. */
  closedSampleSize: number;
  mergedCount: number;
  /** Median days from PR open to merge/close decision. Null if no sample. */
  medianDecisionDays: number | null;
  /** Open PRs scanned for issue references. */
  openPrsScanned: number;
  /** issue number -> count of open PRs referencing it ("#123" in title/body). */
  competingPrs: Record<string, number>;
};

const DAY_MS = 86_400_000;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function calculateRepoSignals(
  repository: string,
  closedPrs: PullRequestSample[],
  openPrs: OpenPullRequestSample[],
): RepoSignals {
  const decided = closedPrs.filter((pr) => pr.closedAt !== null);
  const merged = decided.filter((pr) => pr.mergedAt !== null);

  const decisionDays: number[] = [];
  for (const pr of decided) {
    const created = Date.parse(pr.createdAt);
    const closed = Date.parse(pr.closedAt as string);
    if (Number.isFinite(created) && Number.isFinite(closed) && closed >= created) {
      decisionDays.push((closed - created) / DAY_MS);
    }
  }
  const medianDays = median(decisionDays);

  const competingPrs: Record<string, number> = {};
  for (const pr of openPrs) {
    const text = `${pr.title}\n${pr.body ?? ""}`;
    const referenced = new Set<string>();
    for (const match of text.matchAll(/#(\d{1,7})\b/g)) {
      referenced.add(match[1]);
    }
    for (const issueNumber of referenced) {
      competingPrs[issueNumber] = (competingPrs[issueNumber] ?? 0) + 1;
    }
  }

  return {
    repository,
    mergeRate:
      decided.length > 0 ? Math.round((merged.length / decided.length) * 100) : null,
    closedSampleSize: decided.length,
    mergedCount: merged.length,
    medianDecisionDays:
      medianDays === null ? null : Math.round(medianDays * 10) / 10,
    openPrsScanned: openPrs.length,
    competingPrs,
  };
}

/** Short human label for a median decision time, e.g. "same day", "3d", "2w". */
export function formatDecisionTime(days: number): string {
  if (days < 1) return "same day";
  if (days < 14) return `${Math.round(days)}d`;
  return `${Math.round(days / 7)}w`;
}

export function mergeRateTone(rate: number): "good" | "mixed" | "low" {
  if (rate >= 60) return "good";
  if (rate >= 30) return "mixed";
  return "low";
}
