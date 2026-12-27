"use client";

import type { FormEvent, ReactNode } from "react";
import type { IssueAgeFilter, IssueStatusFilter, LevelFilter } from "@/types/issue";

const LANGUAGES = [
  "Python", "TypeScript", "JavaScript", "Java", "C", "C++", "C#", "Go", "Rust",
  "Swift", "Kotlin", "PHP", "Ruby", "Dart", "Elixir", "Erlang", "Haskell", "Julia",
  "Lua", "MATLAB", "Perl", "PowerShell", "R", "Scala", "Shell", "SQL", "HTML",
  "CSS", "Objective-C", "Clojure", "F#", "OCaml", "Fortran", "Assembly",
];

type Props = {
  query: string;
  setQuery: (val: string) => void;
  language: string;
  setLanguage: (val: string) => void;
  label: string;
  setLabel: (val: string) => void;
  level: LevelFilter;
  setLevel: (val: LevelFilter) => void;
  age: IssueAgeFilter;
  setAge: (val: IssueAgeFilter) => void;
  status: IssueStatusFilter;
  setStatus: (val: IssueStatusFilter) => void;
  loading: boolean;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onCopyLink: () => void;
  onReset: () => void;
  onPreset?: (preset: { query?: string; language?: string; label?: string; level?: LevelFilter }) => void;
  copyLinkMessage: string;
  shareUrl: string;
};

type Preset = {
  title: string;
  detail: string;
  query?: string;
  language?: string;
  label?: string;
  level?: LevelFilter;
  tone: "green" | "amber" | "blue" | "coral";
  icon: ReactNode;
};

const QUICK_PRESETS: Preset[] = [
  {
    title: "First PR",
    detail: "Python · good first issue",
    language: "Python",
    label: "good first issue",
    level: "beginner",
    tone: "green",
    icon: (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21V9" /><path d="M12 9C12 5 9.5 3 5.5 3 5.5 7 8 9 12 9Z" /><path d="M12 13c0-3.4 2.2-5.5 6-5.5 0 3.8-2.3 5.5-6 5.5Z" />
      </svg>
    ),
  },
  {
    title: "Bug hunt",
    detail: "TypeScript · bug label",
    language: "TypeScript",
    label: "bug",
    tone: "amber",
    icon: (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="7.5" y="8" width="9" height="11" rx="4.5" /><path d="M9 5.5 10.5 8M15 5.5 13.5 8M4 11h3.5M16.5 11H20M4 16h3.5M16.5 16H20M12 8v11" />
      </svg>
    ),
  },
  {
    title: "Systems",
    detail: "Rust · help wanted",
    language: "Rust",
    label: "help wanted",
    tone: "blue",
    icon: (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" />
      </svg>
    ),
  },
  {
    title: "Write docs",
    detail: "Documentation label",
    label: "documentation",
    tone: "coral",
    icon: (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" /><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" /><path d="M8.5 7.5h7M8.5 11h5" />
      </svg>
    ),
  },
];

export default function SearchForm({
  query,
  setQuery,
  language,
  setLanguage,
  label,
  setLabel,
  level,
  setLevel,
  age,
  setAge,
  status,
  setStatus,
  loading,
  onSubmit,
  onCopyLink,
  onReset,
  onPreset,
  copyLinkMessage,
  shareUrl,
}: Props) {
  const activeFilterCount =
    (language ? 1 : 0) +
    (label ? 1 : 0) +
    (level !== "all" ? 1 : 0) +
    (age !== "any" ? 1 : 0) +
    (status !== "open" ? 1 : 0);

  return (
    <form onSubmit={onSubmit} className="search-form">
      <div className="search-main">
        <span className="search-symbol" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="10.8" cy="10.8" r="6.6" />
            <path d="m16 16 4.2 4.2" />
          </svg>
        </span>
        <div className="search-field">
          <label htmlFor="query" className="search-field-label">Search live GitHub issues</label>
          <input
            id="query"
            name="q"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try “good first issue”, React, or accessibility…"
            aria-label="Search GitHub issues"
          />
        </div>
        {!query && (
          <kbd className="search-kbd" aria-hidden="true">/</kbd>
        )}
        {query && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => setQuery("")}
            aria-label="Clear search query"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
        <button type="submit" disabled={loading} className="primary-button">
          {loading ? (
            <>
              <span className="loading-dots" aria-hidden="true"><span /><span /><span /></span>
              Searching
            </>
          ) : (
            <>
              Search issues
              <span className="primary-button-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </>
          )}
        </button>
      </div>

      {onPreset && (
        <div className="preset-block">
          <div className="preset-head">
            <span className="mono-label">Start from a trailhead</span>
            <span className="preset-hint">One click fills the filters and runs the search</span>
          </div>
          <div className="preset-grid" aria-label="Quick searches">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                disabled={loading}
                className={`preset-card tone-${preset.tone}`}
                onClick={() => onPreset(preset)}
              >
                <span className="preset-icon" aria-hidden="true">{preset.icon}</span>
                <span className="preset-copy">
                  <span className="preset-title">{preset.title}</span>
                  <span className="preset-detail">{preset.detail}</span>
                </span>
                <svg className="preset-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="filter-block">
        <div className="filter-heading">
          <span className="mono-label">Refine the search</span>
          <span className="filter-heading-note">
            {activeFilterCount > 0 ? `${activeFilterCount} filter${activeFilterCount > 1 ? "s" : ""} active` : "all optional"}
          </span>
        </div>
        <div className="filter-grid">
          <div className="filter-field">
            <label htmlFor="language">
              <span className="filter-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" /></svg>
              </span>
              Language
            </label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={language ? "is-active" : undefined}
            >
              <option value="">Any language</option>
              {LANGUAGES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="label">
              <span className="filter-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" /><circle cx="7.8" cy="7.8" r="1.4" fill="currentColor" stroke="none" /></svg>
              </span>
              Issue label
            </label>
            <select
              id="label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className={label ? "is-active" : undefined}
            >
              <option value="">Any label</option>
              <option value="good first issue">Good first issue</option>
              <option value="help wanted">Help wanted</option>
              <option value="bug">Bug</option>
              <option value="documentation">Documentation</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="level">
              <span className="filter-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19h4v-5H4zM10 19h4V9h-4zM16 19h4V4h-4z" /></svg>
              </span>
              Estimated level
            </label>
            <select
              id="level"
              value={level}
              onChange={(e) => setLevel(e.target.value as LevelFilter)}
              className={level !== "all" ? "is-active" : undefined}
            >
              <option value="all">Any level</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="unspecified">Unspecified</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="age">
              <span className="filter-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.6" /><path d="M12 7.5V12l3 2" /></svg>
              </span>
              Posted
            </label>
            <select
              id="age"
              value={age}
              onChange={(e) => setAge(e.target.value as IssueAgeFilter)}
              className={age !== "any" ? "is-active" : undefined}
            >
              <option value="any">Any time</option>
              <option value="12h">Last 12 hours</option>
              <option value="1d">Last 1 day</option>
              <option value="2d">Last 2 days</option>
              <option value="4d">Last 4 days</option>
              <option value="6d">Last 6 days</option>
              <option value="1w">Last 1 week</option>
              <option value="2w">Last 2 weeks</option>
              <option value="1m">Last month</option>
              <option value="2m">Last 2 months</option>
              <option value="older">Older</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="status">
              <span className="filter-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.6" /><path d="m8.5 12.2 2.4 2.4 4.6-5" /></svg>
              </span>
              Issue status
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IssueStatusFilter)}
              className={status !== "open" ? "is-active" : undefined}
            >
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="all">Any status</option>
            </select>
          </div>
        </div>
      </div>

      <div className="search-footer">
        <div className="search-utilities">
          <button type="button" onClick={onReset} className="text-action">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5" />
            </svg>
            Reset filters
            {activeFilterCount > 0 && <span className="active-filter-pill">{activeFilterCount}</span>}
          </button>
          <button type="button" onClick={onCopyLink} className="text-action">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" />
              <path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1l1.1-1.1" />
            </svg>
            Share this search
          </button>
          {copyLinkMessage && (
            <span className="copy-message" role="status">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
              {copyLinkMessage}
            </span>
          )}
        </div>

        {shareUrl && copyLinkMessage && (
          <input
            type="url"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Shareable search URL"
            className="share-url-input"
          />
        )}
      </div>
    </form>
  );
}
