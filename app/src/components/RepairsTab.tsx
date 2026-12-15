"use client";

import { useEffect, useState } from "react";
import { formatDateTime } from "@/lib/logic";
import { RepairIssue, RepairStatus } from "@/lib/types";

const REPAIR_OPTIONS: { value: RepairStatus; label: string; activeClasses: string }[] = [
  {
    value: "reported",
    label: "Reported",
    activeClasses:
      "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700",
  },
  {
    value: "fixed",
    label: "Fixed",
    activeClasses:
      "bg-green-100 text-green-800 border-green-300 dark:bg-green-950 dark:text-green-200 dark:border-green-700",
  },
];

interface RepairsTabProps {
  householdId?: string;
  repairs: RepairIssue[];
  simulatedHoursOffset: number;
  forceGarbageEve: boolean;
  onSetRepairStatus: (repairId: string, status: RepairStatus) => void;
  onAddRepair: (title: string, location: string) => void;
  onToggleSimulatedHours: () => void;
  onToggleForceGarbageEve: () => void;
  onResetSampleData: () => void;
}

function RepairStatusPicker({
  repair,
  onSelect,
}: {
  repair: RepairIssue;
  onSelect: (status: RepairStatus) => void;
}) {
  return (
    <div
      role="group"
      aria-label={`Status for ${repair.title}`}
      className="mt-2 grid grid-cols-2 gap-1.5"
    >
      {REPAIR_OPTIONS.map((opt) => {
        const isActive = repair.status === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(opt.value)}
            className={
              isActive
                ? `rounded-lg border py-1 text-[11px] font-semibold ${opt.activeClasses}`
                : "rounded-lg border border-gray-200 bg-gray-50 py-1 text-[11px] font-medium text-gray-600 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-700"
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/** Repairs tab: landlord phone contact, inline repair submission, active issues, and repair history dropdown. */
export default function RepairsTab({
  householdId = "default",
  repairs,
  simulatedHoursOffset,
  forceGarbageEve,
  onSetRepairStatus,
  onAddRepair,
  onToggleSimulatedHours,
  onToggleForceGarbageEve,
  onResetSampleData,
}: RepairsTabProps) {
  const storageKey = `houseflow_landlord_phone_${householdId}`;
  const [landlordPhone, setLandlordPhone] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [editingPhone, setEditingPhone] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [repairTitle, setRepairTitle] = useState("");
  const [repairLocation, setRepairLocation] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(storageKey) ?? "";
      setLandlordPhone(saved);
      setPhoneInput(saved);
      setEditingPhone(!saved);
    } catch {
      setEditingPhone(true);
    }
  }, [storageKey]);

  const activeRepairs = repairs.filter((r) => r.status !== "fixed");
  const historyRepairs = repairs
    .filter((r) => r.status === "fixed")
    .sort((a, b) => {
      const aTime = Date.parse(a.fixedAt ?? a.reportedAt);
      const bTime = Date.parse(b.fixedAt ?? b.reportedAt);
      return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
    });

  function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = phoneInput.trim();
    setLandlordPhone(trimmed);
    setEditingPhone(!trimmed);
    setCopiedPhone(false);
    if (typeof window !== "undefined") {
      try {
        if (trimmed) {
          window.localStorage.setItem(storageKey, trimmed);
        } else {
          window.localStorage.removeItem(storageKey);
        }
      } catch {
        // Ignore storage errors cleanly.
      }
    }
  }

  async function handleCopyPhone() {
    if (!landlordPhone) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(landlordPhone);
      }
      setCopiedPhone(true);
    } catch {
      // Ignore clipboard failures cleanly.
    }
  }

  function handleRepairSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = repairTitle.trim();
    if (!trimmed) return;
    onAddRepair(trimmed, repairLocation.trim() || "Common Area");
    setRepairTitle("");
    setRepairLocation("");
  }

  const telHref = landlordPhone.replace(/[^\d+]/g, "");

  return (
    <section aria-label="Repairs tab" className="space-y-3">
      {/* Landlord Contact at top */}
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 dark:border-teal-900 dark:bg-teal-950/40">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-bold">Landlord Contact</h2>
            <p className="text-[11px] text-gray-600 dark:text-slate-300">
              Quick number for urgent house repairs
            </p>
          </div>
          {landlordPhone && !editingPhone && (
            <button
              type="button"
              onClick={() => {
                setPhoneInput(landlordPhone);
                setEditingPhone(true);
              }}
              className="rounded-lg border border-teal-300 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-teal-900 hover:bg-white dark:border-teal-700 dark:bg-slate-800 dark:text-teal-200"
            >
              Edit
            </button>
          )}
        </div>

        {editingPhone || !landlordPhone ? (
          <form onSubmit={handleSavePhone} className="mt-2.5 flex gap-1.5">
            <input
              type="tel"
              aria-label="Landlord phone number"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="(509) 555-0142"
              className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
            >
              Save
            </button>
          </form>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-2">
            <a
              href={telHref ? `tel:${telHref}` : undefined}
              className="text-sm font-bold text-teal-900 underline decoration-dotted dark:text-teal-200"
            >
              {landlordPhone}
            </a>
            <div className="flex shrink-0 items-center gap-1.5">
              {telHref && (
                <a
                  href={`tel:${telHref}`}
                  className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
                >
                  Call
                </a>
              )}
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                className="rounded-lg border border-teal-300 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-teal-900 hover:bg-white dark:border-teal-700 dark:bg-slate-800 dark:text-teal-200"
              >
                {copiedPhone ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Type in the issue you are having */}
      <form
        onSubmit={handleRepairSubmit}
        aria-label="Report a repair issue"
        className="space-y-2.5 rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
      >
        <div>
          <h2 className="text-[13px] font-bold">Report a Repair Issue</h2>
          <p className="text-[11px] text-gray-500 dark:text-slate-400">
            Logs the date &amp; time and stays active until marked fixed.
          </p>
        </div>
        <input
          type="text"
          aria-label="Repair issue title"
          value={repairTitle}
          onChange={(e) => setRepairTitle(e.target.value)}
          placeholder="What issue are you having? (e.g., Leaky kitchen sink)"
          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
        <input
          type="text"
          aria-label="Repair location"
          value={repairLocation}
          onChange={(e) => setRepairLocation(e.target.value)}
          placeholder="Room / Location (e.g., Kitchen)"
          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
        >
          Save Issue
        </button>
      </form>

      {/* Active Reported Issues */}
      <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[13px] font-bold">Repairs &amp; Landlord Log</h2>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">
              Remains here until resolved
            </p>
          </div>
          <span className="text-[11px] text-gray-500 dark:text-slate-400">
            {activeRepairs.length} active
          </span>
        </div>

        {activeRepairs.length === 0 ? (
          <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
            No active repair issues right now.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-200 dark:divide-slate-700">
            {activeRepairs.map((repair) => (
              <li key={repair.id} className="py-2.5 text-xs">
                <div className="font-semibold">{repair.title}</div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400">
                  {repair.location} · By {repair.loggedByLabel}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400">
                  Reported {formatDateTime(repair.reportedAt)}
                </div>
                <RepairStatusPicker
                  repair={repair}
                  onSelect={(status) => onSetRepairStatus(repair.id, status)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Repair History Dropdown */}
      <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
        <button
          type="button"
          aria-expanded={historyOpen}
          onClick={() => setHistoryOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div>
            <h2 className="text-[13px] font-bold">Repair History</h2>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">
              See when issues were reported and fixed over time
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800 dark:bg-green-950 dark:text-green-200">
              {historyRepairs.length} fixed
            </span>
            <span
              aria-hidden="true"
              className="text-xs font-semibold text-gray-500 dark:text-slate-400"
            >
              {historyOpen ? "▲" : "▼"}
            </span>
          </div>
        </button>

        {historyOpen && (
          <div className="mt-2.5 border-t border-gray-200 pt-2 dark:border-slate-700">
            {historyRepairs.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Fixed issues will appear here for reference.
              </p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                {historyRepairs.map((repair) => (
                  <li key={repair.id} className="py-2.5 text-xs">
                    <div className="font-semibold">{repair.title}</div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">
                      {repair.location} · By {repair.loggedByLabel}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">
                      Reported {formatDateTime(repair.reportedAt)}
                      {repair.fixedAt
                        ? ` · Fixed ${formatDateTime(repair.fixedAt)}`
                        : ""}
                    </div>
                    <RepairStatusPicker
                      repair={repair}
                      onSelect={(status) => onSetRepairStatus(repair.id, status)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Demo / Reminder Preview Controls for v1 browser testing */}
      <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="text-[13px] font-bold">Reminder Preview Controls</h2>
        <p className="mt-0.5 text-[11px] text-gray-500 dark:text-slate-400">
          Test time-based reminders immediately in v1 without waiting.
        </p>

        <div className="mt-2.5 space-y-2">
          <button
            type="button"
            onClick={onToggleSimulatedHours}
            className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
          >
            <span>Fast-forward dish timer (+3h)</span>
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {simulatedHoursOffset > 0 ? "ON (+3h)" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleForceGarbageEve}
            className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
          >
            <span>Preview Trash Night reminder</span>
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {forceGarbageEve ? "ON" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetSampleData}
            className="w-full rounded-xl border border-gray-200 bg-gray-100 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
          >
            Reset Sample Data
          </button>
        </div>
      </div>
    </section>
  );
}
