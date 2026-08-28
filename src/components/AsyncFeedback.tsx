"use client";

import { useEffect, useState } from "react";

const TOAST_DURATION_MS = 1400;
const CONFIRMATION_EVENT = "sankofa:confirmation-success";
const TRACKED_METHODS = new Set(["GET", "PUT", "PATCH", "DELETE"]);

let confirmationDeadline = 0;

export function announceConfirmationSuccess(message = "Confirmed successfully.") {
  if (typeof window === "undefined") return;
  confirmationDeadline = Date.now() + TOAST_DURATION_MS;
  window.dispatchEvent(new CustomEvent<string>(CONFIRMATION_EVENT, { detail: message }));
}

export function waitForConfirmationToast() {
  if (typeof window === "undefined") return Promise.resolve();
  const remaining = Math.max(0, confirmationDeadline - Date.now());
  return new Promise<void>((resolve) => window.setTimeout(resolve, remaining));
}

function getRequestMethod(input: RequestInfo | URL, init?: RequestInit) {
  if (init?.method) return init.method.toUpperCase();
  if (input instanceof Request) return input.method.toUpperCase();
  return "GET";
}

function getRequestMessage(method: string) {
  if (method === "GET") return "Loading the latest information...";
  if (method === "DELETE") return "Removing the selected item...";
  return "Saving your update...";
}

export default function AsyncFeedback() {
  const [apiActive, setApiActive] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    const originalFetch = window.fetch;
    let pendingRequests = 0;
    let toastTimer: number | null = null;

    const showToast = (message: string) => {
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      setToastMessage(message);
      toastTimer = window.setTimeout(() => {
        setToastMessage("");
        toastTimer = null;
      }, TOAST_DURATION_MS);
    };

    const trackedFetch: typeof window.fetch = async (input, init) => {
      const method = getRequestMethod(input, init);
      if (!TRACKED_METHODS.has(method)) return originalFetch(input, init);

      pendingRequests += 1;
      setApiActive(true);
      showToast(getRequestMessage(method));

      try {
        return await originalFetch(input, init);
      } finally {
        pendingRequests = Math.max(0, pendingRequests - 1);
        if (pendingRequests === 0) setApiActive(false);
      }
    };

    const showConfirmation = (event: Event) => {
      const confirmationEvent = event as CustomEvent<string>;
      showToast(confirmationEvent.detail || "Confirmed successfully.");
    };

    window.fetch = trackedFetch;
    window.addEventListener(CONFIRMATION_EVENT, showConfirmation);

    return () => {
      if (window.fetch === trackedFetch) window.fetch = originalFetch;
      window.removeEventListener(CONFIRMATION_EVENT, showConfirmation);
      if (toastTimer !== null) window.clearTimeout(toastTimer);
    };
  }, []);

  return (
    <>
      <div
        className={`navigation-progress ${apiActive ? "navigation-progress--active" : ""}`}
        role="progressbar"
        aria-label="API request in progress"
        aria-hidden={!apiActive}
      >
        <div className="navigation-progress__bar" />
      </div>
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-5 z-[360] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 rounded-xl border border-amber-400/60 bg-[#201608] px-4 py-3 text-center text-sm font-bold text-amber-100 shadow-xl shadow-black/40"
        >
          {toastMessage}
        </div>
      ) : null}
    </>
  );
}
