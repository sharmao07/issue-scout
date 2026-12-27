"use client";

import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

type Props = {
  savedCount?: number;
  onShowSaved?: () => void;
  onShowSearch?: () => void;
};

export default function SearchHeader({ savedCount = 0, onShowSaved, onShowSearch }: Props) {
  return (
    <header className="site-header">
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
            <circle cx="12" cy="12" r="8.4" stroke="currentColor" strokeWidth="1.9" />
            <path d="m15.4 8.6-2.1 4.7-4.7 2.1 2.1-4.7 4.7-2.1Z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="1.1" fill="var(--brand-dot)" />
          </svg>
        </div>
        <div className="brand-text">
          <h1 className="brand-name"><Link href="/">Issue Scout</Link></h1>
          <p className="brand-caption">Field guide to open source</p>
        </div>
      </div>

      <nav className="header-nav" aria-label="Primary">
        <a href="#gsoc-2027" className="header-nav-link header-nav-gsoc">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
            <path d="M12 2.6 14.4 9l6.7.3-5.2 4.2 1.8 6.4L12 16.3 6.3 19.9l1.8-6.4L2.9 9.3 9.6 9 12 2.6Z" />
          </svg>
          GSoC 2027
        </a>
        <a href="#main-search" className="header-nav-link" onClick={onShowSearch}>Discover</a>
        <button type="button" className="header-nav-link" onClick={onShowSaved}>
          Saved
          <span className="header-count">{savedCount}</span>
        </button>
      </nav>

      <div className="header-actions">
        <ThemeToggle />
        <a
          href="https://github.com/sharmao07/issue-scout"
          target="_blank"
          rel="noreferrer"
          className="header-link"
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
            <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1.77 2.02 3.16 1.55.1-.73.39-1.22.7-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.16-3-.12-.28-.5-1.42.11-2.96 0 0 .95-.3 3.04 1.15a10.6 10.6 0 0 1 5.53 0c2.1-1.45 3.04-1.15 3.04-1.15.61 1.54.23 2.68.11 2.96.72.78 1.16 1.78 1.16 3 0 4.29-2.62 5.23-5.11 5.51.4.35.75 1.03.75 2.08v3.09c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/>
          </svg>
          <span>Source</span>
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17 17 7M7 7h10v10"/>
          </svg>
        </a>
      </div>
    </header>
  );
}
