"use client";

import {
  DAY_NAMES,
  DISHWASHER_CHORE_TITLE,
  SUNDAY_GARBAGE_CHORE_TITLE,
  WEEKLY_HOUSE_CHORES,
  formatElapsed,
  getChoreChecklist,
  getChoreScheduleInfo,
  getGarbageChoreScheduleInfo,
  getNextAssigneeLabel,
} from "@/lib/logic";
import { Chore, DayOfWeek } from "@/lib/types";
import StatusPill from "./StatusPill";

interface ChoresTabProps {
  chores: Chore[];
  memberLabels: string[];
  weekNumber: number;
  garbageDay: DayOfWeek;
  nowMs?: number;
  onCycleChore: (choreId: string) => void;
  onAdvanceWeek: () => void;
  onChangeGarbageDay: (day: DayOfWeek) => void;
  onOpenAddChore: () => void;
  onSyncStandardWeeklyChores?: () => void;
}

function ChoreScheduleAndChecklist({
  chore,
  garbageDay,
  nowMs,
}: {
  chore: Chore;
  garbageDay: DayOfWeek;
  nowMs: number;
}) {
  const isGarbageChore =
    chore.area === "trash" ||
    chore.title.trim().toLowerCase() ===
      SUNDAY_GARBAGE_CHORE_TITLE.toLowerCase();
  const schedule = isGarbageChore
    ? getGarbageChoreScheduleInfo(chore.completedAt, garbageDay, nowMs)
    : getChoreScheduleInfo(chore.completedAt, nowMs);
  const checklist = getChoreChecklist(chore);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
        <span className="text-gray-600 dark:text-slate-300">
          Last cleaned: <strong>{schedule.lastCleanedLabel}</strong>
        </span>
        <span className="text-gray-400 dark:text-slate-500">·</span>
        <span
          className={
            schedule.isOverdue
              ? "font-semibold text-red-700 dark:text-red-300"
              : "font-semibold text-teal-800 dark:text-teal-300"
          }
        >
          {schedule.nextDueLabel}
        </span>
      </div>

      {chore.status === "in_progress" && checklist.length > 0 && (
        <ul
          aria-label={`${chore.title} checklist`}
          className="space-y-0.5 rounded-xl bg-gray-50 px-2.5 py-1.5 text-[11px] text-gray-600 dark:bg-slate-900/60 dark:text-slate-300"
        >
          {checklist.map((step) => (
            <li key={step} className="flex items-start gap-1.5">
              <span aria-hidden="true" className="text-teal-700 dark:text-teal-300">
                •
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Chores tab: weekly cleaning rotation, 7-day countdowns, per-category checklists, and garbage day. */
export default function ChoresTab({
  chores,
  memberLabels,
  weekNumber,
  garbageDay,
  nowMs,
  onCycleChore,
  onAdvanceWeek,
  onChangeGarbageDay,
  onOpenAddChore,
  onSyncStandardWeeklyChores,
}: ChoresTabProps) {
  const effectiveNowMs = nowMs ?? Date.now();
  const weeklyChores = chores.filter((c) => c.isWeeklyRotation);
  const dishwasherChore = chores.find(
    (c) =>
      !c.isWeeklyRotation &&
      c.title.trim().toLowerCase() === DISHWASHER_CHORE_TITLE.toLowerCase()
  );
  const customChores = chores.filter(
    (c) =>
      !c.isWeeklyRotation &&
      c.title.trim().toLowerCase() !== DISHWASHER_CHORE_TITLE.toLowerCase()
  );
  const completedWeeklyCount = weeklyChores.filter(
    (c) => c.status === "completed"
  ).length;
  const weeklyProgressPercent =
    weeklyChores.length > 0
      ? Math.round((completedWeeklyCount / weeklyChores.length) * 100)
      : 0;

  const standardTitleSet = new Set(
    WEEKLY_HOUSE_CHORES.map((template) => template.title.toLowerCase())
  );
  const existingWeeklyTitles = new Set(
    weeklyChores.map((c) => c.title.trim().toLowerCase())
  );
  const needsStandardSync =
    weeklyChores.length !== WEEKLY_HOUSE_CHORES.length ||
    WEEKLY_HOUSE_CHORES.some(
      (template) => !existingWeeklyTitles.has(template.title.toLowerCase())
    ) ||
    weeklyChores.some((c) => !standardTitleSet.has(c.title.trim().toLowerCase()));

  return (
    <section aria-label="Chores tab" className="space-y-3">
      {dishwasherChore && (
        <div
          aria-label="Run Dishwasher card"
          className={
            dishwasherChore.status === "in_progress"
              ? "rounded-2xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-800 dark:bg-amber-950/40"
              : dishwasherChore.status === "completed"
              ? "rounded-2xl border border-green-300 bg-green-50 p-3.5 dark:border-green-800 dark:bg-green-950/40"
              : "rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-[13px] font-bold">Run Dishwasher</h2>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-slate-700 dark:text-slate-300">
                  As needed
                </span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-slate-300">
                {dishwasherChore.status === "in_progress"
                  ? "Currently running — hold off on adding dirty dishes."
                  : dishwasherChore.status === "completed"
                  ? `Cycle done${
                      dishwasherChore.completedAt
                        ? ` (${formatElapsed(dishwasherChore.completedAt, effectiveNowMs)})`
                        : ""
                    } — unload reminder sent to the house.`
                  : "Run whenever full — alerts housemates while running."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCycleChore(dishwasherChore.id)}
              className={
                dishwasherChore.status === "in_progress"
                  ? "shrink-0 rounded-lg bg-amber-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-800 dark:bg-amber-400 dark:text-amber-950"
                  : dishwasherChore.status === "completed"
                  ? "shrink-0 rounded-lg border border-green-300 bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-green-900 hover:bg-white dark:border-green-700 dark:bg-slate-800 dark:text-green-200"
                  : "shrink-0 rounded-lg bg-teal-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
              }
            >
              {dishwasherChore.status === "in_progress"
                ? "Done · Send Unload Reminder"
                : dishwasherChore.status === "completed"
                ? "Mark Unloaded"
                : "Start Dishwasher"}
            </button>
          </div>
          {dishwasherChore.status === "in_progress" && (
            <ul
              aria-label="Run Dishwasher checklist"
              className="mt-2 space-y-0.5 rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] text-gray-700 dark:bg-slate-900/60 dark:text-slate-200"
            >
              {getChoreChecklist(dishwasherChore).map((step) => (
                <li key={step} className="flex items-start gap-1.5">
                  <span
                    aria-hidden="true"
                    className="text-amber-700 dark:text-amber-300"
                  >
                    •
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-bold">Weekly House &amp; Exterior</h2>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">
              Week {weekNumber} · {completedWeeklyCount}/{weeklyChores.length} completed · Weekly reminders active
            </p>
          </div>
          <button
            type="button"
            onClick={onAdvanceWeek}
            className="shrink-0 rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-800 hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
          >
            Advance Week
          </button>
        </div>

        <div
          role="progressbar"
          aria-label="Weekly chores progress"
          aria-valuemin={0}
          aria-valuemax={weeklyChores.length}
          aria-valuenow={completedWeeklyCount}
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700"
        >
          <div
            className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
            style={{ width: `${weeklyProgressPercent}%` }}
          />
        </div>

        {onSyncStandardWeeklyChores && needsStandardSync && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-2.5 py-2 text-[11px] dark:border-teal-900 dark:bg-teal-950/40">
            <span className="text-teal-950 dark:text-teal-200">
              Update to the standard weekly chores
            </span>
            <button
              type="button"
              onClick={onSyncStandardWeeklyChores}
              className="shrink-0 rounded-lg bg-teal-700 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
            >
              Sync weekly list
            </button>
          </div>
        )}

        <ul className="mt-2 divide-y divide-gray-200 dark:divide-slate-700">
          {weeklyChores.map((chore) => (
            <li key={chore.id} className="space-y-1.5 py-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{chore.title}</div>
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">
                    {chore.assignedToLabel} → Next:{" "}
                    {getNextAssigneeLabel(chore, memberLabels)}
                  </div>
                </div>
                <StatusPill
                  status={chore.status}
                  onClick={() => onCycleChore(chore.id)}
                  ariaLabel={`${chore.title}: ${chore.status}`}
                />
              </div>
              <ChoreScheduleAndChecklist
                chore={chore}
                garbageDay={garbageDay}
                nowMs={effectiveNowMs}
              />
            </li>
          ))}
        </ul>

        <div className="mt-2.5 flex items-center justify-between border-t border-gray-200 pt-2.5 text-xs dark:border-slate-700">
          <label
            htmlFor="garbage-day-select"
            className="font-medium text-gray-700 dark:text-slate-300"
          >
            Garbage Pickup Day
          </label>
          <select
            id="garbage-day-select"
            value={garbageDay}
            onChange={(e) =>
              onChangeGarbageDay(Number(e.target.value) as DayOfWeek)
            }
            className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
          >
            {DAY_NAMES.map((dayName, idx) => (
              <option key={dayName} value={idx}>
                {dayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {customChores.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-bold">Added Household Chores</h2>
            <span className="text-[11px] text-gray-500 dark:text-slate-400">
              {customChores.length} total
            </span>
          </div>
          <ul className="mt-2 divide-y divide-gray-200 dark:divide-slate-700">
            {customChores.map((chore) => (
              <li key={chore.id} className="space-y-1.5 py-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{chore.title}</div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">
                      {chore.area} · {chore.assignedToLabel}
                    </div>
                  </div>
                  <StatusPill
                    status={chore.status}
                    onClick={() => onCycleChore(chore.id)}
                  />
                </div>
                <ChoreScheduleAndChecklist
                chore={chore}
                garbageDay={garbageDay}
                nowMs={effectiveNowMs}
              />
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={onOpenAddChore}
        className="w-full rounded-xl bg-teal-700 py-2.5 text-[13px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
      >
        + Add Chore
      </button>
    </section>
  );
}
