"use client";

import type { ScoutIssue } from "@/types/issue";
import { getGsocOrgForRepository } from "@/lib/gsoc";
import {
  formatDecisionTime,
  mergeRateTone,
  type RepoSignals,
} from "@/lib/repo-signals";

type Props = {
  issue: ScoutIssue;
  isSaved: boolean;
  onSelect: (issue: ScoutIssue) => void;
  onToggleSaved: (issue: ScoutIssue) => void;
  signals?: RepoSignals;
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export default function IssueCard({ issue, isSaved, onSelect, onToggleSaved, signals }: Props) {
  const competing = signals?.competingPrs[String(issue.number)] ?? 0;
  const updatedDate = formatDate(issue.updatedAt);
  const level = issue.level && issue.level !== "unspecified" ? issue.level : "";
  const owner = issue.repository.split("/")[0] ?? issue.repository;
  const tone = hashString(issue.repository) % 6;
  const monogram = owner.slice(0, 1).toUpperCase() || "?";
  const visibleLabels = issue.labels.slice(0, 3);
  const gsocOrg = getGsocOrgForRepository(issue.repository);

  return (
    <article className={`issue-card${level ? ` edge-${level}` : ""}`}>
      <div className="issue-card-head">
        <div className="issue-repo">
          <span className={`repo-monogram mono-tone-${tone}`} aria-hidden="true">
            {monogram}
          </span>
          <a href={issue.repositoryUrl} target="_blank" rel="noreferrer" className="repo-name">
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
        </div>

        <span className={`issue-state${issue.state === "closed" ? " is-closed" : ""}`}>
          <span className="state-dot" aria-hidden="true" />
          {issue.state}
        </span>
      </div>

      <a href={issue.url} target="_blank" rel="noreferrer" className="issue-title">
        {issue.title}
      </a>

      <div className="issue-tags" aria-label="Issue labels and estimated difficulty">
        {visibleLabels.map((item, index) => (
          <span key={item.name} className="issue-tag">
            <span className={`tag-dot tag-tone-${index % 4}`} aria-hidden="true" />
            {item.name}
          </span>
        ))}
        {issue.labels.length > 3 && (
          <span className="issue-tag issue-tag-more">+{issue.labels.length - 3}</span>
        )}
        {level && (
          <span className={`level-pill level-${level}`}>
            <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 18v-4M12 18V9M19 18V5" />
            </svg>
            {level}
          </span>
        )}
      </div>

      <div className="issue-card-footer">
        <div className="issue-card-meta">
          <span className="issue-comments" title={`${issue.comments} comments`}>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 15a2 2 0 0 1-2 2H8l-4 3.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9Z" />
            </svg>
            {issue.comments}
          </span>
          {updatedDate && (
            <>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className="issue-updated">{updatedDate}</span>
            </>
          )}
          {signals?.mergeRate !== null && signals?.mergeRate !== undefined && (
            <span
              className={`signal-badge signal-${mergeRateTone(signals.mergeRate)}`}
              title={`${signals.mergedCount} of the last ${signals.closedSampleSize} closed PRs in ${issue.repository} were merged${
                signals.medianDecisionDays !== null
                  ? `; median decision time ${formatDecisionTime(signals.medianDecisionDays)}`
                  : ""
              }`}
            >
              {signals.mergeRate}% merged
              {signals.medianDecisionDays !== null &&
                ` · ${formatDecisionTime(signals.medianDecisionDays)}`}
            </span>
          )}
          {competing > 0 && (
            <span
              className="signal-badge signal-competing"
              title={`${competing} open PR${competing === 1 ? "" : "s"} already reference${competing === 1 ? "s" : ""} this issue`}
            >
              {competing} open PR{competing === 1 ? "" : "s"} on this
            </span>
          )}
        </div>

        <div className="issue-card-actions">
          <button
            type="button"
            onClick={() => onToggleSaved(issue)}
            className={`card-action card-action-save${isSaved ? " is-saved" : ""}`}
            aria-pressed={isSaved}
            aria-label={isSaved ? "Remove saved issue" : "Save issue"}
          >
            <svg viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-3.7L6 21V4.8Z" />
            </svg>
            <span>{isSaved ? "Saved" : "Save"}</span>
          </button>
          <button type="button" onClick={() => onSelect(issue)} className="card-action card-action-details">
            Details
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
          <a
            href={issue.url}
            target="_blank"
            rel="noreferrer"
            className="card-icon-link"
            aria-label={`Open ${issue.repository} issue #${issue.number} on GitHub`}
            title="Open on GitHub"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
            </svg>
          </a>
        </div>
      </div>
    </article>
  );
}
