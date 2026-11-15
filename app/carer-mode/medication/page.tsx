"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { loadSharedItems, saveSharedItems } from "../../lib/shared-data-client";
import { CARER_MODE_SESSION_KEY } from "../../../lib/carer-mode";

type MedicationItem = {
  id: string;
  medicationName: string;
  dosage: string;
  time: string;
  notes: string;
  lastTaken: string | null;
  taken: boolean;
  [field: string]: unknown;
};

type MedicationFormState = {
  medicationName: string;
  dosage: string;
  time: string;
  notes: string;
};

const STORAGE_KEY = "calm-companion-medication";
const timeOrder = ["Morning", "Afternoon", "Evening", "Bedtime"];
const emptyForm: MedicationFormState = {
  medicationName: "",
  dosage: "",
  time: "",
  notes: "",
};

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function CarerMedicationPage() {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [items, setItems] = useState<MedicationItem[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formData, setFormData] = useState<MedicationFormState>(emptyForm);

  useEffect(() => {
    if (window.sessionStorage.getItem(CARER_MODE_SESSION_KEY) !== "true") {
      router.replace("/carer-mode");
      return;
    }

    setIsAuthorized(true);
  }, [router]);

  useEffect(() => {
    if (!isAuthorized) {
      return;
    }

    loadSharedItems<unknown>("medication", STORAGE_KEY)
      .then((loadedItems) => {
        const normalizedItems = loadedItems
          .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
          .map((raw) => ({
            ...raw,
            id: typeof raw.id === "string" ? raw.id : createId(),
            medicationName:
              typeof raw.medicationName === "string"
                ? raw.medicationName
                : typeof raw.name === "string"
                  ? raw.name
                  : "",
            dosage: typeof raw.dosage === "string" ? raw.dosage : "",
            time: typeof raw.time === "string" ? raw.time : "",
            notes: typeof raw.notes === "string" ? raw.notes : "",
            lastTaken: typeof raw.lastTaken === "string" ? raw.lastTaken : null,
            taken: typeof raw.taken === "boolean" ? raw.taken : false,
          }));
        setItems(normalizedItems);
      })
      .catch(() => setLoadError(true))
      .finally(() => setHasLoaded(true));
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized || !hasLoaded || loadError) {
      return;
    }

    void saveSharedItems("medication", items);
  }, [hasLoaded, isAuthorized, items, loadError]);

  function closeForm() {
    setFormData(emptyForm);
    setEditingItemId(null);
    setIsFormOpen(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const medicationName = formData.medicationName.trim();
    const dosage = formData.dosage.trim();
    const time = formData.time;
    const notes = formData.notes.trim();

    if (!medicationName || !dosage || !time) {
      return;
    }

    if (editingItemId) {
      setItems((current) =>
        current.map((item) =>
          item.id === editingItemId ? { ...item, medicationName, dosage, time, notes } : item,
        ),
      );
    } else {
      setItems((current) => [
        ...current,
        {
          id: createId(),
          medicationName,
          dosage,
          time,
          notes,
          lastTaken: null,
          taken: false,
        },
      ]);
    }

    closeForm();
  }

  function startEdit(item: MedicationItem) {
    setEditingItemId(item.id);
    setFormData({
      medicationName: item.medicationName,
      dosage: item.dosage,
      time: item.time,
      notes: item.notes,
    });
    setIsFormOpen(true);
  }

  function deleteMedication(item: MedicationItem) {
    if (!window.confirm(`Delete ${item.medicationName || "this medication"}?`)) {
      return;
    }

    setItems((current) => current.filter((entry) => entry.id !== item.id));
  }

  const groupedItems = timeOrder.map((time) => ({
    time,
    items: items
      .filter((item) => item.time === time)
      .sort((left, right) => left.medicationName.localeCompare(right.medicationName)),
  }));
  const otherItems = items.filter((item) => !timeOrder.includes(item.time));
  const today = new Date().toISOString().slice(0, 10);

  function isTakenToday(item: MedicationItem) {
    return !!item.lastTaken && item.lastTaken === today;
  }

  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)]">
        <p role="status" className="mx-auto max-w-3xl text-xl font-semibold text-slate-700">
          Checking Carer Mode access...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-base font-semibold text-slate-600">Carer Mode</p>
            <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Manage Medication</h1>
            <p className="mt-3 text-lg text-slate-600">Add, update, and organize medication details.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isFormOpen) {
                closeForm();
              } else {
                setFormData(emptyForm);
                setEditingItemId(null);
                setIsFormOpen(true);
              }
            }}
            disabled={!hasLoaded || loadError}
            className="rounded-2xl bg-sky-700 px-5 py-4 text-lg font-semibold text-white shadow-sm transition hover:bg-sky-800 focus:outline-none focus:ring-4 focus:ring-sky-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isFormOpen ? "Close form" : "+ Add Medication"}
          </button>
        </header>

        {loadError ? (
          <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 text-lg font-semibold text-red-900">
            Medication could not be loaded. Your saved records have not been changed.
          </p>
        ) : null}

        {isFormOpen ? (
          <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">
              {editingItemId ? "Edit Medication" : "Add Medication"}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="carer-medication-name" className="mb-2 block text-lg font-semibold text-slate-800">
                  Medication name
                </label>
                <input
                  id="carer-medication-name"
                  value={formData.medicationName}
                  onChange={(event) => setFormData((current) => ({ ...current, medicationName: event.target.value }))}
                  required
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-lg focus:border-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-100"
                />
              </div>
              <div>
                <label htmlFor="carer-medication-dosage" className="mb-2 block text-lg font-semibold text-slate-800">
                  Dosage
                </label>
                <input
                  id="carer-medication-dosage"
                  value={formData.dosage}
                  onChange={(event) => setFormData((current) => ({ ...current, dosage: event.target.value }))}
                  required
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-lg focus:border-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-100"
                  placeholder="1 tablet"
                />
              </div>
              <div>
                <label htmlFor="carer-medication-time" className="mb-2 block text-lg font-semibold text-slate-800">
                  Time of day
                </label>
                <select
                  id="carer-medication-time"
                  value={formData.time}
                  onChange={(event) => setFormData((current) => ({ ...current, time: event.target.value }))}
                  required
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-lg focus:border-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-100"
                >
                  <option value="">Select time of day</option>
                  {timeOrder.map((time) => <option key={time} value={time}>{time}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="carer-medication-notes" className="mb-2 block text-lg font-semibold text-slate-800">
                  Notes
                </label>
                <textarea
                  id="carer-medication-notes"
                  rows={2}
                  value={formData.notes}
                  onChange={(event) => setFormData((current) => ({ ...current, notes: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-lg focus:border-sky-600 focus:outline-none focus:ring-4 focus:ring-sky-100"
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="submit" className="rounded-2xl bg-slate-900 px-6 py-4 text-lg font-bold text-white focus:outline-none focus:ring-4 focus:ring-slate-300">
                {editingItemId ? "Save changes" : "Save medication"}
              </button>
              <button type="button" onClick={closeForm} className="rounded-2xl border border-slate-300 bg-white px-6 py-4 text-lg font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200">
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {!hasLoaded && !loadError ? (
          <p role="status" className="rounded-3xl bg-white p-8 text-center text-xl font-semibold text-slate-700">Loading medications...</p>
        ) : null}

        {hasLoaded && !loadError && items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-xl font-semibold text-slate-700">
            No medications added yet.
          </p>
        ) : null}

        {hasLoaded && !loadError ? groupedItems.map(({ time, items: groupItems }) => (
          <section key={time} aria-label={`${time} medications`} className="space-y-4">
            <div className="flex items-baseline gap-4 border-b-2 border-slate-200 pb-3">
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">{time}</h2>
              <p className="text-lg text-slate-600">{groupItems.length} {groupItems.length === 1 ? "medication" : "medications"}</p>
            </div>
            {groupItems.length === 0 ? (
              <p className="text-lg text-slate-500">No medications scheduled for {time.toLowerCase()}.</p>
            ) : groupItems.map((item) => (
              <article key={item.id} className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-2xl font-bold text-slate-900">{item.medicationName || "Unnamed medication"}</h3>
                    <span className={`rounded-full px-3 py-1 text-base font-semibold ${isTakenToday(item) ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                      {isTakenToday(item) ? "Taken today" : "Not taken today"}
                    </span>
                  </div>
                  <p className="mt-2 text-lg text-slate-700">{item.dosage || "No dosage entered"}</p>
                  <p className="mt-1 text-base text-slate-600">{item.notes || "No additional notes."}</p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={() => startEdit(item)} className="rounded-2xl border border-slate-300 bg-white px-6 py-4 text-lg font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200">
                    Edit
                  </button>
                  <button type="button" onClick={() => deleteMedication(item)} className="rounded-2xl border border-red-300 bg-white px-6 py-4 text-lg font-semibold text-red-800 hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-200">
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </section>
        )) : null}

        {hasLoaded && !loadError && otherItems.length > 0 ? (
          <section aria-label="Other medication times" className="space-y-4">
            <h2 className="border-b-2 border-slate-200 pb-3 text-3xl font-bold text-slate-900">Other</h2>
            {otherItems.map((item) => (
              <article key={item.id} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-2xl font-bold">{item.medicationName || "Unnamed medication"}</h3>
                  <p className="mt-2 text-lg">{item.time || "Time not set"} · {item.dosage || "No dosage entered"}</p>
                  <p className="mt-1 text-slate-600">{item.notes || "No additional notes."}</p>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => startEdit(item)} className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-lg font-semibold">Edit</button>
                  <button type="button" onClick={() => deleteMedication(item)} className="rounded-2xl border border-red-300 bg-white px-5 py-3 text-lg font-semibold text-red-800">Delete</button>
                </div>
              </article>
            ))}
          </section>
        ) : null}

        <Link href="/carer-mode" className="w-fit rounded-full bg-slate-900 px-5 py-3 text-lg font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-4 focus:ring-slate-300">
          Back to Carer Mode
        </Link>
      </div>
    </main>
  );
}
