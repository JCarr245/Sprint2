import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoommatesTab from "./RoommatesTab";

describe("RoommatesTab customizable names and phone numbers", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("adds a new roommate with a phone number, edits an existing roommate, and removes a roommate", () => {
    const onAddRoommate = vi.fn();
    const onRenameRoommate = vi.fn();
    const onRemoveRoommate = vi.fn();

    render(
      <RoommatesTab
        householdId="house-1"
        memberLabels={["Alex (You)", "Housemate B"]}
        activeMemberLabel="Alex (You)"
        onAddRoommate={onAddRoommate}
        onRenameRoommate={onRenameRoommate}
        onRemoveRoommate={onRemoveRoommate}
        onSelectActiveMember={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Roommate name"), {
      target: { value: "Sam" },
    });
    fireEvent.change(screen.getByLabelText("Roommate phone"), {
      target: { value: "(509) 555-0199" },
    });
    fireEvent.click(screen.getByRole("button", { name: "+ Add Roommate" }));

    expect(onAddRoommate).toHaveBeenCalledWith("Sam");
    expect(
      JSON.parse(
        window.localStorage.getItem("houseflow_roommate_phones_house-1") ?? "{}"
      )
    ).toEqual({ Sam: "(509) 555-0199" });

    fireEvent.click(screen.getByRole("button", { name: "Edit Housemate B" }));
    fireEvent.change(screen.getByLabelText("Edit name for Housemate B"), {
      target: { value: "Jordan" },
    });
    fireEvent.change(screen.getByLabelText("Edit phone for Housemate B"), {
      target: { value: "(509) 555-0188" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onRenameRoommate).toHaveBeenCalledWith("Housemate B", "Jordan");
    expect(
      JSON.parse(
        window.localStorage.getItem("houseflow_roommate_phones_house-1") ?? "{}"
      )
    ).toEqual({ Sam: "(509) 555-0199", Jordan: "(509) 555-0188" });

    fireEvent.click(screen.getByRole("button", { name: "Remove Alex (You)" }));
    expect(onRemoveRoommate).toHaveBeenCalledWith("Alex (You)");
  });
});
