import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore } from "@/test/renderWithStore";
import { VIEW_MODE_STORAGE_KEY, ViewToggle } from "./ViewToggle";

describe("ViewToggle", () => {
  it("remembers the chosen view after a refresh", async () => {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, "grid");
    const user = userEvent.setup();
    renderWithStore(<ViewToggle />);

    expect(await screen.findByRole("button", { name: "Cards", pressed: true })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Table" }));
    expect(window.localStorage.getItem(VIEW_MODE_STORAGE_KEY)).toBe("table");
  });
});
