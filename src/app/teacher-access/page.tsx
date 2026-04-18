"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function TeacherAccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextTarget = searchParams.get("next") || "/admin";
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/teacher-access", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pin, next: nextTarget }),
      });

      if (!response.ok) {
        setError("PIN not accepted.");
        return;
      }

      const payload = (await response.json()) as { next?: string };
      router.push(payload.next || "/admin");
      router.refresh();
    } catch {
      setError("Teacher access could not be opened.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#fff7ed_44%,#fffbeb_100%)] px-4 py-16">
      <div className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/95 p-8 shadow-xl shadow-amber-100/50">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-600">
          Sankofa Digital
        </p>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900">
          Teacher Access
        </h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          Enter the teacher PIN to open the control layer. This route is hidden from
          the student-facing navigation.
        </p>
        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          <input
            type="password"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            placeholder="Teacher PIN"
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-base text-slate-900 outline-none transition focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-slate-900 px-4 py-4 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? "Opening..." : "Open Teacher Control"}
          </button>
          {error ? <div className="text-sm font-medium text-red-600">{error}</div> : null}
        </form>
      </div>
    </div>
  );
}

export default function TeacherAccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading teacher access...</div>}>
      <TeacherAccessContent />
    </Suspense>
  );
}
