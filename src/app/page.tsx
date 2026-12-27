"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import IssueDetails from "@/components/IssueDetails";
import SearchHeader from "@/components/SearchHeader";
import SearchForm from "@/components/SearchForm";
import IssueCard from "@/components/IssueCard";
import Pagination from "@/components/Pagination";
import { useSavedIssues } from "@/hooks/useSavedIssues";
import {
  isScoutIssue,
  type IssueAgeFilter,
  type IssueStatusFilter,
  type LevelFilter,
  type ScoutIssue,
} from "@/types/issue";
import {
  buildSearchUrl,
  parseSearchUrl,
  type SearchUrlState,
} from "@/lib/search-url";
import { parseIssuePreviewUrl } from "@/lib/issue-url";

type ResultsView = "search" | "saved";

type SearchResponse = {
  total_count: number;
  available_count: number;
  total_pages: number;
  page: number;
  per_page: number;
  returned_count: number;
  incomplete_results?: boolean;
  issues: ScoutIssue[];
};

const EMPTY_STATE_PRESETS: Array<{
  label: string;
  preset: { language?: string; label?: string; level?: LevelFilter };
}> = [
  { label: "Good first issues", preset: { label: "good first issue", level: "beginner" } },
  { label: "Beginner friendly", preset: { level: "beginner" } },
  { label: "Documentation", preset: { label: "documentation" } },
];

export default function Home() {
  // Search parameters
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("");
  const [label, setLabel] = useState("");
  const [level, setLevel] = useState<LevelFilter>("all");
  const [age, setAge] = useState<IssueAgeFilter>("any");
  const [status, setStatus] = useState<IssueStatusFilter>("open");

  // Search results state
  const [issues, setIssues] = useState<ScoutIssue[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [availableCount, setAvailableCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  // Status flags
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  // Saved bookmarks via custom hook
  const { savedIssues, isReady: savedIssuesReady, toggleSaved, isSaved } = useSavedIssues();
  const [resultsView, setResultsView] = useState<ResultsView>("search");

  // Modal / Preview state
  const [selectedIssue, setSelectedIssue] = useState<ScoutIssue | null>(null);
  const [directIssueError, setDirectIssueError] = useState("");

  // Share link state
  const [shareUrl, setShareUrl] = useState("");
  const [copyLinkMessage, setCopyLinkMessage] = useState("");

  const hasRestoredUrl = useRef(false);

  const resetResults = () => {
    setIssues([]);
    setTotalCount(0);
    setAvailableCount(0);
    setTotalPages(1);
    setPage(1);
  };

  const runSearch = useCallback(
    async (requestedPage: number, stateOverride?: SearchUrlState) => {
      const safePage = Math.max(1, Math.min(20, requestedPage));
      const activeState: SearchUrlState = stateOverride ?? {
        query,
        language,
        label,
        level,
        age,
        status,
        page: safePage,
      };

      setLoading(true);
      setError("");
      setSearched(true);
      setResultsView("search");
      setIssues([]);

      try {
        const params = new URLSearchParams({
          q: activeState.query,
          language: activeState.language,
          label: activeState.label,
          level: activeState.level,
          age: activeState.age,
          status: activeState.status,
          page: String(activeState.page),
        });

        const res = await fetch(`/api/issues?${params.toString()}`, {
          headers: { Accept: "application/json" },
        });

        const data = (await res.json()) as SearchResponse | { error?: string };

        if (!res.ok || !("issues" in data) || !Array.isArray(data.issues)) {
          throw new Error(
            "error" in data && typeof data.error === "string"
              ? data.error
              : "Search request failed. Please try again.",
          );
        }

        setIssues(data.issues);
        setTotalCount(typeof data.total_count === "number" ? data.total_count : data.issues.length);
        setAvailableCount(typeof data.available_count === "number" ? data.available_count : data.issues.length);
        setTotalPages(typeof data.total_pages === "number" ? Math.max(1, Math.min(20, data.total_pages)) : 1);
        setPage(typeof data.page === "number" ? data.page : safePage);
      } catch (err) {
        resetResults();
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [query, language, label, level, age, status],
  );

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    runSearch(1);
  };

  const handleResetFilters = () => {
    setQuery("");
    setLanguage("");
    setLabel("");
    setLevel("all");
    setAge("any");
    setStatus("open");

    resetResults();
    setError("");
    setSearched(false);
    setResultsView("search");
    setShareUrl("");
    setCopyLinkMessage("");
    setDirectIssueError("");
  };

  const handleCopyLink = async () => {
    const url = buildSearchUrl(
      {
        query,
        language,
        label,
        level,
        age,
        status,
        page: searched ? page : 1,
      },
      window.location.origin,
    );

    setShareUrl(url);

    try {
      await navigator.clipboard.writeText(url);
      setCopyLinkMessage("Search link copied to clipboard.");
    } catch {
      setCopyLinkMessage("Automatic copying is unavailable. Copy the URL below.");
    }
  };

  // Restore query from URL or load shared issue modal on first render
  useEffect(() => {
    if (hasRestoredUrl.current) return;
    hasRestoredUrl.current = true;

    const search = window.location.search;
    const params = new URLSearchParams(search);
    const { state, autoSearch } = parseSearchUrl(search);
    const issueTarget = parseIssuePreviewUrl(search);

    setQuery(state.query);
    setLanguage(state.language);
    setLabel(state.label);
    setLevel(state.level);
    setAge(state.age);
    setStatus(state.status);
    setPage(state.page);

    if (params.has("issue") && !issueTarget) {
      queueMicrotask(() => {
        setDirectIssueError("This direct issue link is invalid. Check the repository and issue number.");
      });
      return;
    }

    if (issueTarget) {
      const target = issueTarget;
      async function loadPreview() {
        const issueParams = new URLSearchParams({
          owner: target.owner,
          repo: target.repo,
          issue_number: String(target.issueNumber),
        });

        try {
          const res = await fetch(`/api/issue-preview?${issueParams.toString()}`, {
            cache: "no-store",
            headers: { Accept: "application/json" },
          });
          const result = await res.json();
          const directIssue = result?.issue;

          if (!res.ok || !isScoutIssue(directIssue)) {
            throw new Error(result.error ?? "Unable to open this issue preview.");
          }

          setSelectedIssue(directIssue);
          setDirectIssueError("");
        } catch (err) {
          setDirectIssueError(err instanceof Error ? err.message : "Unable to load this issue.");
        }
      }

      loadPreview();
      return;
    }

    if (autoSearch) {
      queueMicrotask(() => {
        runSearch(state.page, state);
      });
    }
  }, [runSearch]);

  const applyPreset = (preset: { query?: string; language?: string; label?: string; level?: LevelFilter }) => {
    const nextState: SearchUrlState = {
      query: preset.query ?? "",
      language: preset.language ?? "",
      label: preset.label ?? "",
      level: preset.level ?? "all",
      age: "any",
      status: "open",
      page: 1,
    };
    setQuery(nextState.query);
    setLanguage(nextState.language);
    setLabel(nextState.label);
    setLevel(nextState.level);
    setAge(nextState.age);
    setStatus(nextState.status);
    setPage(1);
    runSearch(1, nextState);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      document.getElementById("query")?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showSavedView = () => {
    setResultsView("saved");
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const showSearchView = () => {
    setResultsView("search");
  };

  const displayedIssues = resultsView === "saved" ? savedIssues : issues;

  const summaryText =
    resultsView === "saved"
      ? `${savedIssuesReady ? savedIssues.length : "…"} saved for later`
      : loading
        ? "Scanning live GitHub issues…"
        : searched && !error
          ? `${totalCount.toLocaleString()} matching issues found`
          : "Fresh opportunities, one search away";

  return (
    <main className="app-page">
      <a href="#main-search" className="skip-link">Skip to search</a>
      <div className="app-shell">
        <SearchHeader
          savedCount={savedIssuesReady ? savedIssues.length : 0}
          onShowSaved={showSavedView}
          onShowSearch={showSearchView}
        />

        <section className="page-intro" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Open-source contribution discovery
            </p>
            <h2 id="page-title" className="page-title">
              Find your next <em>open-source</em> contribution.
            </h2>
            <p className="page-description">
              Search live GitHub issues, filter by language and difficulty, and keep a private shortlist of what you want to ship next.
            </p>
            <dl className="hero-stats" aria-label="Highlights">
              <div className="hero-stat">
                <dt>Live index</dt>
                <dd>Real GitHub issues</dd>
              </div>
              <div className="hero-stat">
                <dt>3 levels</dt>
                <dd>Estimated difficulty</dd>
              </div>
              <div className="hero-stat">
                <dt>0 accounts</dt>
                <dd>Private local shortlist</dd>
              </div>
            </dl>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-card-back hero-card-back-b" />
            <div className="hero-card-back hero-card-back-a" />
            <div className="hero-card">
              <div className="hero-card-top">
                <span className="mono-label">Scout preview</span>
                <span className="hero-card-live"><i /> live</span>
              </div>
              <div className="hero-card-repo">
                <span className="repo-monogram" style={{ "--mono-hue": 152 } as CSSProperties}>A</span>
                <span className="hero-card-repo-name">acme/design-system</span>
                <span className="hero-card-issue-no">#482</span>
              </div>
              <p className="hero-card-title">Add keyboard shortcuts to the command palette</p>
              <div className="hero-card-tags">
                <span className="hero-tag hero-tag-good"><i /> good first issue</span>
                <span className="hero-tag">accessibility</span>
                <span className="hero-tag hero-tag-level">beginner</span>
              </div>
              <div className="hero-card-rule" />
              <div className="hero-card-foot">
                <div className="hero-meter">
                  <div className="hero-meter-head">
                    <span>Readiness</span>
                    <strong>86<span>/100</span></strong>
                  </div>
                  <div className="hero-meter-bar"><span /></div>
                </div>
                <span className="hero-card-meta">4 comments · updated 2d ago</span>
              </div>
              <span className="hero-stamp">Start<br />here</span>
            </div>
            <p className="hero-visual-caption">Illustrative preview — real results load live from GitHub.</p>
          </div>
        </section>

        {directIssueError && (
          <div role="alert" className="alert-error">
            <span className="alert-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4M12 17.5v.1" /><path d="M10.3 3.9 2.5 17.4A2 2 0 0 0 4.2 20.4h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>
            </span>
            <span className="alert-text">{directIssueError}</span>
            <button type="button" onClick={() => setDirectIssueError("")}>Dismiss</button>
          </div>
        )}

        <section id="main-search" className="search-panel" aria-label="Search and filters">
          <div className="panel-heading">
            <div className="panel-heading-copy">
              <span className="section-index" aria-hidden="true">01</span>
              <div>
                <p className="section-kicker">Issue discovery</p>
                <h2>What would you like to work on?</h2>
              </div>
            </div>
            <p className="panel-note">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></svg>
              A few filters make the search far more useful
            </p>
          </div>
          <SearchForm
            query={query}
            setQuery={setQuery}
            language={language}
            setLanguage={setLanguage}
            label={label}
            setLabel={setLabel}
            level={level}
            setLevel={setLevel}
            age={age}
            setAge={setAge}
            status={status}
            setStatus={setStatus}
            loading={loading}
            onSubmit={handleSearch}
            onCopyLink={handleCopyLink}
            onReset={handleResetFilters}
            onPreset={applyPreset}
            copyLinkMessage={copyLinkMessage}
            shareUrl={shareUrl}
          />
        </section>

        <section id="results" className="results-section" aria-live="polite">
          <div className="results-heading">
            <div className="results-heading-copy">
              <span className="section-index" aria-hidden="true">02</span>
              <div>
                <p className="section-kicker">Your workspace</p>
                <h2>Explore issues</h2>
              </div>
            </div>
            <p className="results-summary">
              {loading && <span className="summary-pulse" aria-hidden="true" />}
              {summaryText}
            </p>
          </div>

          <div className="results-toolbar">
            <div className="results-tabs" role="tablist" aria-label="Issue views">
              <button
                type="button"
                role="tab"
                aria-selected={resultsView === "search"}
                onClick={() => setResultsView("search")}
                className={`results-tab${resultsView === "search" ? " is-active" : ""}`}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4 4" />
                </svg>
                Search results
                {searched && !loading && !error && <span className="count-badge">{issues.length}</span>}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={resultsView === "saved"}
                onClick={() => setResultsView("saved")}
                className={`results-tab${resultsView === "saved" ? " is-active" : ""}`}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-3.7L6 21V4.8Z" />
                </svg>
                Saved issues
                <span className="count-badge">{savedIssuesReady ? savedIssues.length : "…"}</span>
              </button>
            </div>
            <span className="toolbar-hint">
              Press <kbd>/</kbd> to jump to search
            </span>
          </div>

          {resultsView === "search" && loading ? (
            <div className="skeleton-list" role="status" aria-label="Searching GitHub issues">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="skeleton-card" aria-hidden="true">
                  <div className="skeleton-row">
                    <div className="skeleton-avatar" />
                    <div className="skeleton-bar" style={{ width: `${32 + idx * 4}%`, height: "12px" }} />
                    <div className="skeleton-bar" style={{ width: "54px", height: "20px", borderRadius: "999px", marginLeft: "auto" }} />
                  </div>
                  <div className="skeleton-bar" style={{ width: `${84 - idx * 6}%`, height: "20px", marginTop: "18px" }} />
                  <div className="skeleton-bar" style={{ width: `${52 + idx * 3}%`, height: "20px", marginTop: "8px" }} />
                  <div className="skeleton-meta">
                    <div className="skeleton-bar" style={{ width: "78px", height: "22px" }} />
                    <div className="skeleton-bar" style={{ width: "64px", height: "22px" }} />
                    <div className="skeleton-bar" style={{ width: "70px", height: "22px" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : resultsView === "search" && error ? (
            <div role="alert" className="alert-error">
              <span className="alert-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4M12 17.5v.1" /><path d="M10.3 3.9 2.5 17.4A2 2 0 0 0 4.2 20.4h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>
              </span>
              <span className="alert-text"><strong>Couldn’t complete that search.</strong> {error}</span>
              <button type="button" onClick={() => setError("")}>Dismiss</button>
            </div>
          ) : displayedIssues.length > 0 ? (
            <div className="issue-list">
              {displayedIssues.map((issue) => (
                <IssueCard
                  key={issue.id}
                  issue={issue}
                  isSaved={isSaved(issue.id)}
                  onSelect={setSelectedIssue}
                  onToggleSaved={toggleSaved}
                />
              ))}
            </div>
          ) : (
            <div className="state-panel">
              <div className="state-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  {resultsView === "saved" ? (
                    <path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-3.7L6 21V4.8Z" />
                  ) : (
                    <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></>
                  )}
                </svg>
              </div>
              <span className="mono-label">
                {resultsView === "saved" ? "Shortlist empty" : searched ? "No matches" : "Ready when you are"}
              </span>
              <strong className="state-title">
                {resultsView === "saved"
                  ? "Nothing saved yet"
                  : searched
                    ? "No issues found"
                    : "Start with a search"}
              </strong>
              <p>
                {resultsView === "saved"
                  ? "Save an issue that catches your eye and it’ll be waiting here."
                  : searched
                    ? "Try another keyword or loosen one of your filters."
                    : "Search by a technology, topic, or issue label to find a place to contribute."}
              </p>
              {resultsView === "search" && (
                <div className="state-actions">
                  {searched ? (
                    <>
                      {EMPTY_STATE_PRESETS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          className="state-action"
                          onClick={() => applyPreset(item.preset)}
                        >
                          {item.label}
                        </button>
                      ))}
                      <button type="button" className="state-action state-action-ghost" onClick={handleResetFilters}>
                        Clear filters
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="state-action"
                      onClick={() => applyPreset(EMPTY_STATE_PRESETS[0].preset)}
                    >
                      Try a good first issue
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {resultsView === "search" && searched && !loading && !error && (
            <Pagination
              page={page}
              totalPages={totalPages}
              totalCount={totalCount}
              availableCount={availableCount}
              onPageChange={(newPage) => runSearch(newPage)}
            />
          )}
        </section>

        {selectedIssue && (
          <IssueDetails
            key={selectedIssue.url}
            issue={selectedIssue}
            isSaved={isSaved(selectedIssue.id)}
            onToggleSaved={() => toggleSaved(selectedIssue)}
            onClose={() => setSelectedIssue(null)}
          />
        )}

        <footer className="site-footer">
          <div className="footer-brand">
            <div className="brand-mark brand-mark-small" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <circle cx="12" cy="12" r="8.4" stroke="currentColor" strokeWidth="1.9" />
                <path d="m15.4 8.6-2.1 4.7-4.7 2.1 2.1-4.7 4.7-2.1Z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <strong>Issue Scout</strong>
              <p>Built for people who want to contribute.</p>
            </div>
          </div>
          <div className="footer-links">
            <span className="footer-note">No accounts, no tracking. Your shortlist stays in this browser.</span>
            <a href="https://github.com/sharmao07/issue-scout" target="_blank" rel="noreferrer">
              Open source on GitHub
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
