import {
  fetchWithTimeout,
  getGitHubHeaders,
  githubIssueUrl,
  githubRepoUrl,
  isValidSegment,
  parsePositiveInt,
} from "@/lib/github";
import { checkRateLimit, getClientKey, rateLimitHeaders } from "@/lib/rate-limit";
import { inferSkillLevel } from "@/lib/skill-level";
import type { ScoutIssue } from "@/types/issue";

type GitHubIssue = {
  id: number;
  number: number;
  title: string;
  html_url: string;
  repository_url: string;
  user: { login: string } | null;
  body: string | null;
  state: "open" | "closed";
  labels: Array<{ name: string; color: string }>;
  comments: number;
  created_at: string;
  updated_at: string;
  pull_request?: unknown;
};

const RATE_LIMIT = { limit: 90, windowMs: 60_000 };

function noStoreJson(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0", ...extraHeaders },
  });
}

export async function GET(request: Request) {
  const limit = checkRateLimit(
    `issue-preview:${getClientKey(request)}`,
    RATE_LIMIT.limit,
    RATE_LIMIT.windowMs,
  );
  if (!limit.allowed) {
    return noStoreJson(
      { error: "Too many requests. Wait a moment and try again." },
      429,
      rateLimitHeaders(limit, RATE_LIMIT.limit),
    );
  }

  const { searchParams } = new URL(request.url);
  const owner = searchParams.get("owner") ?? "";
  const repo = searchParams.get("repo") ?? "";
  const issueNumber = parsePositiveInt(searchParams.get("issue_number"));

  if (!isValidSegment(owner) || !isValidSegment(repo)) {
    return noStoreJson({ error: "A valid repository owner and name are required." }, 400);
  }

  if (issueNumber === null) {
    return noStoreJson({ error: "A valid positive issue number is required." }, 400);
  }

  try {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/${issueNumber}`;
    const response = await fetchWithTimeout(apiUrl, {
      headers: getGitHubHeaders(),
      cache: "no-store",
    });

    if (response.status === 404) {
      return noStoreJson({ error: "Issue not found or no longer publicly accessible." }, 404);
    }

    if (response.status === 403 || response.status === 429) {
      return noStoreJson({ error: "GitHub rate-limited this request. Try again later." }, 429);
    }

    if (response.status === 422) {
      return noStoreJson({ error: "GitHub rejected the issue request." }, 400);
    }

    if (!response.ok) {
      return noStoreJson({ error: "Unable to load this issue from GitHub." }, 502);
    }

    const data = (await response.json()) as GitHubIssue;
    if (!data || typeof data !== "object") {
      return noStoreJson({ error: "GitHub returned an unexpected response." }, 502);
    }

    // Filter out PRs returned by the Issues API
    if (data.pull_request) {
      return noStoreJson({ error: "This link points to a pull request, not an issue." }, 422);
    }

    if (
      !Number.isSafeInteger(data.id) ||
      !Number.isSafeInteger(data.number) ||
      data.number < 1 ||
      typeof data.title !== "string" ||
      !data.title.trim() ||
      typeof data.comments !== "number" ||
      (data.state !== "open" && data.state !== "closed") ||
      !Number.isFinite(Date.parse(data.created_at)) ||
      !Number.isFinite(Date.parse(data.updated_at))
    ) {
      return noStoreJson({ error: "GitHub returned incomplete issue data." }, 502);
    }

    // Build URLs from the validated request parameters instead of trusting
    // upstream URL fields.
    const repository = `${owner}/${repo}`;
    const repositoryUrl = githubRepoUrl(repository);
    const url = githubIssueUrl(repository, issueNumber);
    if (!repositoryUrl || !url) {
      return noStoreJson({ error: "A valid repository owner and name are required." }, 400);
    }

    const labels = (Array.isArray(data.labels) ? data.labels : [])
      .filter(
        (label): label is { name: string; color: string } =>
          typeof label?.name === "string" && typeof label?.color === "string",
      )
      .map((label) => ({ name: label.name.slice(0, 120), color: label.color.slice(0, 32) }));

    const issue: ScoutIssue = {
      id: data.id,
      number: issueNumber,
      title: data.title.slice(0, 500),
      url,
      repository,
      repositoryUrl,
      author: (data.user?.login ?? "unknown").slice(0, 100),
      body: typeof data.body === "string" ? data.body.slice(0, 200_000) : null,
      labels,
      comments: Math.max(0, Math.floor(data.comments)),
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      state: data.state,
      level: inferSkillLevel(labels.map((l) => l.name)),
    };

    return noStoreJson({ issue }, 200, rateLimitHeaders(limit, RATE_LIMIT.limit));
  } catch {
    return noStoreJson(
      { error: "Unable to reach GitHub. Check your connection and try again." },
      502,
    );
  }
}
