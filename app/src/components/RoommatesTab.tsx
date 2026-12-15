"use client";

import { useEffect, useState } from "react";

interface RoommatesTabProps {
  householdId?: string;
  memberLabels: string[];
  activeMemberLabel: string;
  onAddRoommate: (name: string) => void;
  onRenameRoommate: (oldName: string, newName: string) => void;
  onRemoveRoommate: (name: string) => void;
  onSelectActiveMember: (name: string) => void;
}

type PhoneBook = Record<string, string>;

function readPhoneBook(storageKey: string): PhoneBook {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    return parsed as PhoneBook;
  } catch {
    return {};
  }
}

function writePhoneBook(storageKey: string, phones: PhoneBook): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(phones));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

/** Roommates tab: manage customizable roommate names and phone numbers for the house. */
export default function RoommatesTab({
  householdId = "default",
  memberLabels,
  activeMemberLabel,
  onAddRoommate,
  onRenameRoommate,
  onRemoveRoommate,
  onSelectActiveMember,
}: RoommatesTabProps) {
  const storageKey = `houseflow_roommate_phones_${householdId}`;
  const [phones, setPhones] = useState<PhoneBook>({});
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [editingTarget, setEditingTarget] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    setPhones(readPhoneBook(storageKey));
  }, [storageKey]);

  function updatePhones(next: PhoneBook) {
    setPhones(next);
    writePhoneBook(storageKey, next);
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedPhone = newPhone.trim();
    if (!trimmedName) {
      setFormError("Enter a roommate name.");
      return;
    }
    const exists = memberLabels.some(
      (label) => label.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (exists) {
      setFormError(`"${trimmedName}" is already in the roommate list.`);
      return;
    }

    onAddRoommate(trimmedName);
    if (trimmedPhone) {
      updatePhones({ ...phones, [trimmedName]: trimmedPhone });
    }
    setNewName("");
    setNewPhone("");
    setFormError(null);
  }

  function startEditing(label: string) {
    setEditingTarget(label);
    setEditName(label);
    setEditPhone(phones[label] ?? "");
    setEditError(null);
  }

  function handleEditSave(e: React.FormEvent, originalLabel: string) {
    e.preventDefault();
    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();
    if (!trimmedName) {
      setEditError("Name cannot be empty.");
      return;
    }
    const duplicate = memberLabels.some(
      (label) =>
        label !== originalLabel &&
        label.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      setEditError(`"${trimmedName}" is already in the roommate list.`);
      return;
    }

    if (trimmedName !== originalLabel) {
      onRenameRoommate(originalLabel, trimmedName);
    }

    const nextPhones = { ...phones };
    if (trimmedName !== originalLabel) {
      delete nextPhones[originalLabel];
    }
    if (trimmedPhone) {
      nextPhones[trimmedName] = trimmedPhone;
    } else {
      delete nextPhones[trimmedName];
    }
    updatePhones(nextPhones);
    setEditingTarget(null);
    setEditError(null);
  }

  function handleRemove(label: string) {
    if (memberLabels.length <= 1) return;
    onRemoveRoommate(label);
    if (label in phones) {
      const nextPhones = { ...phones };
      delete nextPhones[label];
      updatePhones(nextPhones);
    }
    if (editingTarget === label) {
      setEditingTarget(null);
    }
  }

  return (
    <section aria-label="Roommates tab" className="space-y-3">
      <div className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-bold">House Roommates</h2>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">
              Customize names &amp; phone numbers for chores and contact
            </p>
          </div>
          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-900 dark:bg-teal-950 dark:text-teal-200">
            {memberLabels.length} {memberLabels.length === 1 ? "member" : "members"}
          </span>
        </div>

        <ul className="mt-2.5 divide-y divide-gray-200 dark:divide-slate-700">
          {memberLabels.map((label) => {
            const phone = phones[label] ?? "";
            const telHref = phone.replace(/[^\d+]/g, "");
            const isActive = label === activeMemberLabel;
            const isEditing = editingTarget === label;

            return (
              <li key={label} className="py-2.5 text-xs">
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleEditSave(e, label)}
                    className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/50 p-2.5 dark:border-teal-900 dark:bg-slate-900/60"
                  >
                    <input
                      type="text"
                      aria-label={`Edit name for ${label}`}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Roommate name"
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="tel"
                      aria-label={`Edit phone for ${label}`}
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Phone number (e.g., (509) 555-0199)"
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                    {editError && (
                      <p className="text-[11px] text-red-700 dark:text-red-300">
                        {editError}
                      </p>
                    )}
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingTarget(null)}
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold">{label}</span>
                        {isActive && (
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-900 dark:bg-teal-950 dark:text-teal-200">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500 dark:text-slate-400">
                        {phone ? (
                          <a
                            href={telHref ? `tel:${telHref}` : undefined}
                            className="font-medium text-teal-800 underline decoration-dotted dark:text-teal-300"
                          >
                            {phone}
                          </a>
                        ) : (
                          "No phone number added"
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectActiveMember(label)}
                          aria-label={`Switch to ${label}`}
                          className="rounded-lg border border-gray-200 bg-gray-100 px-2 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                        >
                          Use
                        </button>
                      )}
                      {phone && telHref && (
                        <a
                          href={`tel:${telHref}`}
                          className="rounded-lg bg-teal-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
                        >
                          Call
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditing(label)}
                        aria-label={`Edit ${label}`}
                        className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
                      >
                        Edit
                      </button>
                      {memberLabels.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemove(label)}
                          aria-label={`Remove ${label}`}
                          className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Add Roommate Form */}
      <form
        onSubmit={handleAddSubmit}
        aria-label="Add roommate"
        className="space-y-2.5 rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
      >
        <div>
          <h2 className="text-[13px] font-bold">Add Roommate</h2>
          <p className="text-[11px] text-gray-500 dark:text-slate-400">
            Adds them to your house switcher and weekly chore rotation.
          </p>
        </div>

        <input
          type="text"
          aria-label="Roommate name"
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            if (formError) setFormError(null);
          }}
          placeholder="Name (e.g., Jordan)"
          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
        <input
          type="tel"
          aria-label="Roommate phone"
          value={newPhone}
          onChange={(e) => setNewPhone(e.target.value)}
          placeholder="Phone number (e.g., (509) 555-0199)"
          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
        {formError && (
          <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">
            {formError}
          </p>
        )}
        <button
          type="submit"
          className="w-full rounded-xl bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-teal-950"
        >
          + Add Roommate
        </button>
      </form>
    </section>
  );
}
