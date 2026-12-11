import { screen } from "@testing-library/react";
import { mockSummaries } from "@/test/mocks/data";
import { renderWithStore } from "@/test/renderWithStore";
import { QuickEditModal } from "./QuickEditModal";

describe("QuickEditModal", () => {
  it("starts from the values shown in the list, not the fresh API values", async () => {
    // e.g. the price was edited before; DummyJSON still returns the old one
    const edited = { ...mockSummaries[0], title: "Edited title", price: 1234, stock: 3 };
    renderWithStore(<QuickEditModal product={edited} onClose={() => {}} />);

    expect(await screen.findByLabelText("Title")).toHaveValue("Edited title");
    expect(screen.getByLabelText("Price ($)")).toHaveValue(1234);
    expect(screen.getByLabelText("Stock")).toHaveValue(3);
  });
});
