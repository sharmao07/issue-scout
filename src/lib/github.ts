export const GITHUB_HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "issue-scout",
} as const;

/** How long a single upstream GitHub request may take before we abort it. */
export const GITHUB_TIMEOUT_MS = 8_000;

/**
 * Server-only GitHub headers. Supports an optional GITHUB_TOKEN to raise the
 * rate limit (5,000 req/hr instead of 60 req/hr). Never expose this to clients.
 */
export function getGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = { ...GITHUB_HEADERS };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function fetchWithTimeout(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = GITHUB_TIMEOUT_MS,
): Promise<Response> {
  return fetch(input, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}

export function isValidSegment(value: string): boolean {
  return (
    /^[A-Za-z0-9_.-]{1,100}$/.test(value) &&
    value !== "." &&
    value !== ".." &&
    !value.includes("..")
  );
}

export function parsePositiveInt(value: string | null): number | null {
  if (!value || !/^[1-9]\d*$/.test(value)) return null;
  const num = Number(value);
  return Number.isSafeInteger(num) ? num : null;
}

/** True only for https://github.com/... URLs without credentials or odd ports. */
export function isAllowedGitHubUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2_048) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "github.com" &&
      url.port === "" &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

/** Parses `https://api.github.com/repos/<owner>/<repo>` into `owner/repo`. */
export function parseGitHubRepoFromApiUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  const match = value.match(/^https:\/\/api\.github\.com\/repos\/([^/]+)\/([^/]+)\/?$/);
  if (!match) return null;
  const [, owner, repo] = match;
  if (!isValidSegment(owner) || !isValidSegment(repo)) return null;
  return `${owner}/${repo}`;
}

export function githubRepoUrl(repository: string): string | null {
  const [owner, repo, ...extra] = repository.split("/");
  if (!owner || !repo || extra.length > 0) return null;
  if (!isValidSegment(owner) || !isValidSegment(repo)) return null;
  return `https://github.com/${owner}/${repo}`;
}

export function githubIssueUrl(repository: string, issueNumber: number): string | null {
  if (!Number.isSafeInteger(issueNumber) || issueNumber < 1) return null;
  const repoUrl = githubRepoUrl(repository);
  return repoUrl ? `${repoUrl}/issues/${issueNumber}` : null;
}
