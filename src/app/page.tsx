"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import IssueDetails from "@/components/IssueDetails";
import SearchHeader from "@/components/SearchHeader";
import SearchForm from "@/components/SearchForm";
import IssueCard from "@/components/IssueCard";
import Pagination from "@/components/Pagination";
import GsocSpotlight from "@/components/GsocSpotlight";
import { useSavedIssues } from "@/hooks/useSavedIssues";
import { useRepoSignals } from "@/lib/use-repo-signals";
import { getGsocOrgBySlug, GSOC_META, type GsocOrg } from "@/lib/gsoc";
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
  const [gsocOpen, setGsocOpen] = useState(false);
  const [gsocOrgSlug, setGsocOrgSlug] = useState("");

  // Search results state
  const [issues, setIssues] = useState<ScoutIssue[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [, setAvailableCount] = useState(0);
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

  const scrollToResults = useCallback(() => {
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const runSearch = useCallback(
    async (
      requestedPage: number,
      stateOverride?: SearchUrlState,
      options?: { scrollToResults?: boolean },
    ) => {
      const safePage = Math.max(1, Math.min(20, requestedPage));
      const activeState: SearchUrlState = stateOverride ?? {
        query,
        language,
        label,
        level,
        age,
        status,
        page: safePage,
        gsoc: gsocOpen,
        gsocOrg: gsocOrgSlug,
      };

      if (options?.scrollToResults) scrollToResults();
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
        if (activeState.gsocOrg) params.set("gsoc_org", activeState.gsocOrg);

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
    [query, language, label, level, age, status, gsocOpen, gsocOrgSlug, scrollToResults],
  );

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    runSearch(1, undefined, { scrollToResults: true });
  };

  const handleResetFilters = () => {
    setQuery("");
    setLanguage("");
    setLabel("");
    setLevel("all");
    setAge("any");
    setStatus("open");
    setGsocOpen(false);
    setGsocOrgSlug("");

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
        gsoc: gsocOpen,
        gsocOrg: gsocOrgSlug,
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

    const restoredOrg = getGsocOrgBySlug(state.gsocOrg);
    const restoredOrgSlug = restoredOrg?.githubOrg ? restoredOrg.slug : "";
    const restoredGsoc = state.gsoc || Boolean(restoredOrgSlug);
    setGsocOrgSlug(restoredOrgSlug);
    setGsocOpen(restoredGsoc);
    const restoredState: SearchUrlState = {
      ...state,
      gsoc: restoredGsoc,
      gsocOrg: restoredOrgSlug,
    };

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
        runSearch(restoredState.page, restoredState);
      });
    } else if (!search) {
      // First visit with no shared search: preload beginner-friendly issues
      // so visitors see real content instead of an empty state.
      const defaultState: SearchUrlState = {
        query: "",
        language: "",
        label: "good first issue",
        level: "beginner",
        age: "any",
        status: "open",
        page: 1,
        gsoc: false,
        gsocOrg: "",
      };
      queueMicrotask(() => {
        setLabel(defaultState.label);
        setLevel(defaultState.level);
        runSearch(1, defaultState);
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
      gsoc: false,
      gsocOrg: "",
    };
    setGsocOpen(false);
    setGsocOrgSlug("");
    setQuery(nextState.query);
    setLanguage(nextState.language);
    setLabel(nextState.label);
    setLevel(nextState.level);
    setAge(nextState.age);
    setStatus(nextState.status);
    setPage(1);
    runSearch(1, nextState, { scrollToResults: true });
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

  const handleToggleGsoc = () => {
    setGsocOpen((open) => !open);
  };

  const openGsocDirectory = () => {
    setGsocOpen(true);
    document.getElementById("gsoc-2027")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectGsocOrg = (org: GsocOrg) => {
    if (!org.githubOrg) return;
    setGsocOpen(true);
    setGsocOrgSlug(org.slug);
    const nextState: SearchUrlState = {
      query,
      language,
      label,
      level,
      age,
      status,
      page: 1,
      gsoc: true,
      gsocOrg: org.slug,
    };
    setPage(1);
    runSearch(1, nextState);
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleClearGsocOrg = () => {
    setGsocOrgSlug("");
    if (!searched) return;
    const nextState: SearchUrlState = {
      query,
      language,
      label,
      level,
      age,
      status,
      page: 1,
      gsoc: gsocOpen,
      gsocOrg: "",
    };
    setPage(1);
    runSearch(1, nextState);
  };

  const showSavedView = () => {
    setResultsView("saved");
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const showSearchView = () => {
    setResultsView("search");
  };

  const displayedIssues = resultsView === "saved" ? savedIssues : issues;
  const repoSignals = useRepoSignals(displayedIssues.map((issue) => issue.repository));
  const selectedGsocOrg = getGsocOrgBySlug(gsocOrgSlug);

  const summaryText =
    resultsView === "saved"
      ? `${savedIssuesReady ? savedIssues.length : "…"} saved`
      : loading
        ? "Searching…"
        : searched && !error
          ? `${issues.length} shown of ${totalCount.toLocaleString()} issues`
          : "";

  return (
    <main className="app-page">
      <a href="#main-search" className="skip-link">Skip to search</a>
      <div className="app-shell">
        <SearchHeader
          savedCount={savedIssuesReady ? savedIssues.length : 0}
          onShowSaved={showSavedView}
          onShowSearch={showSearchView}
        />

        <section className="gsoc-banner" aria-label="Google Summer of Code 2027">
          <div className="gsoc-banner-copy">
            <span className="gsoc-badge">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
                <path d="M12 2.6 14.4 9l6.7.3-5.2 4.2 1.8 6.4L12 16.3 6.3 19.9l1.8-6.4L2.9 9.3 9.6 9 12 2.6Z" />
              </svg>
              GSoC 2027
            </span>
            <p className="gsoc-banner-text">
              <strong>GSoC 2027 is coming — find your org early.</strong>
              <span>
                {GSOC_META.orgCount} orgs on the watchlist · {GSOC_META.githubMappedCount} with
                live GitHub issues · contributor applications open Mar 15, 2027
              </span>
            </p>
          </div>
          <button type="button" className="gsoc-banner-cta" onClick={openGsocDirectory}>
            Explore GSoC orgs
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </section>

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
              Search live GitHub issues by language and difficulty, and keep a private shortlist of what to ship next.
            </p>
            <ul className="hero-highlights" aria-label="Highlights">
              <li>
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                Live GitHub issues
              </li>
              <li>
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                Skill-level hints
              </li>
              <li>
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                Private shortlist
              </li>
            </ul>
            <button
              type="button"
              className="hero-cta"
              onClick={() => applyPreset(EMPTY_STATE_PRESETS[0].preset)}
            >
              Find my first issue
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-card-back hero-card-back-b" />
            <div className="hero-card-back hero-card-back-a" />
            <div className="hero-card">
              <div className="hero-card-repo">
                <span className="repo-monogram mono-tone-0">A</span>
                <span className="hero-card-repo-name">acme/design-system</span>
                <span className="hero-card-issue-no">#482</span>
              </div>
              <p className="hero-card-title">Add keyboard shortcuts to the command palette</p>
              <div className="hero-card-tags">
                <span className="hero-tag hero-tag-good"><i />good first issue</span>
                <span className="hero-tag hero-tag-level">beginner</span>
              </div>
              <div className="hero-card-rule" />
              <div className="hero-meter">
                <div className="hero-meter-head">
                  <span>Readiness</span>
                  <strong>86<span>/100</span></strong>
                </div>
                <div className="hero-meter-bar"><span /></div>
              </div>
            </div>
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
            <h2>What are you looking for?</h2>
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
          {selectedGsocOrg && (
            <div className="gsoc-filter-bar">
              <span className="gsoc-filter-badge">
                <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
                  <path d="M12 2.6 14.4 9l6.7.3-5.2 4.2 1.8 6.4L12 16.3 6.3 19.9l1.8-6.4L2.9 9.3 9.6 9 12 2.6Z" />
                </svg>
                GSoC 2027
              </span>
              <span className="gsoc-filter-text">
                Issues from <strong>{selectedGsocOrg.name}</strong>
              </span>
              <button type="button" onClick={handleClearGsocOrg}>
                Clear
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
          )}

          <div className="results-heading">
            <h2>Explore issues</h2>
            {summaryText && (
              <p className="results-summary">
                {loading && <span className="summary-pulse" aria-hidden="true" />}
                {summaryText}
              </p>
            )}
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
                Search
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
                Saved
                <span className="count-badge">{savedIssuesReady ? savedIssues.length : "…"}</span>
              </button>
            </div>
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
                  signals={repoSignals[issue.repository]}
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
              <strong className="state-title">
                {resultsView === "saved"
                  ? "Nothing saved yet"
                  : searched
                    ? "No issues found"
                    : "Start with a search"}
              </strong>
              <p>
                {resultsView === "saved"
                  ? "Save an issue and it’ll show up here."
                  : searched
                    ? "Try another keyword or loosen a filter."
                    : "Pick a language, label, or preset to see live issues."}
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
              onPageChange={(newPage) => runSearch(newPage, undefined, { scrollToResults: true })}
            />
          )}
        </section>

        <GsocSpotlight
          active={gsocOpen}
          selectedOrg={selectedGsocOrg}
          loading={loading}
          onToggle={handleToggleGsoc}
          onSelectOrg={handleSelectGsocOrg}
          onClearOrg={handleClearGsocOrg}
        />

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
            <span>Issue Scout</span>
          </div>
          <a className="footer-link" href="https://github.com/sharmao07/issue-scout" target="_blank" rel="noreferrer">
            GitHub
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
          </a>
        </footer>
      </div>
    </main>
  );
}
