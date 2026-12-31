import { fetchWithTimeout, getGitHubHeaders, isValidSegment } from "@/lib/github";
import { checkRateLimit, getClientKey, rateLimitHeaders } from "@/lib/rate-limit";
import {
  calculateRepoSignals,
  type OpenPullRequestSample,
  type PullRequestSample,
} from "@/lib/repo-signals";

/**
 * Repo contribution signals: merge rate + median decision time from the
 * last 30 closed PRs, plus competing-PR counts from the 30 most recently
 * updated open PRs (issue references in title/body).
 *
 * Rate-limit behaviour: exactly two GitHub calls per repository, both
 * cached for an hour via Next's fetch cache, so repeat visitors and
 * repeat cards for the same repo cost nothing upstream. The client only
 * asks for the first few unique repos on screen (see page.tsx), never
 * for every card. Without GITHUB_TOKEN the shared 60 req/hr budget still
 * covers ~30 repos/hour; with a token it is effectively a non-issue.
 */

const RATE_LIMIT = { limit: 120, windowMs: 60_000 };
const SAMPLE_SIZE = 30;

type GitHubPull = {
  created_at: string;
  closed_at: string | null;
  merged_at: string | null;
  title: string;
  body: string | null;
};

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return Response.json(data, {
    status,
    headers: {
      // Signals change slowly; let browsers/CDN reuse for 10 minutes.
      "Cache-Control": "public, max-age=600, s-maxage=600",
      ...extraHeaders,
    },
  });
}

async function fetchPulls(
  owner: string,
  repo: string,
  state: "closed" | "open",
): Promise<GitHubPull[] | null> {
  const url =
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` +
    `/pulls?state=${state}&sort=updated&direction=desc&per_page=${SAMPLE_SIZE}`;
  const response = await fetchWithTimeout(url, {
    headers: getGitHubHeaders(),
    next: { revalidate: 3600 },
  });
  if (!response.ok) return null;
  const data: unknown = await response.json();
  return Array.isArray(data) ? (data as GitHubPull[]) : null;
}

export async function GET(request: Request) {
  const limit = checkRateLimit(
    `repo-signals:${getClientKey(request)}`,
    RATE_LIMIT.limit,
    RATE_LIMIT.windowMs,
  );
  if (!limit.allowed) {
    return json(
      { error: "Too many requests. Wait a moment and try again." },
      429,
      rateLimitHeaders(limit, RATE_LIMIT.limit),
    );
  }

  const { searchParams } = new URL(request.url);
  const owner = searchParams.get("owner") ?? "";
  const repo = searchParams.get("repo") ?? "";
  if (!isValidSegment(owner) || !isValidSegment(repo)) {
    return json(
      { error: "A valid repository owner and name are required." },
      400,
      rateLimitHeaders(limit, RATE_LIMIT.limit),
    );
  }

  try {
    const [closed, open] = await Promise.all([
      fetchPulls(owner, repo, "closed"),
      fetchPulls(owner, repo, "open"),
    ]);

    if (closed === null && open === null) {
      return json(
        { error: "Signals unavailable for this repository right now." },
        502,
        rateLimitHeaders(limit, RATE_LIMIT.limit),
      );
    }

    const closedSamples: PullRequestSample[] = (closed ?? []).map((pr) => ({
      createdAt: pr.created_at,
      closedAt: pr.closed_at,
      mergedAt: pr.merged_at,
    }));
    const openSamples: OpenPullRequestSample[] = (open ?? []).map((pr) => ({
      title: typeof pr.title === "string" ? pr.title.slice(0, 500) : "",
      body: typeof pr.body === "string" ? pr.body.slice(0, 5_000) : null,
    }));

    return json(
      { signals: calculateRepoSignals(`${owner}/${repo}`, closedSamples, openSamples) },
      200,
      rateLimitHeaders(limit, RATE_LIMIT.limit),
    );
  } catch {
    return json({ error: "Unable to reach GitHub." }, 502);
  }
}
