import { useEffect, useState } from "react";

export type SpyEntry = { id: string; path: string };

/**
 * Observes sections and returns the currently active id.
 * Also mirrors the active section into the URL via history.replaceState
 * (does not trigger a React Router navigation, so no re-render / scroll fight).
 */
export function useScrollSpy(entries: SpyEntry[]) {
  const [activeId, setActiveId] = useState<string>(entries[0]?.id ?? "");

  useEffect(() => {
    if (!entries.length) return;

    const visibility = new Map<string, number>();

    const observer = new IntersectionObserver(
      (records) => {
        for (const r of records) {
          visibility.set(r.target.id, r.intersectionRatio);
        }
        let bestId = "";
        let bestRatio = 0;
        for (const [id, ratio] of visibility) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (!bestId) return;
        setActiveId((prev) => {
          if (prev === bestId) return prev;
          const match = entries.find((e) => e.id === bestId);
          if (match && window.location.pathname !== match.path) {
            window.history.replaceState(null, "", match.path + window.location.search);
          }
          return bestId;
        });
      },
      {
        // multiple thresholds so we can pick the section with highest visibility
        threshold: [0.15, 0.3, 0.5, 0.7, 0.9],
        rootMargin: "-10% 0px -30% 0px",
      }
    );

    const attach = () => {
      let attached = 0;
      for (const e of entries) {
        const el = document.getElementById(e.id);
        if (el) {
          observer.observe(el);
          attached++;
        }
      }
      return attached;
    };

    // Sections mount asynchronously (data fetched from CMS); retry until present.
    let tries = 0;
    let timer: number | undefined;
    const tryAttach = () => {
      const n = attach();
      if (n < entries.length && tries++ < 40) {
        timer = window.setTimeout(tryAttach, 150);
      }
    };
    tryAttach();

    return () => {
      if (timer) window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [entries]);

  return activeId;
}
