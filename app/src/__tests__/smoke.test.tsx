import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockSupabase, createTestUser } from "./mockSupabase";

const mockController = createMockSupabase(createTestUser());

vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: () => mockController.client,
  isSupabaseConfigured: () => true,
}));

import HomePage from "@/app/page";

describe("HouseFlow shell and navigation", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    mockController.setSignedInUser(createTestUser());
    mockController.resetTables();
    document.documentElement.classList.remove("dark");
  });

  it("renders the household header, centered Home button among 5 tabs, and switches between all tabs", async () => {
    render(<HomePage />);

    expect(
      await screen.findByRole("heading", { name: "1018 E Sinto, Spokane, WA" })
    ).toBeInTheDocument();
    expect(screen.getByText("Home · Daily Hub")).toBeInTheDocument();
    expect(screen.getByText("Outdoor & Trash Weather")).toBeInTheDocument();
    expect(screen.getByText("Tasks for Today")).toBeInTheDocument();
    expect(screen.getByText("Dirty Dishes in Sink")).toBeInTheDocument();
    expect(screen.getByText("House Rules & Night Check")).toBeInTheDocument();
    expect(screen.getByText("AI Daily Summary")).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Primary tabs" });
    const navButtons = Array.from(nav.querySelectorAll("button"));
    expect(navButtons.map((b) => b.textContent)).toEqual([
      "Supplies",
      "Chores",
      "Home",
      "Repairs",
      "Roommates",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Supplies" }));
    expect(screen.getByText("Shared House Supplies")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Chores" }));
    expect(screen.getByText("Weekly House & Exterior")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Repairs" }));
    expect(screen.getByText("Repairs & Landlord Log")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Roommates" }));
    expect(screen.getByText("House Roommates")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByText("Home · Daily Hub")).toBeInTheDocument();
  });

  it("toggles Light and Dark Mode and updates document class", async () => {
    render(<HomePage />);

    await screen.findByRole("heading", { name: "1018 E Sinto, Spokane, WA" });
    const modeBtn = screen.getByRole("button", { name: /Mode:/ });
    expect(modeBtn).toHaveTextContent("Mode: Dark");

    fireEvent.click(modeBtn);
    expect(modeBtn).toHaveTextContent("Mode: Light");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("updates the top header address to match the weather address", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("address=412%20Oak%20Ave%2C%20Seattle%2C%20WA")) {
        return new Response(
          JSON.stringify({
            currentTime: "2026-12-15T14:00",
            currentTemp: 48.2,
            unit: "°F",
            todayMin: 40.1,
            todayMax: 50.4,
            upcoming: [{ time: "2026-12-15T15:00", temperature: 47.0 }],
            outdoorTip: "Dry enough for outdoor chores.",
            resolvedLocation: {
              label: "Seattle, WA",
              latitude: 47.6062,
              longitude: -122.3321,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          currentTime: "2026-12-15T14:00",
          currentTemp: 41.9,
          unit: "°F",
          todayMin: 32.3,
          todayMax: 42.5,
          upcoming: [{ time: "2026-12-15T15:00", temperature: 40.7 }],
          outdoorTip: "Chilly outside.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    render(<HomePage />);

    expect(
      await screen.findByRole("heading", { name: "1018 E Sinto, Spokane, WA" })
    ).toBeInTheDocument();
    expect(await screen.findByText("41.9°F")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("House address"), {
      target: { value: "412 Oak Ave, Seattle, WA" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("heading", { name: "412 Oak Ave, Seattle, WA" })
    ).toBeInTheDocument();
  });
});
