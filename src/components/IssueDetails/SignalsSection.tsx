"use client";

import { formatDecisionTime, type RepoSignals } from "@/lib/repo-signals";

type Props = {
  loading: boolean;
  signals: RepoSignals | null;
  issueNumber: number;
};

/**
 * "Will they merge me?" — merge rate and decision speed from the repo's
 * recent PR history, plus a warning when open PRs already reference
 * this issue. Silent when signals could not be loaded.
 */
export default function SignalsSection({ loading, signals, issueNumber }: Props) {
  if (!loading && !signals) return null;

  const competing = signals?.competingPrs[String(issueNumber)] ?? 0;

  return (
    <section className="dossier-section">
      <div className="dossier-section-head">
        <div className="dossier-section-title">
          <span className="section-step" aria-hidden="true">C</span>
          <div>
            <h4>Will they merge you?</h4>
          </div>
        </div>
      </div>

      {loading || !signals ? (
        <div className="details-surface loading-row">
          <span className="spinner" aria-hidden="true" />
          Checking recent pull requests…
        </div>
      ) : (
        <div className="details-surface">
          <div className="repo-stat-grid">
            <div className="repo-stat">
              <span className="repo-stat-label">PR merge rate</span>
              <b className="repo-stat-value">
                {signals.mergeRate === null ? "No data" : `${signals.mergeRate}%`}
              </b>
              {signals.closedSampleSize > 0 && (
                <span className="repo-stat-note">
                  {signals.mergedCount} of last {signals.closedSampleSize} closed PRs
                </span>
              )}
            </div>
            <div className="repo-stat">
              <span className="repo-stat-label">Median decision</span>
              <b className="repo-stat-value">
                {signals.medianDecisionDays === null
                  ? "No data"
                  : formatDecisionTime(signals.medianDecisionDays)}
              </b>
              <span className="repo-stat-note">open to merged/closed</span>
            </div>
            <div className="repo-stat">
              <span className="repo-stat-label">Competition</span>
              <b className="repo-stat-value">
                {competing === 0
                  ? "Clear"
                  : `${competing} open PR${competing === 1 ? "" : "s"}`}
              </b>
              <span className="repo-stat-note">
                {competing === 0
                  ? `none of ${signals.openPrsScanned} recent open PRs mention this issue`
                  : "already reference this issue — check before starting"}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
