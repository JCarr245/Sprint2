import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockSupabase, createTestUser } from "./mockSupabase";

const mockController = createMockSupabase(createTestUser());

vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: () => mockController.client,
  isSupabaseConfigured: () => true,
}));

import HomePage from "@/app/page";

describe("HouseFlow Tasks 8-10: supplies, repairs, daily house rules, and preview controls", () => {
  beforeEach(() => {
    mockController.setSignedInUser(createTestUser());
    mockController.resetTables();
    document.documentElement.classList.remove("dark");
    window.localStorage.clear();
  });

  it("flags a supply low, marks an out supply restocked, and adds a new supply (US-5)", async () => {
    render(<HomePage />);
    await screen.findByRole("heading", { name: "1018 E Sinto, Spokane, WA" });

    fireEvent.click(screen.getByRole("button", { name: "Supplies" }));

    // Restock Trash Bags (initially Out)
    const trashRow = screen.getByText("Trash Bags").closest("li")!;
    fireEvent.click(trashRow.querySelector("button:last-child")!);
    expect(
      screen.getByRole("button", { name: "Trash Bags status: Stocked. Tap to cycle" })
    ).toBeInTheDocument();

    // Flag Dish Soap as low
    const soapRow = screen.getByText("Dish Soap").closest("li")!;
    fireEvent.click(soapRow.querySelector("button:last-child")!);
    expect(
      screen.getByRole("button", { name: "Dish Soap status: Low. Tap to cycle" })
    ).toBeInTheDocument();

    // Add a new needed supply
    fireEvent.click(screen.getByRole("button", { name: "+ Flag Low Supply" }));
    fireEvent.change(screen.getByLabelText("Supply item name"), {
      target: { value: "Dishwasher pods" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Supply" }));
    expect(screen.getByText("Dishwasher pods")).toBeInTheDocument();
  });

  it("saves landlord contact, reports a repair inline with date/time, and toggles the Repair History dropdown (US-6)", async () => {
    render(<HomePage />);
    await screen.findByRole("heading", { name: "1018 E Sinto, Spokane, WA" });

    fireEvent.click(screen.getByRole("button", { name: "Repairs" }));
    expect(screen.getByText("Landlord Contact")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Landlord phone number"), {
      target: { value: "(509) 555-0142" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("link", { name: "(509) 555-0142" })).toHaveAttribute(
      "href",
      "tel:5095550142"
    );

    const historyToggle = screen.getByRole("button", { name: /Repair History/ });
    expect(historyToggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.change(screen.getByLabelText("Repair issue title"), {
      target: { value: "Loose closet hinge" },
    });
    fireEvent.change(screen.getByLabelText("Repair location"), {
      target: { value: "Hallway" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Issue" }));

    const statusGroup = screen.getByRole("group", {
      name: "Status for Loose closet hinge",
    });
    expect(
      within(statusGroup).getByRole("button", { name: "Reported" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(statusGroup).queryByRole("button", { name: "In Progress" })
    ).not.toBeInTheDocument();

    // Reported timestamp is visible on the new item
    const itemCard = screen.getByText("Loose closet hinge").closest("li")!;
    expect(itemCard).toHaveTextContent(/Reported /);

    // Mark Fixed -> moves into Repair History dropdown with Fixed timestamp
    fireEvent.click(within(statusGroup).getByRole("button", { name: "Fixed" }));
    expect(screen.queryByText("Loose closet hinge")).not.toBeInTheDocument();

    fireEvent.click(historyToggle);
    expect(historyToggle).toHaveAttribute("aria-expanded", "true");
    const historySection = historyToggle.parentElement!;
    const hingeHistoryRow = within(historySection)
      .getByText("Loose closet hinge")
      .closest("li")!;
    expect(hingeHistoryRow).toHaveTextContent(/Fixed /);
    expect(within(historySection).getByText("2 fixed")).toBeInTheDocument();
  });

  it("toggles and adds daily house rules on Home and triggers reminder previews from Repairs (US-7)", async () => {
    render(<HomePage />);
    await screen.findByRole("heading", { name: "1018 E Sinto, Spokane, WA" });

    // House rules (daily checks) live directly on Home
    const dishRuleBtn = screen.getByRole("button", {
      name: "Rinse any dishes in sink: Pending",
    });
    fireEvent.click(dishRuleBtn);
    expect(
      screen.getByRole("button", {
        name: "Rinse any dishes in sink: Checked",
      })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("New house rule"), {
      target: { value: "Quiet hours after 11 PM" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("Quiet hours after 11 PM")).toBeInTheDocument();

    // Reminder preview controls live on the Repairs tab
    fireEvent.click(screen.getByRole("button", { name: "Repairs" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Fast-forward dish timer/ })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Preview Trash Night reminder/ })
    );
    fireEvent.click(screen.getByRole("button", { name: "Home" }));

    expect(screen.getByText(/Daytime Dish Reminder:/)).toBeInTheDocument();
    expect(screen.getByText(/Trash Tonight:/)).toBeInTheDocument();
  });
});
