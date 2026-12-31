"use client";

import { useEffect, useRef, useState } from "react";
import type { ScoutIssue } from "@/types/issue";
import type { AvailabilityPayload } from "@/types/contribution";
import type { RepositoryPayload } from "@/types/repository";
import { calculateReadiness } from "@/lib/readiness";
import { useContributionProgress } from "@/hooks/useContributionProgress";
import { getGsocOrgForRepository } from "@/lib/gsoc";
import ReadinessSection from "./IssueDetails/ReadinessSection";
import RepoHealthSection from "./IssueDetails/RepoHealthSection";
import AvailabilitySection from "./IssueDetails/AvailabilitySection";
import ChecklistSection from "./IssueDetails/ChecklistSection";
import SignalsSection from "./IssueDetails/SignalsSection";
import type { RepoSignals } from "@/lib/repo-signals";

type Props = {
  issue: ScoutIssue;
  isSaved: boolean;
  onToggleSaved: () => void;
  onClose: () => void;
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export default function IssueDetails({
  issue,
  isSaved,
  onToggleSaved,
  onClose,
}: Props) {
  // 1. Repository Data
  const [repositoryData, setRepositoryData] = useState<RepositoryPayload | null>(null);
  const [repositoryLoading, setRepositoryLoading] = useState(true);
  const [repositoryError, setRepositoryError] = useState("");

  // 2. Live Availability Data
  const [availabilityData, setAvailabilityData] = useState<AvailabilityPayload | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityError, setAvailabilityError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  // 3. Repo signals (merge rate, decision time, competing PRs)
  const [repoSignals, setRepoSignals] = useState<RepoSignals | null>(null);
  const [signalsLoading, setSignalsLoading] = useState(true);

  // 4. Contribution Progress Hook
  const checklist = useContributionProgress(issue.url);

  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Lock background scroll and focus the dialog on open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Fetch repository metadata
  useEffect(() => {
    const controller = new AbortController();
    async function loadRepository() {
      const [owner = "", repo = ""] = issue.repository.split("/");
      try {
        const params = new URLSearchParams({ owner, repo });
        const res = await fetch(`/api/repository?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        const result = await res.json();

        if (!res.ok || !("repository" in result)) {
          throw new Error(result.error ?? "Failed to load repository details.");
        }
        setRepositoryData(result);
        setRepositoryError("");
      } catch (err) {
        if (controller.signal.aborted) return;
        setRepositoryData(null);
        setRepositoryError(err instanceof Error ? err.message : "Error loading repository.");
      } finally {
        if (!controller.signal.aborted) setRepositoryLoading(false);
      }
    }

    loadRepository();
    return () => controller.abort();
  }, [issue.repository]);

  // Fetch repo signals (silent on failure; section just hides)
  useEffect(() => {
    const controller = new AbortController();
    async function loadSignals() {
      const [owner = "", repo = ""] = issue.repository.split("/");
      try {
        const params = new URLSearchParams({ owner, repo });
        const res = await fetch(`/api/repo-signals?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        const result = await res.json();
        if (!res.ok || !("signals" in result)) throw new Error("no signals");
        setRepoSignals(result.signals);
      } catch {
        if (!controller.signal.aborted) setRepoSignals(null);
      } finally {
        if (!controller.signal.aborted) setSignalsLoading(false);
      }
    }

    loadSignals();
    return () => controller.abort();
  }, [issue.repository]);

  // Fetch live issue status
  useEffect(() => {
    const controller = new AbortController();
    async function loadAvailability() {
      const [owner = "", repo = ""] = issue.repository.split("/");
      try {
        const params = new URLSearchParams({
          owner,
          repo,
          issue_number: String(issue.number),
        });
        const res = await fetch(`/api/issue-availability?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const result = await res.json();

        if (!res.ok || !("issue" in result)) {
          throw new Error(result.error ?? "Failed to check issue status.");
        }
        if (controller.signal.aborted) return;
        setAvailabilityData(result);
        setAvailabilityError("");
      } catch (err) {
        if (controller.signal.aborted) return;
        setAvailabilityData(null);
        setAvailabilityError(err instanceof Error ? err.message : "Error checking availability.");
      } finally {
        if (!controller.signal.aborted) setAvailabilityLoading(false);
      }
    }

    loadAvailability();
    return () => controller.abort();
  }, [issue.repository, issue.number, refreshCount]);

  const readiness =
    repositoryData?.contributionGuidesChecked
      ? calculateReadiness(issue, repositoryData)
      : null;

  const owner = issue.repository.split("/")[0] ?? issue.repository;
  const monogram = owner.slice(0, 1).toUpperCase() || "?";
  const tone = hashString(issue.repository) % 6;
  const level = issue.level && issue.level !== "unspecified" ? issue.level : "";
  const gsocOrg = getGsocOrgForRepository(issue.repository);

  return (
    <div
      className="issue-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-preview-title"
        className="details-dialog"
      >
        <header className="dossier-head">
          <div className="dossier-topline">
            <span className={`issue-state${issue.state === "closed" ? " is-closed" : ""}`}>
              <span className="state-dot" aria-hidden="true" />
              {issue.state}
            </span>
            <span className="dossier-topline-spacer" />
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="icon-button"
              aria-label="Close dialog"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div className="dossier-repo-row">
            <span className={`repo-monogram mono-tone-${tone}`} aria-hidden="true">
              {monogram}
            </span>
            <a href={issue.repositoryUrl} target="_blank" rel="noreferrer" className="dossier-repo-link">
              {issue.repository}
            </a>
            <span className="issue-number">#{issue.number}</span>
            {gsocOrg && (
              <span className="gsoc-org-badge" title="Mentored in GSoC 2026">
                <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true">
                  <path d="M12 2.6 14.4 9l6.7.3-5.2 4.2 1.8 6.4L12 16.3 6.3 19.9l1.8-6.4L2.9 9.3 9.6 9 12 2.6Z" />
                </svg>
                GSoC
              </span>
            )}
            <span className="dossier-byline">
              @{issue.author} · {formatDateTime(issue.createdAt)}
            </span>
          </div>

          <h2 id="issue-preview-title" className="details-title">
            {issue.title}
          </h2>

          <div className="dossier-tags">
            {issue.labels.map((item, index) => (
              <span key={item.name} className="issue-tag">
                <span className={`tag-dot tag-tone-${index % 4}`} aria-hidden="true" />
                {item.name}
              </span>
            ))}
            {level && (
              <span className={`level-pill level-${level}`}>
                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 18v-4M12 18V9M19 18V5" />
                </svg>
                {level}
              </span>
            )}
          </div>

          <div className="details-actions">
            <button
              type="button"
              onClick={onToggleSaved}
              className={`dossier-btn dossier-btn-primary${isSaved ? " is-saved" : ""}`}
              aria-pressed={isSaved}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-3.7L6 21V4.8Z" />
              </svg>
              {isSaved ? "Saved" : "Save"}
            </button>
            <a
              href={issue.url}
              target="_blank"
              rel="noreferrer"
              className="dossier-btn"
            >
              Open on GitHub
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
              </svg>
            </a>
          </div>
        </header>

        <div className="details-body">
          {/* Issue Description */}
          <section className="dossier-card dossier-brief">
            <div className="dossier-card-caption">
              <span className="mono-label">Description</span>
            </div>
            <div className="details-description">
              <p>{issue.body?.trim() || "No description provided."}</p>
            </div>
          </section>

          {/* Detailed Sections */}
          <div className="details-content">
            <AvailabilitySection
              loading={availabilityLoading}
              error={availabilityError}
              data={availabilityData}
              originalTitle={issue.title}
              onRefresh={() => {
                setAvailabilityLoading(true);
                setAvailabilityError("");
                setAvailabilityData(null);
                setRefreshCount((c) => c + 1);
              }}
            />

            <ReadinessSection
              loading={repositoryLoading}
              error={repositoryError}
              signals={readiness?.signals ?? null}
              totalScore={readiness?.totalScore ?? null}
              scoreLabel={readiness?.label ?? ""}
            />

            <SignalsSection
              loading={signalsLoading}
              signals={repoSignals}
              issueNumber={issue.number}
            />

            <RepoHealthSection
              loading={repositoryLoading}
              error={repositoryError}
              data={repositoryData}
              issueRepoUrl={issue.repositoryUrl}
            />

            <ChecklistSection
              checkedSteps={checklist.checkedSteps}
              completedSteps={checklist.completedSteps}
              completionPercent={checklist.completionPercent}
              status={checklist.status}
              notes={checklist.notes}
              pullRequestUrl={checklist.pullRequestUrl}
              validPullRequestUrl={checklist.validPullRequestUrl}
              onToggleStep={checklist.toggleStep}
              onResetChecklist={checklist.resetChecklist}
              onStatusChange={checklist.setStatus}
              onNotesChange={checklist.setNotes}
              onPullRequestUrlChange={checklist.setPullRequestUrl}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
