"use client";

import { useMemo, useState } from "react";
import {
  GSOC_META,
  GSOC_ORGS,
  gsocOrgDirectoryUrl,
  type GsocOrg,
} from "@/lib/gsoc";

type Props = {
  active: boolean;
  selectedOrg: GsocOrg | null;
  loading: boolean;
  onToggle: () => void;
  onSelectOrg: (org: GsocOrg) => void;
  onClearOrg: () => void;
};

const PAGE_SIZE = 12;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function initials(name: string): string {
  return name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "G";
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export default function GsocSpotlight({
  active,
  selectedOrg,
  loading,
  onToggle,
  onSelectOrg,
  onClearOrg,
}: Props) {
  const [orgQuery, setOrgQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(GSOC_ORGS.map((org) => org.category))).sort()],
    [],
  );

  const totalProjects = useMemo(
    () => GSOC_ORGS.reduce((sum, org) => sum + org.projects2026, 0),
    [],
  );

  const filteredOrgs = useMemo(() => {
    const query = normalize(orgQuery);
    return GSOC_ORGS.filter((org) => {
      if (category !== "All" && org.category !== category) return false;
      if (!query) return true;
      const haystack = normalize(
        [org.name, org.description, org.category, ...org.topics, ...org.technologies].join(" "),
      );
      return query
        .split(" ")
        .filter(Boolean)
        .every((term) => haystack.includes(term));
    });
  }, [orgQuery, category]);

  const visibleOrgs = filteredOrgs.slice(0, visibleCount);
  const remaining = filteredOrgs.length - visibleOrgs.length;

  return (
    <section
      id="gsoc-2027"
      className={`gsoc-spotlight${active ? " is-open" : ""}`}
      aria-labelledby="gsoc-title"
    >
      <div className="gsoc-top">
        <div className="gsoc-head">
          <div className="gsoc-badge-row">
            <span className="gsoc-badge">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
                <path d="M12 2.6 14.4 9l6.7.3-5.2 4.2 1.8 6.4L12 16.3 6.3 19.9l1.8-6.4L2.9 9.3 9.6 9 12 2.6Z" />
              </svg>
              GSoC 2027
            </span>
            <span className="gsoc-status">
              <i aria-hidden="true" />
              Org watchlist · based on {GSOC_META.sourceYear}
            </span>
          </div>

          <h2 id="gsoc-title" className="gsoc-title">
            Google Summer of Code <em>2027</em>
          </h2>
          <p className="gsoc-copy">
            The official 2027 org list lands after mentoring org applications close on{" "}
            <b>Feb 2, 2027</b>. Until then, scout the {GSOC_META.orgCount} orgs that mentored in{" "}
            {GSOC_META.sourceYear} — the strongest signal for who is returning.
          </p>

          <div className="gsoc-actions">
            <button
              type="button"
              className="gsoc-primary-btn"
              onClick={onToggle}
              aria-expanded={active}
              aria-controls="gsoc-directory"
            >
              {active ? "Hide org directory" : `Explore ${GSOC_META.orgCount} orgs`}
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={active ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
              </svg>
            </button>
            <a
              className="gsoc-ghost-btn"
              href={GSOC_META.officialSite}
              target="_blank"
              rel="noreferrer"
            >
              Official GSoC
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
            </a>
            <a
              className="gsoc-ghost-btn"
              href={GSOC_META.directorySource}
              target="_blank"
              rel="noreferrer"
            >
              Org directory
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
            </a>
          </div>
        </div>

        <dl className="gsoc-stats">
          <div>
            <dt>{GSOC_META.orgCount}</dt>
            <dd>orgs in the watchlist</dd>
          </div>
          <div>
            <dt>{GSOC_META.githubMappedCount}</dt>
            <dd>with mapped GitHub issues</dd>
          </div>
          <div>
            <dt>{totalProjects.toLocaleString()}</dt>
            <dd>projects mentored in {GSOC_META.sourceYear}</dd>
          </div>
        </dl>
      </div>

      {active && (
        <div id="gsoc-directory" className="gsoc-directory">
          {selectedOrg && (
            <div className="gsoc-selected">
              <span className="gsoc-selected-label">Filtering issues by</span>
              <strong>{selectedOrg.name}</strong>
              <button type="button" onClick={onClearOrg}>Clear</button>
            </div>
          )}

          <div className="gsoc-controls">
            <div className="gsoc-search">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4.2 4.2" />
              </svg>
              <input
                type="search"
                value={orgQuery}
                onChange={(event) => {
                  setOrgQuery(event.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search orgs, topics, technologies…"
                aria-label="Search GSoC organizations"
              />
              {orgQuery && (
                <button
                  type="button"
                  className="gsoc-search-clear"
                  onClick={() => {
                    setOrgQuery("");
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-label="Clear organization search"
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              )}
            </div>
            <span className="gsoc-count" aria-live="polite">
              {filteredOrgs.length} of {GSOC_META.orgCount} orgs
            </span>
          </div>

          <div className="gsoc-cats" role="group" aria-label="Filter organizations by category">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={`gsoc-cat${category === item ? " is-active" : ""}`}
                aria-pressed={category === item}
                onClick={() => {
                  setCategory(item);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {item}
              </button>
            ))}
          </div>

          {visibleOrgs.length > 0 ? (
            <div className="gsoc-grid">
              {visibleOrgs.map((org) => {
                const isSelected = selectedOrg?.slug === org.slug;
                return (
                  <article
                    key={org.slug}
                    className={`gsoc-org-card${isSelected ? " is-selected" : ""}`}
                  >
                    <div className="gsoc-org-head">
                      <span
                        className={`repo-monogram mono-tone-${hashString(org.slug) % 6}`}
                        aria-hidden="true"
                      >
                        {initials(org.name)}
                      </span>
                      <div className="gsoc-org-identity">
                        <h3>{org.name}</h3>
                        <p>
                          {org.category} · {org.projects2026} project{org.projects2026 === 1 ? "" : "s"} in {GSOC_META.sourceYear}
                        </p>
                      </div>
                    </div>

                    <p className="gsoc-org-desc">
                      {org.description || "Open-source organization in the GSoC 2026 cohort."}
                    </p>

                    {org.technologies.length > 0 && (
                      <div className="gsoc-org-tags" aria-label="Technologies">
                        {org.technologies.slice(0, 3).map((tech) => (
                          <span key={tech}>{tech}</span>
                        ))}
                      </div>
                    )}

                    {!org.githubOrg && (
                      <div className="gsoc-org-pointer">
                        <span className="gsoc-pointer-label">
                          No GitHub org linked yet. Start with the org&apos;s own pages:
                        </span>
                        <div className="gsoc-pointer-links">
                          {org.ideasUrl && (
                            <a href={org.ideasUrl} target="_blank" rel="noreferrer">
                              Project ideas
                            </a>
                          )}
                          {org.guideUrl && org.guideUrl !== org.ideasUrl && (
                            <a href={org.guideUrl} target="_blank" rel="noreferrer">
                              Contributor guide
                            </a>
                          )}
                          {org.website && (
                            <a href={org.website} target="_blank" rel="noreferrer">
                              Website
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="gsoc-org-actions">
                      {org.githubOrg ? (
                        <button
                          type="button"
                          className={`gsoc-org-issues${isSelected ? " is-active" : ""}`}
                          onClick={() => onSelectOrg(org)}
                          disabled={loading && !isSelected}
                        >
                          {isSelected ? "Showing issues" : "Browse issues"}
                          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </button>
                      ) : (
                        <span className="gsoc-org-nogithub">No GitHub org linked</span>
                      )}
                      <span className="gsoc-org-links">
                        <a
                          href={org.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${org.name} on the official GSoC site`}
                        >
                          GSoC
                        </a>
                        <a
                          href={gsocOrgDirectoryUrl(org.slug)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${org.name} history on gsocorganizations.dev`}
                        >
                          History
                        </a>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="gsoc-empty">
              No orgs match “{orgQuery}”. Try “Python”, “security”, or “robotics”.
            </div>
          )}

          {remaining > 0 && (
            <div className="gsoc-more-wrap">
              <button
                type="button"
                className="gsoc-more-btn"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Show more orgs
                <span>{remaining} left</span>
              </button>
            </div>
          )}

          <p className="gsoc-footnote">
            Watchlist snapshot from gsocorganizations.dev (GSoC {GSOC_META.sourceYear}). It will be
            replaced by the official 2027 list as soon as Google publishes it.
          </p>
        </div>
      )}
    </section>
  );
}
