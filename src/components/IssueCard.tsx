"use client";

import type { CSSProperties } from "react";
import type { ScoutIssue } from "@/types/issue";

type Props = {
  issue: ScoutIssue;
  isSaved: boolean;
  onSelect: (issue: ScoutIssue) => void;
  onToggleSaved: (issue: ScoutIssue) => void;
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

function labelColor(color: string): string | undefined {
  const clean = color.replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean}` : undefined;
}

export default function IssueCard({ issue, isSaved, onSelect, onToggleSaved }: Props) {
  const updatedDate = formatDate(issue.updatedAt);
  const level = issue.level && issue.level !== "unspecified" ? issue.level : "";
  const owner = issue.repository.split("/")[0] ?? issue.repository;
  const hue = hashString(issue.repository) % 360;
  const monogram = owner.slice(0, 1).toUpperCase() || "?";

  return (
    <article className={`issue-card${level ? ` edge-${level}` : ""}`}>
      <div className="issue-card-head">
        <div className="issue-repo">
          <span
            className="repo-monogram"
            style={{ "--mono-hue": hue } as CSSProperties}
            aria-hidden="true"
          >
            {monogram}
          </span>
          <a href={issue.repositoryUrl} target="_blank" rel="noreferrer" className="repo-name">
            {issue.repository}
          </a>
          <span className="issue-number">#{issue.number}</span>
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
        {issue.labels.slice(0, 4).map((item) => {
          const color = labelColor(item.color);
          return (
            <span
              key={item.name}
              className="issue-tag"
              style={color ? ({ "--tag-color": color } as CSSProperties) : undefined}
            >
              <span className="tag-dot" aria-hidden="true" />
              {item.name}
            </span>
          );
        })}
        {issue.labels.length > 4 && (
          <span className="issue-tag issue-tag-more">+{issue.labels.length - 4}</span>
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
          <span className="issue-author">@{issue.author}</span>
          <span className="meta-sep" aria-hidden="true">·</span>
          <span className="issue-comments" title={`${issue.comments} comments`}>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 15a2 2 0 0 1-2 2H8l-4 3.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9Z" />
            </svg>
            {issue.comments}
          </span>
          {updatedDate && (
            <>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className="issue-updated">Updated {updatedDate}</span>
            </>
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
