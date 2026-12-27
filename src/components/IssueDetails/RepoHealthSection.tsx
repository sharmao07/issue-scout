"use client";

import type { RepositoryPayload } from "@/types/repository";

type Props = {
  loading: boolean;
  error?: string;
  data: RepositoryPayload | null;
  issueRepoUrl: string;
};

function formatDate(value: string | null): string {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleDateString();
}

export default function RepoHealthSection({ loading, error, data, issueRepoUrl }: Props) {
  return (
    <section className="dossier-section">
      <div className="dossier-section-head">
        <div className="dossier-section-title">
          <span className="section-step" aria-hidden="true">C</span>
          <div>
            <h4>Repository health</h4>
            <p className="details-muted">Activity, maintenance signals, and docs at a glance.</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="details-surface loading-row">
          <span className="spinner" aria-hidden="true" />
          Loading repository info…
        </div>
      ) : data ? (
        <div className="details-surface">
          {data.repository.description && (
            <p className="repo-description">{data.repository.description}</p>
          )}

          <div className="repo-stat-grid">
            <div className="repo-stat">
              <span className="repo-stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3.2Z" /></svg>
              </span>
              <span className="repo-stat-label">Stars</span>
              <b className="repo-stat-value">{data.repository.stars.toLocaleString()}</b>
            </div>
            <div className="repo-stat">
              <span className="repo-stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="5" r="2.2" /><circle cx="18" cy="5" r="2.2" /><circle cx="12" cy="19" r="2.2" /><path d="M6 7.2v1.6a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7.2M12 11.8v5" /></svg>
              </span>
              <span className="repo-stat-label">Forks</span>
              <b className="repo-stat-value">{data.repository.forks.toLocaleString()}</b>
            </div>
            <div className="repo-stat">
              <span className="repo-stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.6" /><path d="M12 7.5V12l3 2" /></svg>
              </span>
              <span className="repo-stat-label">Open issues</span>
              <b className="repo-stat-value">{data.repository.openItems.toLocaleString()}</b>
            </div>
            <div className="repo-stat">
              <span className="repo-stat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h10M4 12h16M4 17h7" /><path d="m17 5 3 2-3 2" /></svg>
              </span>
              <span className="repo-stat-label">Last push</span>
              <b className="repo-stat-value repo-stat-value-small">{formatDate(data.repository.pushedAt)}</b>
            </div>
          </div>

          <div className="repo-meta-row">
            <span><span className="signal-label">License</span> {data.repository.license || "None"}</span>
            <span><span className="signal-label">Default branch</span> {data.repository.defaultBranch}</span>
          </div>

          {(data.repository.archived || data.repository.disabled) && (
            <p className="inline-notice">
              Note: This repository is {data.repository.archived ? "archived" : "disabled"}.
            </p>
          )}

          <div className="repo-guides">
            <span className="mono-label">Contribution guides</span>
            {data.contributionGuides.length > 0 ? (
              <ul>
                {data.contributionGuides.map((guide) => (
                  <li key={guide.path}>
                    <a href={guide.url} target="_blank" rel="noreferrer" className="guide-link">
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" /><path d="M14 3.5v4h4M8.5 12h7M8.5 16h5" /></svg>
                      {guide.path}
                    </a>
                  </li>
                ))}
              </ul>
            ) : <p className="details-muted">No contribution guide found.</p>}
          </div>

          <div className="repo-links">
            <a href={`${data.repository.url}/blob/${encodeURIComponent(data.repository.defaultBranch)}/README.md`} target="_blank" rel="noreferrer" className="secondary-button">
              Read the README
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
            </a>
            <a href={issueRepoUrl} target="_blank" rel="noreferrer" className="secondary-button">
              Open repository
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
            </a>
          </div>
        </div>
      ) : (
        <p className="details-muted details-surface-empty">{error || "Repository info unavailable."}</p>
      )}
    </section>
  );
}
