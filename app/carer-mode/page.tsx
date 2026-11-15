"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { CARER_MODE_SESSION_KEY, DEFAULT_CARER_PIN } from "../../lib/carer-mode";

const carerActions = [
  { href: "/carer-mode/medication", label: "Manage Medication", icon: "💊", color: "bg-emerald-100" },
  { href: "/routine", label: "Manage Daily Routine", icon: "📋", color: "bg-sky-100" },
  { href: "/family", label: "Manage Family Contacts", icon: "👨‍👩‍👧", color: "bg-amber-100" },
  { href: "/memory-book", label: "Manage Memory Book", icon: "📖", color: "bg-rose-100" },
];

export default function CarerModePage() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [pin, setPin] = useState("");
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsUnlocked(window.sessionStorage.getItem(CARER_MODE_SESSION_KEY) === "true");
    setIsReady(true);
  }, []);

  function handlePinSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pin !== DEFAULT_CARER_PIN) {
      setPin("");
      setHasError(true);
      return;
    }

    window.sessionStorage.setItem(CARER_MODE_SESSION_KEY, "true");
    setHasError(false);
    setIsUnlocked(true);
  }

  function lockCarerMode() {
    window.sessionStorage.removeItem(CARER_MODE_SESSION_KEY);
    setPin("");
    setHasError(false);
    setIsUnlocked(false);
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        {!isReady ? (
          <p role="status" className="text-xl font-semibold text-slate-700">Checking Carer Mode...</p>
        ) : !isUnlocked ? (
          <section className="mx-auto w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
            <p className="text-base font-semibold text-slate-600">Carer Mode</p>
            <h1 className="mt-2 text-4xl font-bold text-slate-900">Enter your PIN</h1>
            <p className="mt-3 text-lg text-slate-600">Enter the four-digit PIN to continue.</p>
            <form onSubmit={handlePinSubmit} className="mt-7 space-y-5">
              <label htmlFor="carer-pin" className="block text-lg font-semibold text-slate-800">
                PIN
              </label>
              <input
                id="carer-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                autoComplete="off"
                value={pin}
                onChange={(event) => {
                  setPin(event.target.value.replace(/\D/g, "").slice(0, 4));
                  setHasError(false);
                }}
                required
                aria-invalid={hasError}
                aria-describedby={hasError ? "carer-pin-error" : undefined}
                className="w-full rounded-2xl border border-slate-300 bg-white px-5 py-5 text-center text-3xl tracking-[0.3em] text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-100"
              />
              {hasError ? (
                <p id="carer-pin-error" role="alert" className="text-lg font-semibold text-red-700">
                  Incorrect PIN. Please try again.
                </p>
              ) : null}
              <button
                type="submit"
                className="w-full rounded-2xl bg-sky-800 px-6 py-5 text-xl font-bold text-white transition hover:bg-sky-900 focus:outline-none focus:ring-4 focus:ring-sky-300"
              >
                Continue
              </button>
            </form>
            <Link href="/" className="mt-6 inline-block text-lg font-semibold text-slate-700 underline underline-offset-4">
              Back Home
            </Link>
          </section>
        ) : (
          <>
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-3">
                <p className="text-base font-semibold text-slate-600">Carer Mode</p>
                <h1 className="text-4xl font-bold sm:text-5xl">Manage Calm Companion</h1>
              </div>
              <button
                type="button"
                onClick={lockCarerMode}
                className="w-fit rounded-xl border border-slate-300 bg-white px-5 py-3 text-lg font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-sky-300"
              >
                Lock
              </button>
            </header>

            <nav aria-label="Carer tools" className="grid gap-5 sm:grid-cols-2 sm:gap-6">
              {carerActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className={`flex min-h-40 items-center gap-5 rounded-3xl border border-slate-200 ${action.color} p-6 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-4 focus:ring-sky-400 sm:min-h-44 sm:p-8`}
                >
                  <span aria-hidden="true" className="shrink-0 text-5xl sm:text-6xl">
                    {action.icon}
                  </span>
                  <span className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                    {action.label}
                  </span>
                </Link>
              ))}
            </nav>

            <Link
              href="/"
              className="w-fit rounded-full bg-slate-900 px-5 py-3 text-lg font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-4 focus:ring-slate-300"
            >
              Back Home
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
