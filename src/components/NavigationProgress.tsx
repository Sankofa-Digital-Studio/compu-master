"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const COMPLETION_DELAY_MS = 180;

export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const activeRef = useRef(false);
  const completionTimer = useRef<number | null>(null);

  useEffect(() => {
    const start = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) return;

      const link = (event.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

      const destination = new URL(link.href, window.location.href);
      const current = new URL(window.location.href);
      if (
        destination.origin === current.origin &&
        (destination.pathname !== current.pathname || destination.search !== current.search)
      ) {
        activeRef.current = true;
        setActive(true);
      }
    };

    const startHistoryNavigation = () => {
      activeRef.current = true;
      setActive(true);
    };
    document.addEventListener("click", start, true);
    window.addEventListener("popstate", startHistoryNavigation);
    return () => {
      document.removeEventListener("click", start, true);
      window.removeEventListener("popstate", startHistoryNavigation);
    };
  }, []);

  useEffect(() => {
    if (!activeRef.current) return;
    completionTimer.current = window.setTimeout(() => {
      activeRef.current = false;
      setActive(false);
      completionTimer.current = null;
    }, COMPLETION_DELAY_MS);

    return () => {
      if (completionTimer.current !== null) {
        window.clearTimeout(completionTimer.current);
        completionTimer.current = null;
      }
    };
  }, [pathname, searchParams]);

  return (
    <div
      className={`navigation-progress ${active ? "navigation-progress--active" : ""}`}
      role="progressbar"
      aria-label="Loading page"
      aria-hidden={!active}
    >
      <div className="navigation-progress__bar" />
    </div>
  );
}