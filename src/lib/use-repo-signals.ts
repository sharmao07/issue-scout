"use client";

import { useEffect, useRef, useState } from "react";
import type { RepoSignals } from "@/lib/repo-signals";

/**
 * Lazy repo signals for the results list.
 *
 * Only the first MAX_REPOS unique repositories on screen are fetched
 * (results are diversified, so that covers the cards people actually
 * read), three at a time. Responses are cached in-memory for the session
 * and for an hour on the server, so scrolling/paging back is free.
 * Failures are silent: cards simply show no badge.
 */
const MAX_REPOS = 10;
const CONCURRENCY = 3;

const sessionCache = new Map<string, RepoSignals | null>();

async function fetchSignals(repository: string): Promise<RepoSignals | null> {
  if (sessionCache.has(repository)) return sessionCache.get(repository) ?? null;
  const [owner, repo] = repository.split("/");
  try {
    const params = new URLSearchParams({ owner, repo });
    const res = await fetch(`/api/repo-signals?${params.toString()}`);
    if (!res.ok) throw new Error("signals unavailable");
    const data = (await res.json()) as { signals?: RepoSignals };
    const signals = data.signals ?? null;
    sessionCache.set(repository, signals);
    return signals;
  } catch {
    sessionCache.set(repository, null);
    return null;
  }
}

export function useRepoSignals(repositories: string[]): Record<string, RepoSignals> {
  const [signalsByRepo, setSignalsByRepo] = useState<Record<string, RepoSignals>>({});
  const requestedRef = useRef<Set<string>>(new Set());

  const wanted = [...new Set(repositories)].slice(0, MAX_REPOS);
  const wantedKey = wanted.join(",");

  useEffect(() => {
    const queue = wanted.filter((repo) => !requestedRef.current.has(repo));
    if (queue.length === 0) return;
    queue.forEach((repo) => requestedRef.current.add(repo));

    let cancelled = false;
    let index = 0;

    async function worker() {
      while (!cancelled && index < queue.length) {
        const repository = queue[index];
        index += 1;
        const signals = await fetchSignals(repository);
        if (!cancelled && signals) {
          setSignalsByRepo((prev) =>
            prev[repository] ? prev : { ...prev, [repository]: signals },
          );
        }
      }
    }

    void Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, queue.length) }, () => worker()),
    );
    return () => {
      cancelled = true;
    };
    // wantedKey captures the repo list; wanted itself is rebuilt each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedKey]);

  return signalsByRepo;
}
