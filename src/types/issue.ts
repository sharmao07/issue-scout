export type SkillLevel =
  | "beginner"
  | "intermediate"
  | "advanced"
  | "unspecified";

export type LevelFilter = "all" | SkillLevel;

export type IssueAgeFilter =
  | "any"
  | "12h"
  | "1d"
  | "2d"
  | "4d"
  | "6d"
  | "1w"
  | "2w"
  | "1m"
  | "2m"
  | "older";

export type IssueStatusFilter = "open" | "closed" | "all";

export type IssueLabel = {
  name: string;
  color: string;
};

export type ScoutIssue = {
  id: number;
  number: number;
  title: string;
  url: string;
  repository: string;
  repositoryUrl: string;
  author: string;
  body: string | null;
  labels: IssueLabel[];
  comments: number;
  createdAt: string;
  updatedAt: string;
  state: "open" | "closed";
  level: SkillLevel;
  /** GitHub logins assigned to the issue; non-empty means already claimed. */
  assignees?: string[];
};

import { isAllowedGitHubUrl } from "@/lib/github";

const MAX_BODY_LENGTH = 200_000;
const MAX_LABELS = 100;
const MAX_URL_LENGTH = 2_048;

function isValidRepositoryName(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 201) return false;
  const parts = value.split("/");
  if (parts.length !== 2) return false;
  return parts.every(
    (part) =>
      /^[A-Za-z0-9_.-]{1,100}$/.test(part) && part !== "." && part !== ".." && !part.includes(".."),
  );
}

function isValidIsoDate(value: unknown): value is string {
  return typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
}

export function isScoutIssue(value: unknown): value is ScoutIssue {
  if (typeof value !== "object" || value === null) return false;

  const issue = value as Partial<ScoutIssue>;
  return (
    typeof issue.id === "number" &&
    Number.isSafeInteger(issue.id) &&
    typeof issue.number === "number" &&
    Number.isSafeInteger(issue.number) &&
    issue.number > 0 &&
    typeof issue.title === "string" &&
    issue.title.length > 0 &&
    issue.title.length <= 500 &&
    isAllowedGitHubUrl(issue.url) &&
    typeof issue.url === "string" &&
    issue.url.length <= MAX_URL_LENGTH &&
    isValidRepositoryName(issue.repository) &&
    isAllowedGitHubUrl(issue.repositoryUrl) &&
    typeof issue.repositoryUrl === "string" &&
    issue.repositoryUrl.length <= MAX_URL_LENGTH &&
    typeof issue.author === "string" &&
    issue.author.length <= 100 &&
    (typeof issue.body === "string"
      ? issue.body.length <= MAX_BODY_LENGTH
      : issue.body === null) &&
    Array.isArray(issue.labels) &&
    issue.labels.length <= MAX_LABELS &&
    issue.labels.every(
      (l) =>
        typeof l?.name === "string" &&
        l.name.length <= 120 &&
        typeof l?.color === "string" &&
        l.color.length <= 32,
    ) &&
    typeof issue.comments === "number" &&
    Number.isInteger(issue.comments) &&
    issue.comments >= 0 &&
    isValidIsoDate(issue.createdAt) &&
    isValidIsoDate(issue.updatedAt) &&
    (issue.state === "open" || issue.state === "closed") &&
    ["beginner", "intermediate", "advanced", "unspecified"].includes(
      issue.level ?? "",
    ) &&
    (issue.assignees === undefined ||
      (Array.isArray(issue.assignees) &&
        issue.assignees.length <= 20 &&
        issue.assignees.every((a) => typeof a === "string" && a.length <= 100)))
  );
}

// Re-export domain types for convenience
export type {
  ContributionStatus,
  SavedContributionProgress,
  AvailabilityComment,
  AvailabilityPayload,
} from "./contribution";

export type {
  ContributionGuide,
  RepositoryPayload,
} from "./repository";

export type {
  ReadinessSignal,
  ReadinessResult,
} from "./readiness";
