import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  advanceWeeklyRotation,
  cycleChoreStatus,
  formatElapsed,
  isDishReminderActive,
  isGarbageNight,
} from "@/lib/logic";
import { createSeedState } from "@/lib/seed";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  insertDishEntry,
  loadUserHouseFlowState,
  resetUserHouseFlowState,
  upsertUiPreferences,
} from "@/lib/supabaseData";
import { createMockSupabase, createTestUser } from "./mockSupabase";

describe("HouseFlow Supabase client, persistence, and domain logic", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalPubKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_demo_key";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalPubKey;
    vi.restoreAllMocks();
  });

  it("reads public URL and publishable key from env, strips /rest/v1/, and rejects placeholder values", () => {
    expect(isSupabaseConfigured()).toBe(true);
    expect(getSupabaseConfig()).toEqual({
      url: "https://demo-project.supabase.co",
      publishableKey: "sb_publishable_demo_key",
      configured: true,
    });

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo-project.supabase.co/rest/v1/";
    expect(getSupabaseConfig().url).toBe("https://demo-project.supabase.co");

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("seeds Supabase tables on first load and persists mutations without localStorage", async () => {
    const user = createTestUser();
    const mock = createMockSupabase(user);

    const initial = await loadUserHouseFlowState(mock.client, user.id);
    expect(initial.household.name).toBe("1018 E Sinto, Spokane, WA");
    expect(mock.tables.households).toHaveLength(1);
    expect(mock.tables.chores).toHaveLength(7);
    expect(mock.tables.supply_items).toHaveLength(15);

    await upsertUiPreferences(mock.client, user.id, initial.household.id, {
      ...initial.preferences,
      theme: "dark",
    });

    const newDish = {
      id: "44444444-4444-4444-8444-444444444499",
      householdId: initial.household.id,
      loggedByLabel: "Alex (You)",
      description: "Blender pitcher",
      createdAt: new Date().toISOString(),
      clearedAt: null,
    };
    await insertDishEntry(mock.client, user.id, newDish);

    const reloaded = await loadUserHouseFlowState(mock.client, user.id);
    expect(reloaded.preferences.theme).toBe("dark");
    expect(reloaded.dishes.some((d) => d.description === "Blender pitcher")).toBe(true);

    const reset = await resetUserHouseFlowState(mock.client, user.id);
    expect(reset.preferences.theme).toBe("light");
    expect(reset.dishes.some((d) => d.description === "Blender pitcher")).toBe(false);
  });

  it("migrates legacy weekly chore names (such as Bathroom Scrub & Vanity) to the 4 condensed chores on load", async () => {
    const user = createTestUser();
    const mock = createMockSupabase(user);
    const initial = await loadUserHouseFlowState(mock.client, user.id);

    await mock.client
      .from("chores")
      .delete()
      .eq("household_id", initial.household.id);
    await mock.client.from("chores").insert([
      {
        id: "55555555-5555-4555-8555-555555555511",
        household_id: initial.household.id,
        user_id: user.id,
        title: "Bathroom Scrub & Vanity",
        area: "bathroom",
        status: "completed",
        assigned_to_label: "Housemate C",
        is_weekly_rotation: true,
        rotation_index: 2,
        completed_at: "2026-12-14T10:00:00.000Z",
      },
      {
        id: "55555555-5555-4555-8555-555555555512",
        household_id: initial.household.id,
        user_id: user.id,
        title: "Living Room & Hall Vacuum",
        area: "living",
        status: "open",
        assigned_to_label: "Housemate D",
        is_weekly_rotation: true,
        rotation_index: 3,
        completed_at: null,
      },
      {
        id: "55555555-5555-4555-8555-555555555513",
        household_id: initial.household.id,
        user_id: user.id,
        title: "Sweep Porch",
        area: "exterior",
        status: "open",
        assigned_to_label: "Alex (You)",
        is_weekly_rotation: true,
        rotation_index: 0,
        completed_at: null,
      },
    ]);

    await mock.client
      .from("house_rules")
      .delete()
      .eq("household_id", initial.household.id);
    await mock.client.from("house_rules").insert([
      {
        id: "88888888-8888-4888-8888-888888888811",
        household_id: initial.household.id,
        user_id: user.id,
        title: "Hallway lights off by 11:00 PM",
        subtitle: "Nightly check",
        checked: true,
        last_checked_at: "2026-12-14T22:00:00.000Z",
      },
      {
        id: "88888888-8888-4888-8888-888888888812",
        household_id: initial.household.id,
        user_id: user.id,
        title: "Dishes cleared within 2 hours",
        subtitle: "Kitchen agreement",
        checked: false,
        last_checked_at: null,
      },
    ]);

    const migrated = await loadUserHouseFlowState(mock.client, user.id);
    const titles = migrated.chores.map((c) => c.title);
    expect(titles).toEqual([
      "Wipe Down Kitchen",
      "Clean Main Floor Bathroom",
      "Clean Basement Bathroom",
      "Clean Floors",
      "Wipe Down Surfaces",
      "Take Out Garbage (Sundays)",
      "Run Dishwasher",
    ]);
    expect(titles).not.toContain("Bathroom Scrub & Vanity");
    expect(titles).not.toContain("Sweep Porch");

    const bathroomsChore = migrated.chores.find(
      (c) => c.title === "Clean Main Floor Bathroom"
    );
    expect(bathroomsChore?.status).toBe("completed");
    expect(bathroomsChore?.completedAt).toBe("2026-12-14T10:00:00.000Z");

    expect(migrated.rules.map((r) => r.title)).toEqual([
      "Light check",
      "Door check",
      "Clean up any leftover trash",
      "Rinse any dishes in sink",
    ]);
    // Yesterday's checked rule (2026-12-14) should be auto-reset to false on load
    expect(migrated.rules[0].checked).toBe(false);
    expect(migrated.rules[0].lastCheckedAt).toBe("2026-12-14T22:00:00.000Z");
  });

  it("resets yesterday's checked daily rules automatically on load while keeping today's", async () => {
    const user = createTestUser();
    const mock = createMockSupabase(user);
    const initial = await loadUserHouseFlowState(mock.client, user.id);

    const yesterdayIso = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString();
    const lightRule = initial.rules.find((r) => r.title === "Light check")!;
    const doorRule = initial.rules.find((r) => r.title === "Door check")!;

    await mock.client
      .from("house_rules")
      .update({ checked: true, last_checked_at: yesterdayIso })
      .eq("id", lightRule.id);

    const reloaded = await loadUserHouseFlowState(mock.client, user.id);
    expect(reloaded.rules.find((r) => r.id === lightRule.id)?.checked).toBe(false);
    expect(reloaded.rules.find((r) => r.id === doorRule.id)?.checked).toBe(true);
  });

  it("activates dish reminder after 2 hours when uncleaned and cancels when cleared", () => {
    const now = 1_700_000_000_000;
    const seed = createSeedState(now);
    const overdueDish = seed.dishes[0];
    const recentDish = seed.dishes[1];

    expect(isDishReminderActive(overdueDish, now)).toBe(true);
    expect(isDishReminderActive(recentDish, now)).toBe(false);
    expect(
      isDishReminderActive({ ...overdueDish, clearedAt: new Date(now).toISOString() }, now)
    ).toBe(false);
    expect(formatElapsed(overdueDish.createdAt, now)).toBe("3h 20m ago");
  });

  it("detects the night before garbage day", () => {
    const mondayMs = new Date(2026, 10, 23, 20, 0, 0).getTime();
    const wednesdayMs = new Date(2026, 10, 25, 20, 0, 0).getTime();

    expect(isGarbageNight(2, mondayMs, false)).toBe(true);
    expect(isGarbageNight(2, wednesdayMs, false)).toBe(false);
    expect(isGarbageNight(2, wednesdayMs, true)).toBe(true);
  });

  it("cycles chore status and advances weekly rotation fairly", () => {
    expect(cycleChoreStatus("open")).toBe("in_progress");
    expect(cycleChoreStatus("in_progress")).toBe("completed");
    expect(cycleChoreStatus("completed")).toBe("open");

    const seed = createSeedState();
    const nextWeek = advanceWeeklyRotation(seed.chores, seed.household.memberLabels);

    expect(nextWeek[0].assignedToLabel).toBe("Housemate B");
    expect(nextWeek[1].assignedToLabel).toBe("Housemate D");
    expect(nextWeek[1].status).toBe("open");
  });
});
