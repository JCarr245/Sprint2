import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Chore } from "@/lib/types";
import ChoresTab from "./ChoresTab";

describe("US-4 ChoresTab weekly progress, countdowns, and checklists", () => {
  it("US-4: displays completed count, progress bar, last/next countdowns, and category checklists", () => {
    const nowMs = Date.parse("2026-12-10T09:00:00.000Z");
    const chores: Chore[] = [
      {
        id: "weekly-1",
        householdId: "house-1",
        title: "Wipe Down Kitchen",
        area: "kitchen",
        status: "in_progress",
        assignedToLabel: "Alex",
        isWeeklyRotation: true,
        rotationIndex: 0,
        completedAt: "2026-12-08T09:00:00.000Z",
      },
      {
        id: "weekly-2",
        householdId: "house-1",
        title: "Clean Main Floor Bathroom",
        area: "bathroom",
        status: "completed",
        assignedToLabel: "Sam",
        isWeeklyRotation: true,
        rotationIndex: 1,
        completedAt: "2026-12-09T09:00:00.000Z",
      },
      {
        id: "weekly-3",
        householdId: "house-1",
        title: "Wipe Down Surfaces",
        area: "living",
        status: "open",
        assignedToLabel: "Jordan",
        isWeeklyRotation: true,
        rotationIndex: 2,
        completedAt: null,
      },
    ];

    const onSyncStandardWeeklyChores = vi.fn();

    render(
      <ChoresTab
        chores={chores}
        memberLabels={["Alex", "Sam", "Jordan"]}
        weekNumber={3}
        garbageDay={2}
        nowMs={nowMs}
        onCycleChore={vi.fn()}
        onAdvanceWeek={vi.fn()}
        onChangeGarbageDay={vi.fn()}
        onOpenAddChore={vi.fn()}
        onSyncStandardWeeklyChores={onSyncStandardWeeklyChores}
      />
    );

    expect(
      screen.getByText("Week 3 · 1/3 completed · Weekly reminders active")
    ).toBeInTheDocument();

    const progressbar = screen.getByRole("progressbar", {
      name: "Weekly chores progress",
    });
    expect(progressbar).toHaveAttribute("aria-valuenow", "1");
    expect(progressbar).toHaveAttribute("aria-valuemax", "3");

    expect(screen.getByText(/2d ago/)).toBeInTheDocument();
    expect(screen.getByText(/Next in 5d 0h/)).toBeInTheDocument();
    expect(screen.getByText("Not logged yet")).toBeInTheDocument();
    expect(screen.getByText("Due this week")).toBeInTheDocument();

    const kitchenChecklist = screen.getByLabelText("Wipe Down Kitchen checklist");
    expect(
      within(kitchenChecklist).getByText("Wipe counters, stove top & backsplash")
    ).toBeInTheDocument();

    expect(
      screen.queryByLabelText("Clean Main Floor Bathroom checklist")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Wipe Down Surfaces checklist")
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sync weekly list" }));
    expect(onSyncStandardWeeklyChores).toHaveBeenCalledTimes(1);
  });

  it("renders Run Dishwasher card with Start, Running alert + checklist, and Mark Unloaded states", () => {
    const onCycleChore = vi.fn();
    const baseDishwasher: Chore = {
      id: "dw-1",
      householdId: "house-1",
      title: "Run Dishwasher",
      area: "kitchen",
      status: "open",
      assignedToLabel: "Alex",
      isWeeklyRotation: false,
      rotationIndex: 0,
      completedAt: null,
    };

    const { rerender } = render(
      <ChoresTab
        chores={[baseDishwasher]}
        memberLabels={["Alex", "Sam"]}
        weekNumber={1}
        garbageDay={1}
        onCycleChore={onCycleChore}
        onAdvanceWeek={vi.fn()}
        onChangeGarbageDay={vi.fn()}
        onOpenAddChore={vi.fn()}
      />
    );

    expect(screen.getByText("As needed")).toBeInTheDocument();
    expect(screen.queryByText("Due this week")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start Dishwasher" }));
    expect(onCycleChore).toHaveBeenCalledWith("dw-1");

    rerender(
      <ChoresTab
        chores={[{ ...baseDishwasher, status: "in_progress" }]}
        memberLabels={["Alex", "Sam"]}
        weekNumber={1}
        garbageDay={1}
        onCycleChore={onCycleChore}
        onAdvanceWeek={vi.fn()}
        onChangeGarbageDay={vi.fn()}
        onOpenAddChore={vi.fn()}
      />
    );

    expect(
      screen.getByText("Currently running — hold off on adding dirty dishes.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Run Dishwasher checklist")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Done · Send Unload Reminder" })
    );
    expect(onCycleChore).toHaveBeenCalledTimes(2);

    rerender(
      <ChoresTab
        chores={[{ ...baseDishwasher, status: "completed" }]}
        memberLabels={["Alex", "Sam"]}
        weekNumber={1}
        garbageDay={1}
        onCycleChore={onCycleChore}
        onAdvanceWeek={vi.fn()}
        onChangeGarbageDay={vi.fn()}
        onOpenAddChore={vi.fn()}
      />
    );

    expect(
      screen.getByText(/Cycle done — unload reminder sent to the house\./)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark Unloaded" })).toBeInTheDocument();
  });

  it("shows a Sunday-for-Monday countdown on Take Out Garbage (Sundays)", () => {
    const tuesdayLocalMs = new Date(2026, 11, 15, 12, 0, 0).getTime();
    const garbageChore: Chore = {
      id: "trash-1",
      householdId: "house-1",
      title: "Take Out Garbage (Sundays)",
      area: "trash",
      status: "open",
      assignedToLabel: "Alex",
      isWeeklyRotation: true,
      rotationIndex: 0,
      completedAt: null,
    };

    render(
      <ChoresTab
        chores={[garbageChore]}
        memberLabels={["Alex", "Sam"]}
        weekNumber={1}
        garbageDay={1}
        nowMs={tuesdayLocalMs}
        onCycleChore={vi.fn()}
        onAdvanceWeek={vi.fn()}
        onChangeGarbageDay={vi.fn()}
        onOpenAddChore={vi.fn()}
      />
    );

    expect(
      screen.getByText("Reminder Sunday in 5d (for Monday morning)")
    ).toBeInTheDocument();
  });
});
