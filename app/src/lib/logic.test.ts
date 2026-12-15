import { describe, expect, it } from "vitest";
import {
  advanceWeeklyRotation,
  DISH_REMINDER_THRESHOLD_MS,
  getChoreChecklist,
  getChoreScheduleInfo,
  getGarbageChoreScheduleInfo,
  isDishReminderActive,
  isSameCalendarDay,
  resetStaleDailyRules,
} from "./logic";
import { Chore, DishEntry, HouseRule } from "./types";

describe("US-1 & US-4 chore and dish logic", () => {
  it("US-1: does not trigger dish reminder when cleared, before threshold, or on invalid timestamp", () => {
    const baseMs = Date.parse("2026-12-07T10:00:00.000Z");
    const baseDish: DishEntry = {
      id: "dish-1",
      householdId: "house-1",
      loggedByLabel: "Alex",
      description: "Pasta pot",
      createdAt: "2026-12-07T10:00:00.000Z",
      clearedAt: null,
    };

    expect(isDishReminderActive(baseDish, baseMs + DISH_REMINDER_THRESHOLD_MS - 1)).toBe(false);
    expect(isDishReminderActive(baseDish, baseMs + DISH_REMINDER_THRESHOLD_MS)).toBe(true);
    expect(
      isDishReminderActive(
        { ...baseDish, clearedAt: "2026-12-07T11:00:00.000Z" },
        baseMs + DISH_REMINDER_THRESHOLD_MS
      )
    ).toBe(false);
    expect(
      isDishReminderActive(
        { ...baseDish, createdAt: "not-a-valid-date" },
        baseMs + DISH_REMINDER_THRESHOLD_MS
      )
    ).toBe(false);
  });

  it("US-4: cycles weekly cleaning assignments to the next housemate and resets status", () => {
    const members = ["Alex", "Sam", "Jordan"];
    const chores: Chore[] = [
      {
        id: "chore-weekly",
        householdId: "house-1",
        title: "Bathroom Scrub & Vanity",
        area: "bathroom",
        status: "completed",
        assignedToLabel: "Alex",
        isWeeklyRotation: true,
        rotationIndex: 0,
        completedAt: "2026-12-06T18:00:00.000Z",
      },
      {
        id: "chore-adhoc",
        householdId: "house-1",
        title: "Replace porch light bulb",
        area: "exterior",
        status: "in_progress",
        assignedToLabel: "Sam",
        isWeeklyRotation: false,
        rotationIndex: 0,
        completedAt: null,
      },
    ];

    const rotated = advanceWeeklyRotation(chores, members);
    expect(rotated[0]).toMatchObject({
      rotationIndex: 1,
      assignedToLabel: "Sam",
      status: "open",
      completedAt: null,
    });
    expect(rotated[1]).toEqual(chores[1]);
    expect(advanceWeeklyRotation(chores, [])).toEqual(chores);
  });

  it("computes last-cleaned and 7-day countdowns plus checklists for weekly chores", () => {
    const nowMs = Date.parse("2026-12-15T12:00:00.000Z");

    expect(getChoreScheduleInfo(null, nowMs)).toEqual({
      lastCleanedLabel: "Not logged yet",
      nextDueLabel: "Due this week",
      isOverdue: false,
    });

    const recent = getChoreScheduleInfo("2026-12-13T00:00:00.000Z", nowMs);
    expect(recent.isOverdue).toBe(false);
    expect(recent.lastCleanedLabel).toContain("2d ago");
    expect(recent.nextDueLabel).toContain("Next in 4d 12h");

    const overdue = getChoreScheduleInfo("2026-12-06T00:00:00.000Z", nowMs);
    expect(overdue.isOverdue).toBe(true);
    expect(overdue.nextDueLabel).toContain("Overdue by 2d 12h");

    expect(getChoreChecklist({ title: "Clean Floors", area: "living" })).toEqual([
      "Sweep hard floors (kitchen, dining & hallways)",
      "Mop kitchen & bathroom floors",
      "Vacuum carpets, rugs & stairs",
    ]);
    const mainBathChecklist = getChoreChecklist({
      title: "Clean Main Floor Bathroom",
      area: "bathroom",
    });
    const basementBathChecklist = getChoreChecklist({
      title: "Clean Basement Bathroom",
      area: "bathroom",
    });
    expect(mainBathChecklist).toEqual(basementBathChecklist);
    expect(mainBathChecklist).toContain(
      "Bathroom scrub & vanity (sinks, faucets, counters & mirrors)"
    );
    expect(
      getChoreChecklist({ title: "Wipe Down Surfaces", area: "living" })
    ).toContain("Wipe down dining room table & chairs");
    expect(
      getChoreChecklist({ title: "Run Dishwasher", area: "kitchen" })
    ).toContain("Load rinsed dishes & add dishwasher pod");

    // Tuesday Dec 15, 2026 local noon -> Sunday Dec 20 is 5 days away (Monday pickup)
    const tuesdayLocalMs = new Date(2026, 11, 15, 12, 0, 0).getTime();
    const sundayLocalMs = new Date(2026, 11, 20, 19, 0, 0).getTime();
    expect(getGarbageChoreScheduleInfo(null, 1, tuesdayLocalMs).nextDueLabel).toBe(
      "Reminder Sunday in 5d (for Monday morning)"
    );
    expect(getGarbageChoreScheduleInfo(null, 1, sundayLocalMs).nextDueLabel).toBe(
      "Tonight (Sunday) — bins out for Monday morning"
    );
  });

  it("resets checked daily rules from previous calendar days while keeping today's checks", () => {
    const todayNoon = new Date(2026, 11, 15, 12, 0, 0);
    const todayMorningIso = new Date(2026, 11, 15, 8, 30, 0).toISOString();
    const yesterdayNightIso = new Date(2026, 11, 14, 22, 15, 0).toISOString();

    expect(isSameCalendarDay(todayMorningIso, todayNoon.getTime())).toBe(true);
    expect(isSameCalendarDay(yesterdayNightIso, todayNoon.getTime())).toBe(false);

    const rules: HouseRule[] = [
      {
        id: "rule-yesterday",
        householdId: "house-1",
        title: "Light check",
        subtitle: "",
        checked: true,
        lastCheckedAt: yesterdayNightIso,
      },
      {
        id: "rule-today",
        householdId: "house-1",
        title: "Door check",
        subtitle: "",
        checked: true,
        lastCheckedAt: todayMorningIso,
      },
      {
        id: "rule-pending",
        householdId: "house-1",
        title: "Clean up any leftover trash",
        subtitle: "",
        checked: false,
        lastCheckedAt: null,
      },
    ];

    const { rules: nextRules, resetIds } = resetStaleDailyRules(
      rules,
      todayNoon.getTime()
    );
    expect(resetIds).toEqual(["rule-yesterday"]);
    expect(nextRules[0].checked).toBe(false);
    expect(nextRules[0].lastCheckedAt).toBe(yesterdayNightIso);
    expect(nextRules[1].checked).toBe(true);
    expect(nextRules[2].checked).toBe(false);
  });
});
