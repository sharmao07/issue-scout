"use client";

import { CHECKLIST_STEPS } from "@/hooks/useContributionProgress";
import type { ContributionStatus } from "@/types/contribution";

type Props = {
  checkedSteps: boolean[];
  completedSteps: number;
  completionPercent: number;
  status: ContributionStatus;
  notes: string;
  pullRequestUrl: string;
  validPullRequestUrl: string | null;
  onToggleStep: (index: number) => void;
  onResetChecklist: () => void;
  onStatusChange: (status: ContributionStatus) => void;
  onNotesChange: (notes: string) => void;
  onPullRequestUrlChange: (url: string) => void;
};

const STATUS_OPTIONS: Array<{ value: ContributionStatus; label: string }> = [
  { value: "not-started", label: "Not started" },
  { value: "investigating", label: "Investigating" },
  { value: "working", label: "Working on it" },
  { value: "pr-opened", label: "PR opened" },
  { value: "completed", label: "Completed" },
];

export default function ChecklistSection({
  checkedSteps,
  completedSteps,
  completionPercent,
  status,
  notes,
  pullRequestUrl,
  validPullRequestUrl,
  onToggleStep,
  onResetChecklist,
  onStatusChange,
  onNotesChange,
  onPullRequestUrlChange,
}: Props) {
  return (
    <section className="dossier-section">
      <div className="dossier-section-head">
        <div className="dossier-section-title">
          <span className="section-step" aria-hidden="true">D</span>
          <div>
            <h4>Contribution tracker</h4>
            <p className="details-muted">{completedSteps} of {CHECKLIST_STEPS.length} steps completed · saved in this browser</p>
          </div>
        </div>
        <button type="button" onClick={onResetChecklist} className="text-action">Reset checklist</button>
      </div>

      <div className="details-surface tracker">
        <div className="tracker-progress">
          <div className="tracker-progress-head">
            <span className="mono-label">Progress</span>
            <strong>{completionPercent}%</strong>
          </div>
          <div className="details-progress" role="progressbar" aria-valuenow={completionPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Contribution checklist progress">
            <span style={{ width: `${completionPercent}%` }} />
          </div>
        </div>

        <div className="tracker-steps">
          {CHECKLIST_STEPS.map((step, index) => (
            <label key={step} className={`check-step${checkedSteps[index] ? " is-done" : ""}`}>
              <input
                type="checkbox"
                checked={checkedSteps[index] ?? false}
                onChange={() => onToggleStep(index)}
              />
              <span className="check-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
              </span>
              <span className="check-text">{step}</span>
            </label>
          ))}
        </div>

        <div className="tracker-fields">
          <div className="field-group">
            <span className="field-label">Your status</span>
            <div className="status-pills" role="group" aria-label="Contribution status">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={status === option.value}
                  onClick={() => onStatusChange(option.value)}
                  className={`status-pill status-${option.value}${status === option.value ? " is-active" : ""}`}
                >
                  <span className="status-dot" aria-hidden="true" />
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="pull-request-url" className="field-label">Pull request URL</label>
            <input
              id="pull-request-url"
              type="url"
              value={pullRequestUrl}
              onChange={(e) => onPullRequestUrlChange(e.target.value)}
              placeholder="https://github.com/owner/repo/pull/123"
              className="details-form-control"
            />
            {validPullRequestUrl && (
              <a href={validPullRequestUrl} target="_blank" rel="noreferrer" className="field-link">
                Open your pull request
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
              </a>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="contribution-notes" className="field-label">Notes</label>
            <textarea
              id="contribution-notes"
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder="Things to check, files to explore, questions for the maintainers…"
              rows={4}
              className="details-form-control"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
