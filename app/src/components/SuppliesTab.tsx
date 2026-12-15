"use client";

import { useState } from "react";
import { DraftReminderInput } from "@/lib/aiSchemas";
import {
  DEFAULT_ROOM_SUPPLIES,
  SUPPLY_ROOMS,
  SupplyRoom,
  formatSupplyNoteWithRoom,
  parseSupplyRoomAndNote,
} from "@/lib/logic";
import { SupplyItem, SupplyStatus } from "@/lib/types";

const SUPPLY_STATUS_META: Record<
  SupplyStatus,
  { label: string; badgeClasses: string }
> = {
  stocked: {
    label: "Stocked",
    badgeClasses:
      "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
  },
  low: {
    label: "Low",
    badgeClasses:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
  out: {
    label: "Out",
    badgeClasses:
      "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  },
};

const SUPPLY_CYCLE: Record<SupplyStatus, SupplyStatus> = {
  stocked: "low",
  low: "out",
  out: "stocked",
};

interface SuppliesTabProps {
  supplies: SupplyItem[];
  onSetSupplyStatus: (supplyId: string, nextStatus: SupplyStatus) => void;
  onAddSupply: (name: string, status: SupplyStatus, note: string) => void;
  onDraftReminder?: (input: DraftReminderInput) => void;
}

/** Supplies tab: view household consumables grouped by Kitchen, Main Floor Bathroom, Basement Bathroom, and Cleaning Supplies. */
export default function SuppliesTab({
  supplies,
  onSetSupplyStatus,
  onAddSupply,
  onDraftReminder,
}: SuppliesTabProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [room, setRoom] = useState<SupplyRoom>("kitchen");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<SupplyStatus>("low");
  const [note, setNote] = useState("");

  const needRestockCount = supplies.filter((s) => s.status !== "stocked").length;
  const outCount = supplies.filter((s) => s.status === "out").length;
  const lowCount = supplies.filter((s) => s.status === "low").length;
  const stockedCount = supplies.filter((s) => s.status === "stocked").length;

  const groupedByRoom: Record<
    SupplyRoom,
    { item: SupplyItem; cleanNote: string }[]
  > = {
    kitchen: [],
    bathroom_1: [],
    bathroom_2: [],
    cleaning: [],
  };

  for (const item of supplies) {
    const parsed = parseSupplyRoomAndNote(item);
    groupedByRoom[parsed.room].push({ item, cleanNote: parsed.cleanNote });
  }

  function getMissingDefaultsForRoom(targetRoom: SupplyRoom) {
    const existingNames = new Set(
      groupedByRoom[targetRoom].map((entry) => entry.item.name.trim().toLowerCase())
    );
    return DEFAULT_ROOM_SUPPLIES[targetRoom].filter(
      (def) => !existingNames.has(def.name.toLowerCase())
    );
  }

  const totalMissingDefaults = SUPPLY_ROOMS.reduce(
    (sum, r) => sum + getMissingDefaultsForRoom(r.key).length,
    0
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddSupply(trimmed, status, formatSupplyNoteWithRoom(room, note));
    setName("");
    setNote("");
    setStatus("low");
    setRoom("kitchen");
    setShowAdd(false);
  }

  function handleAddMissingDefaults(targetRoom: SupplyRoom) {
    for (const def of getMissingDefaultsForRoom(targetRoom)) {
      onAddSupply(
        def.name,
        "stocked",
        formatSupplyNoteWithRoom(targetRoom, def.defaultNote)
      );
    }
  }

  function handleAddAllMissingDefaults() {
    for (const r of SUPPLY_ROOMS) {
      handleAddMissingDefaults(r.key);
    }
  }

  return (
    <section aria-label="Supplies tab" className="space-y-3">
      <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold">Shared House Supplies</h2>
          <span
            className={
              needRestockCount > 0
                ? "rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                : "rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800 dark:bg-green-950 dark:text-green-200"
            }
          >
            {needRestockCount === 0
              ? "All stocked"
              : `${needRestockCount} need restock`}
          </span>
        </div>

        <div
          aria-label="Supply status summary"
          className="mt-2 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
              Out: {outCount}
            </span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              Low: {lowCount}
            </span>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-800 dark:bg-green-950 dark:text-green-200">
              Stocked: {stockedCount}
            </span>
          </div>
          {supplies.length > 0 && totalMissingDefaults > 0 && (
            <button
              type="button"
              onClick={handleAddAllMissingDefaults}
              className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
            >
              + Add all missing ({totalMissingDefaults})
            </button>
          )}
        </div>
      </div>

      {SUPPLY_ROOMS.map((roomDef) => {
        const roomEntries = groupedByRoom[roomDef.key];
        const roomNeedRestock = roomEntries.filter(
          (entry) => entry.item.status !== "stocked"
        ).length;
        const missingDefaultsCount = getMissingDefaultsForRoom(roomDef.key).length;

        return (
          <div
            key={roomDef.key}
            aria-label={`${roomDef.label} supplies`}
            className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-[13px] font-bold">{roomDef.label}</h3>
                <span className="text-[11px] text-gray-500 dark:text-slate-400">
                  {roomEntries.length}{" "}
                  {roomEntries.length === 1 ? "item" : "items"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {missingDefaultsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleAddMissingDefaults(roomDef.key)}
                    className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
                  >
                    + Add defaults
                  </button>
                )}
                {roomEntries.length > 0 && (
                  <span
                    className={
                      roomNeedRestock > 0
                        ? "rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                        : "rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-800 dark:bg-green-950 dark:text-green-200"
                    }
                  >
                    {roomNeedRestock === 0
                      ? "Stocked"
                      : `${roomNeedRestock} low/out`}
                  </span>
                )}
              </div>
            </div>

            {roomEntries.length === 0 ? (
              <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                No supplies logged for {roomDef.label} yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-gray-200 dark:divide-slate-700">
                {roomEntries.map(({ item, cleanNote }) => {
                  const meta = SUPPLY_STATUS_META[item.status];
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold">{item.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              onSetSupplyStatus(item.id, SUPPLY_CYCLE[item.status])
                            }
                            aria-label={`${item.name} status: ${meta.label}. Tap to cycle`}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClasses}`}
                          >
                            {meta.label}
                          </button>
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400">
                          {cleanNote ? `${cleanNote} · ` : ""}Updated by{" "}
                          {item.updatedByLabel}
                        </div>
                      </div>

                      {item.status === "stocked" ? (
                        <button
                          type="button"
                          onClick={() => onSetSupplyStatus(item.id, "low")}
                          aria-label={`Flag ${item.name} low`}
                          className="shrink-0 rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-800 hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
                        >
                          Flag Low
                        </button>
                      ) : (
                        <div className="flex shrink-0 flex-wrap justify-end gap-1">
                          {item.status === "low" && (
                            <button
                              type="button"
                              onClick={() => onSetSupplyStatus(item.id, "out")}
                              aria-label={`Flag ${item.name} out`}
                              className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
                            >
                              Flag Out
                            </button>
                          )}
                          {onDraftReminder && (
                            <button
                              type="button"
                              aria-label={`Draft reminder for ${item.name} (${roomDef.label})`}
                              onClick={() =>
                                onDraftReminder({
                                  category: "supply",
                                  targetLabel: "House",
                                  itemTitle: `${item.name} (${roomDef.label})`,
                                  contextDetail: cleanNote
                                    ? `${item.status} (${cleanNote})`
                                    : item.status,
                                  tone: "friendly",
                                })
                              }
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                            >
                              Remind
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSetSupplyStatus(item.id, "stocked")}
                            className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
                          >
                            Restocked
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      {showAdd ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-2.5 rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold">Flag Needed Supply</h3>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-[11px] text-gray-500 dark:text-slate-400"
            >
              Cancel
            </button>
          </div>
          <input
            type="text"
            aria-label="Supply item name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Dishwasher pods"
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Supply location"
              value={room}
              onChange={(e) => setRoom(e.target.value as SupplyRoom)}
              className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            >
              {SUPPLY_ROOMS.map((roomOption) => (
                <option key={roomOption.key} value={roomOption.key}>
                  {roomOption.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Supply status"
              value={status}
              onChange={(e) => setStatus(e.target.value as SupplyStatus)}
              className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="low">Low</option>
              <option value="out">Out</option>
              <option value="stocked">Stocked</option>
            </select>
          </div>
          <input
            type="text"
            aria-label="Supply note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note"
            className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
          >
            Save Supply
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="w-full rounded-xl bg-teal-700 py-2.5 text-[13px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
        >
          + Flag Low Supply
        </button>
      )}
    </section>
  );
}
