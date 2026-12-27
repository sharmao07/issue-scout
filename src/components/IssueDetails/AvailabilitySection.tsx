"use client";

import type { AvailabilityPayload } from "@/types/contribution";

type Props = {
  loading: boolean;
  error?: string;
  data: AvailabilityPayload | null;
  originalTitle: string;
  onRefresh: () => void;
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
}

export default function AvailabilitySection({ loading, error, data, originalTitle, onRefresh }: Props) {
  return (
    <section className="dossier-section" aria-live="polite">
      <div className="dossier-section-head">
        <div className="dossier-section-title">
          <span className="section-step" aria-hidden="true">A</span>
          <div>
            <h4>Live GitHub status</h4>
            <p className="details-muted">A fresh check of the issue’s current state.</p>
          </div>
        </div>
        <button type="button" onClick={onRefresh} disabled={loading} className="secondary-button">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5" />
          </svg>
          {loading ? "Checking…" : "Refresh"}
        </button>
      </div>

      {loading && (
        <div className="details-surface loading-row">
          <span className="spinner" aria-hidden="true" />
          Checking GitHub status…
        </div>
      )}
      {error && <p className="inline-error">Error: {error}</p>}

      {data && !loading && (
        <div className="details-surface">
          <div className="signal-grid">
            <div className="signal-tile">
              <span className="signal-label">Current state</span>
              <span className={`signal-value signal-state${data.issue.state === "closed" ? " is-closed" : ""}`}>
                <span className="state-dot" aria-hidden="true" />
                {data.issue.state}{data.issue.locked ? " · locked" : ""}
              </span>
            </div>
            <div className="signal-tile">
              <span className="signal-label">Comments</span>
              <span className="signal-value">{data.issue.commentCount}</span>
            </div>
            <div className="signal-tile signal-tile-wide">
              <span className="signal-label">Assignees</span>
              <span className="signal-value signal-assignees">
                {data.issue.assignees.length > 0
                  ? data.issue.assignees.map((a) => (
                      <a key={a.login} href={a.url} target="_blank" rel="noreferrer" className="assignee-chip">
                        @{a.login}
                      </a>
                    ))
                  : <span className="details-muted">None yet</span>}
              </span>
            </div>
          </div>

          {data.issue.title !== originalTitle && (
            <p className="inline-notice">
              The title has changed on GitHub: <b>{data.issue.title}</b>
            </p>
          )}

          <p className="signal-footnote">
            Updated {formatDateTime(data.issue.updatedAt)}
            {data.issue.state === "closed" && ` · Closed ${data.issue.closedAt ? formatDateTime(data.issue.closedAt) : "at an unknown time"}`}
          </p>

          <div className="timeline-block">
            <div className="timeline-head">
              <span className="mono-label">Recent comments</span>
              {data.issue.commentCount > data.recentComments.length && (
                <span className="details-muted">Latest {data.recentComments.length} of {data.issue.commentCount}</span>
              )}
            </div>
            {!data.recentCommentsAvailable ? (
              <p className="details-muted">Comments could not be retrieved.</p>
            ) : data.recentComments.length === 0 ? (
              <p className="details-muted">No public comments yet — a clean slate to introduce yourself.</p>
            ) : (
              <div className="timeline">
                {data.recentComments.map((comment) => (
                  <article key={comment.id} className="timeline-item">
                    <span className="timeline-avatar" aria-hidden="true">
                      {(comment.author || "?").slice(0, 1).toUpperCase()}
                    </span>
                    <div className="timeline-body">
                      <div className="timeline-meta">
                        <a href={comment.url} target="_blank" rel="noreferrer" className="timeline-author">@{comment.author}</a>
                        <span>{formatDateTime(comment.createdAt)}</span>
                      </div>
                      <p>
                        {comment.body?.trim() ? comment.body.slice(0, 200) : "Empty"}
                        {(comment.body?.length ?? 0) > 200 ? "…" : ""}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
