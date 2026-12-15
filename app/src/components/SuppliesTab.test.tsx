import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SupplyItem } from "@/lib/types";
import SuppliesTab from "./SuppliesTab";

describe("US-5 SuppliesTab status summary badges and room sections", () => {
  it("US-5: displays Out, Low, and Stocked summary counts and groups items across Kitchen, Bathrooms, and Cleaning Supplies", () => {
    const supplies: SupplyItem[] = [
      {
        id: "sup-1",
        householdId: "house-1",
        name: "Dish Soap",
        status: "out",
        note: "[Kitchen] Bottle empty",
        updatedByLabel: "Alex",
        updatedAt: "2026-12-08T09:00:00.000Z",
      },
      {
        id: "sup-2",
        householdId: "house-1",
        name: "Toilet Paper",
        status: "low",
        note: "[Main Floor Bathroom] 2 rolls left",
        updatedByLabel: "Sam",
        updatedAt: "2026-12-08T09:00:00.000Z",
      },
      {
        id: "sup-3",
        householdId: "house-1",
        name: "Hand Soap",
        status: "stocked",
        note: "[Basement Bathroom] Full pump",
        updatedByLabel: "Jordan",
        updatedAt: "2026-12-08T09:00:00.000Z",
      },
      {
        id: "sup-4",
        householdId: "house-1",
        name: "Swiffer Pads",
        status: "low",
        note: "[Cleaning Supplies] 4 dry pads left",
        updatedByLabel: "Alex",
        updatedAt: "2026-12-08T09:00:00.000Z",
      },
    ];

    render(
      <SuppliesTab
        supplies={supplies}
        onSetSupplyStatus={vi.fn()}
        onAddSupply={vi.fn()}
      />
    );

    expect(screen.getByText("3 need restock")).toBeInTheDocument();
    expect(screen.getByText("Out: 1")).toBeInTheDocument();
    expect(screen.getByText("Low: 2")).toBeInTheDocument();
    expect(screen.getByText("Stocked: 1")).toBeInTheDocument();

    const kitchenCard = screen.getByLabelText("Kitchen supplies");
    expect(within(kitchenCard).getByText("Dish Soap")).toBeInTheDocument();
    expect(within(kitchenCard).getByText(/Bottle empty/)).toBeInTheDocument();
    expect(within(kitchenCard).queryByText(/\[Kitchen\]/)).not.toBeInTheDocument();

    const mainBathCard = screen.getByLabelText("Main Floor Bathroom supplies");
    expect(within(mainBathCard).getByText("Toilet Paper")).toBeInTheDocument();

    const basementBathCard = screen.getByLabelText("Basement Bathroom supplies");
    expect(within(basementBathCard).getByText("Hand Soap")).toBeInTheDocument();

    const cleaningCard = screen.getByLabelText("Cleaning Supplies supplies");
    expect(within(cleaningCard).getByText("Swiffer Pads")).toBeInTheDocument();
    expect(within(cleaningCard).queryByText(/\[Cleaning Supplies\]/)).not.toBeInTheDocument();
  });

  it("lets the user choose a room when flagging a new supply and populates missing defaults", () => {
    const onAddSupply = vi.fn();
    render(
      <SuppliesTab
        supplies={[]}
        onSetSupplyStatus={vi.fn()}
        onAddSupply={onAddSupply}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "+ Flag Low Supply" }));
    fireEvent.change(screen.getByLabelText("Supply item name"), {
      target: { value: "Windex" },
    });
    fireEvent.change(screen.getByLabelText("Supply location"), {
      target: { value: "cleaning" },
    });
    fireEvent.change(screen.getByLabelText("Supply status"), {
      target: { value: "out" },
    });
    fireEvent.change(screen.getByLabelText("Supply note"), {
      target: { value: "Empty bottle" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Supply" }));

    expect(onAddSupply).toHaveBeenCalledWith(
      "Windex",
      "out",
      "[Cleaning Supplies] Empty bottle"
    );

    const cleaningCard = screen.getByLabelText("Cleaning Supplies supplies");
    fireEvent.click(within(cleaningCard).getByRole("button", { name: "+ Add defaults" }));
    expect(onAddSupply).toHaveBeenCalledWith(
      "Swiffer Pads",
      "stocked",
      "[Cleaning Supplies] Hall closet"
    );
    expect(onAddSupply).toHaveBeenCalledWith(
      "Clorox Wipes",
      "stocked",
      "[Cleaning Supplies] Under kitchen sink"
    );
  });

  it("only shows Flag Out after an item has been flagged Low", () => {
    const onSetSupplyStatus = vi.fn();
    const supplies: SupplyItem[] = [
      {
        id: "sup-stocked",
        householdId: "house-1",
        name: "Paper Towels",
        status: "stocked",
        note: "[Kitchen] Pantry",
        updatedByLabel: "Alex",
        updatedAt: "2026-12-08T09:00:00.000Z",
      },
      {
        id: "sup-low",
        householdId: "house-1",
        name: "Dishwasher Pods",
        status: "low",
        note: "[Kitchen] 5 left",
        updatedByLabel: "Sam",
        updatedAt: "2026-12-08T09:00:00.000Z",
      },
    ];

    render(
      <SuppliesTab
        supplies={supplies}
        onSetSupplyStatus={onSetSupplyStatus}
        onAddSupply={vi.fn()}
      />
    );

    expect(
      screen.queryByRole("button", { name: "Flag Paper Towels out" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Flag Paper Towels low" }));
    expect(onSetSupplyStatus).toHaveBeenCalledWith("sup-stocked", "low");

    fireEvent.click(screen.getByRole("button", { name: "Flag Dishwasher Pods out" }));
    expect(onSetSupplyStatus).toHaveBeenCalledWith("sup-low", "out");
  });
});
