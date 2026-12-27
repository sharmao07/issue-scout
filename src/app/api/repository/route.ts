import {
  fetchWithTimeout,
  getGitHubHeaders,
  githubRepoUrl,
  isValidSegment,
} from "@/lib/github";
import { checkRateLimit, getClientKey, rateLimitHeaders } from "@/lib/rate-limit";

type GitHubRepository = {
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  pushed_at: string | null;
  updated_at: string;
  archived: boolean;
  disabled: boolean;
  default_branch: string;
  license: { spdx_id: string } | null;
};

const CONTRIBUTING_PATHS = [
  "CONTRIBUTING.md",
  ".github/CONTRIBUTING.md",
  "docs/CONTRIBUTING.md",
] as const;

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

function encodePath(value: string): string {
  return value
    .split("/")
    .filter((segment) => segment !== "" && segment !== "." && segment !== "..")
    .map(encodeURIComponent)
    .join("/");
}

function isValidBranch(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 250 &&
    !value.includes("..") &&
    !/[\s~^:?*[\]\\]/.test(value)
  );
}

export async function GET(request: Request) {
  const limit = checkRateLimit(
    `repository:${getClientKey(request)}`,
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

  if (!isValidSegment(owner) || !isValidSegment(repo)) {
    return noStoreJson(
      { error: "A valid repository owner and name are required." },
      400,
      rateLimitHeaders(limit, RATE_LIMIT.limit),
    );
  }

  const repositoryName = `${owner}/${repo}`;
  const repositoryUrl = githubRepoUrl(repositoryName);
  if (!repositoryUrl) {
    return noStoreJson({ error: "A valid repository owner and name are required." }, 400);
  }

  try {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const response = await fetchWithTimeout(apiUrl, {
      headers: getGitHubHeaders(),
      next: { revalidate: 3600 },
    });

    if (response.status === 404) {
      return noStoreJson(
        { error: "Repository not found or no longer publicly accessible." },
        404,
        rateLimitHeaders(limit, RATE_LIMIT.limit),
      );
    }

    if (response.status === 403 || response.status === 429) {
      return noStoreJson(
        { error: "GitHub rate-limited this request. Try again later." },
        429,
        rateLimitHeaders(limit, RATE_LIMIT.limit),
      );
    }

    if (!response.ok) {
      return noStoreJson(
        { error: "Unable to load repository health information." },
        502,
        rateLimitHeaders(limit, RATE_LIMIT.limit),
      );
    }

    const data = (await response.json()) as GitHubRepository;
    if (
      !data ||
      typeof data !== "object" ||
      !Number.isFinite(data.stargazers_count) ||
      !Number.isFinite(data.forks_count) ||
      !Number.isFinite(data.open_issues_count) ||
      !isValidBranch(data.default_branch)
    ) {
      return noStoreJson({ error: "GitHub returned incomplete repository data." }, 502);
    }

    const pushedTimestamp = data.pushed_at ? Date.parse(data.pushed_at) : NaN;
    const pushedDaysAgo = Number.isFinite(pushedTimestamp)
      ? Math.max(0, Math.floor((Date.now() - pushedTimestamp) / 86_400_000))
      : null;

    const encodedBranch = encodePath(data.default_branch);
    const rawBase = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodedBranch}`;

    const guideChecks = await Promise.all(
      CONTRIBUTING_PATHS.map(async (path) => {
        try {
          const res = await fetchWithTimeout(
            `${rawBase}/${path}`,
            {
              method: "HEAD",
              redirect: "manual",
              next: { revalidate: 3600 },
            },
            5_000,
          );
          return {
            path,
            exists: res.status === 200,
            checked: res.status === 200 || res.status === 404,
          };
        } catch {
          return { path, exists: false, checked: false };
        }
      }),
    );

    const contributionGuides = guideChecks
      .filter((check) => check.exists)
      .map((check) => ({
        path: check.path,
        url: `${repositoryUrl}/blob/${encodedBranch}/${check.path}`,
      }));

    return noStoreJson(
      {
        repository: {
          fullName: repositoryName,
          url: repositoryUrl,
          description: typeof data.description === "string" ? data.description.slice(0, 1_000) : null,
          stars: Math.max(0, Math.floor(data.stargazers_count)),
          forks: Math.max(0, Math.floor(data.forks_count)),
          openItems: Math.max(0, Math.floor(data.open_issues_count)),
          pushedAt: typeof data.pushed_at === "string" ? data.pushed_at : null,
          pushedDaysAgo,
          updatedAt: typeof data.updated_at === "string" ? data.updated_at : new Date(0).toISOString(),
          archived: Boolean(data.archived),
          disabled: Boolean(data.disabled),
          defaultBranch: data.default_branch,
          license: typeof data.license?.spdx_id === "string" ? data.license.spdx_id.slice(0, 40) : null,
        },
        contributionGuides,
        contributionGuidesChecked: guideChecks.every((check) => check.checked),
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
