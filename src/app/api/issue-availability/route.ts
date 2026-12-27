import {
  fetchWithTimeout,
  getGitHubHeaders,
  isValidSegment,
  parsePositiveInt,
} from "@/lib/github";
import { checkRateLimit, getClientKey, rateLimitHeaders } from "@/lib/rate-limit";
import type { AvailabilityComment } from "@/types/contribution";

type GitHubIssue = {
  number: number;
  title: string;
  html_url: string;
  state: "open" | "closed";
  locked: boolean;
  active_lock_reason?: string | null;
  assignees?: Array<{ login: string; html_url: string }> | null;
  state_reason?: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: Array<{ name: string; color: string }>;
  pull_request?: unknown;
};

type GitHubComment = {
  id: number;
  html_url: string;
  user: { login: string } | null;
  body: string | null;
  created_at: string;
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

function safeGitHubLogin(login: unknown): string | null {
  return typeof login === "string" && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login)
    ? login
    : null;
}

export async function GET(request: Request) {
  const limit = checkRateLimit(
    `issue-availability:${getClientKey(request)}`,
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

  const repoBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const canonicalIssueUrl = `https://github.com/${owner}/${repo}/issues/${issueNumber}`;

  try {
    const issueRes = await fetchWithTimeout(`${repoBase}/issues/${issueNumber}`, {
      headers: getGitHubHeaders(),
      cache: "no-store",
    });

    if (issueRes.status === 404) {
      return noStoreJson({ error: "This issue or its public repository could not be found." }, 404);
    }

    if (issueRes.status === 403 || issueRes.status === 429) {
      return noStoreJson({ error: "GitHub refused or rate-limited this request. Try again later." }, 429);
    }

    if (issueRes.status === 422) {
      return noStoreJson({ error: "GitHub rejected the issue request." }, 400);
    }

    if (!issueRes.ok) {
      return noStoreJson({ error: "Unable to refresh the issue from GitHub." }, 502);
    }

    const data = (await issueRes.json()) as GitHubIssue;
    if (!data || typeof data !== "object" || (data.state !== "open" && data.state !== "closed")) {
      return noStoreJson({ error: "GitHub returned incomplete issue data." }, 502);
    }

    if (data.pull_request) {
      return noStoreJson({ error: "This endpoint supports issues, not pull requests." }, 422);
    }

    // Attempt to fetch latest 3 comments (graceful fallback if comments fail)
    let recentComments: AvailabilityComment[] = [];
    let recentCommentsAvailable = false;

    try {
      const commentsUrl = new URL(`${repoBase}/issues/${issueNumber}/comments`);
      commentsUrl.searchParams.set("per_page", "3");
      commentsUrl.searchParams.set("sort", "created");
      commentsUrl.searchParams.set("direction", "desc");

      const commentsRes = await fetchWithTimeout(commentsUrl, {
        headers: getGitHubHeaders(),
        cache: "no-store",
      });

      if (commentsRes.ok) {
        const rawComments = (await commentsRes.json()) as GitHubComment[];
        if (Array.isArray(rawComments)) {
          recentComments = rawComments.slice(0, 3).flatMap((c) => {
            if (!Number.isSafeInteger(c?.id)) return [];
            return [{
              id: c.id,
              url: `${canonicalIssueUrl}#issuecomment-${c.id}`,
              author: (safeGitHubLogin(c.user?.login) ?? "unknown"),
              body: typeof c.body === "string" ? c.body.slice(0, 20_000) : null,
              createdAt: typeof c.created_at === "string" ? c.created_at : "",
            }];
          });
          recentCommentsAvailable = true;
        }
      }
    } catch {
      // Comments are optional; primary issue data remains valid
    }

    const assignees = (Array.isArray(data.assignees) ? data.assignees : []).flatMap((a) => {
      const login = safeGitHubLogin(a?.login);
      if (!login) return [];
      return [{ login, url: `https://github.com/${login}` }];
    });

    const labels = (Array.isArray(data.labels) ? data.labels : [])
      .filter(
        (l): l is { name: string; color: string } =>
          typeof l?.name === "string" && typeof l?.color === "string",
      )
      .map((l) => ({ name: l.name.slice(0, 120), color: l.color.slice(0, 32) }));

    return noStoreJson(
      {
        issue: {
          number: issueNumber,
          title: typeof data.title === "string" ? data.title.slice(0, 500) : "",
          url: canonicalIssueUrl,
          state: data.state,
          locked: Boolean(data.locked),
          activeLockReason: typeof data.active_lock_reason === "string" ? data.active_lock_reason : null,
          assignees,
          stateReason: typeof data.state_reason === "string" ? data.state_reason : null,
          closedAt: typeof data.closed_at === "string" ? data.closed_at : null,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
          commentCount: Number.isFinite(data.comments) ? Math.max(0, Math.floor(data.comments)) : 0,
          labels,
        },
        recentComments,
        recentCommentsAvailable,
      },
      200,
      rateLimitHeaders(limit, RATE_LIMIT.limit),
    );
  } catch {
    return noStoreJson(
      { error: "Unable to reach GitHub. Check your connection and try again." },
      502,
    );
  }
}
