"use client";

import { useEffect, useMemo, useState } from "react";

const OPEN_AT_ISO = "2026-05-05T00:00:00+02:00";

function formatDuration(ms: number) {
  const safe = Math.max(0, ms);
  const totalSeconds = Math.floor(safe / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export default function MaintenancePage() {
  const [now, setNow] = useState(() => Date.now());
  const [passcode, setPasscode] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [isBlocking, setIsBlocking] = useState(true);
  const [bypassAccepted, setBypassAccepted] = useState(false);

  const targetMs = useMemo(() => new Date(OPEN_AT_ISO).getTime(), []);
  const countdown = formatDuration(targetMs - now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // Ignore storage clear failures in restrictive browser contexts.
    }
  }, []);

  async function unlockDevelopmentMode() {
    setUnlocking(true);
    setUnlockError("");
    try {
      const response = await fetch("/api/maintenance-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (!response.ok) {
        setUnlockError("Passcode not accepted.");
        return;
      }
      setIsBlocking(false);
      setBypassAccepted(true);
      window.location.href = "/students";
    } catch {
      setUnlockError("Could not validate passcode right now.");
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(15,23,42,0.9),rgba(2,6,23,1))] px-4 py-8 text-white sm:px-6 lg:px-8">
      {!isBlocking ? null : (
      <div className="mx-auto flex min-h-[88vh] w-full max-w-5xl items-center justify-center">
        <section className="w-full rounded-[2rem] border border-white/15 bg-white/5 p-8 shadow-2xl backdrop-blur md:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
            Sankofa Maintenance
          </p>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
            Site Temporarily Unavailable
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-200">
            The platform is under active development and release hardening updates. Student access is blocked until the scheduled re-open window.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-black/20 p-4 text-center">
              <div className="text-3xl font-black">{countdown.days}</div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-300">Days</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/20 p-4 text-center">
              <div className="text-3xl font-black">{countdown.hours}</div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-300">Hours</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/20 p-4 text-center">
              <div className="text-3xl font-black">{countdown.minutes}</div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-300">Minutes</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/20 p-4 text-center">
              <div className="text-3xl font-black">{countdown.seconds}</div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-300">Seconds</div>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4 text-xs text-amber-100">
            Re-open target: Tuesday, May 5, 2026 at 00:00 (Africa/Johannesburg).
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-black/20 p-4">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-slate-300">
              Owner / Lecturer Override
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                type="password"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                placeholder="Enter passcode"
                className="w-full rounded-xl border border-white/20 bg-black/30 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-400 focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => void unlockDevelopmentMode()}
                disabled={unlocking}
                className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
              >
                {unlocking ? "Checking..." : "Bypass"}
              </button>
            </div>
            {unlockError ? <p className="mt-3 text-sm text-red-300">{unlockError}</p> : null}
            {bypassAccepted ? <p className="mt-3 text-sm text-emerald-300">Bypass accepted. Redirecting...</p> : null}
          </div>
        </section>
      </div>
      )}
    </main>
  );
}

