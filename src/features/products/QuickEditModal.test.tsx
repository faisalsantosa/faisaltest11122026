import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { mockSummaries } from "@/test/mocks/data";
import { api } from "@/test/mocks/handlers";
import { server } from "@/test/mocks/server";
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

  it("only sends the fields that were changed", async () => {
    let body: unknown;
    server.use(
      http.put(api("/products/:id"), async ({ request }) => {
        const data = (await request.json()) as Record<string, unknown>;
        body = data;
        return HttpResponse.json(data);
      }),
    );
    const user = userEvent.setup();
    renderWithStore(<QuickEditModal product={mockSummaries[0]} onClose={() => {}} />);

    const stock = await screen.findByLabelText("Stock");
    await user.clear(stock);
    await user.type(stock, "7");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(body).toEqual({ stock: 7 }));
  });

  it("lets the user try again or close when the product could not be loaded", async () => {
    server.use(http.get(api("/products/:id"), () => HttpResponse.error(), { once: true }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithStore(<QuickEditModal product={mockSummaries[0]} onClose={onClose} />);

    await user.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Title")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("has a close button on the error message", async () => {
    server.use(http.get(api("/products/:id"), () => HttpResponse.error()));
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithStore(<QuickEditModal product={mockSummaries[0]} onClose={onClose} />);

    await user.click(await screen.findByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps Save disabled when nothing really changed", async () => {
    const user = userEvent.setup();
    renderWithStore(<QuickEditModal product={mockSummaries[0]} onClose={() => {}} />);

    await user.type(await screen.findByLabelText("Title"), "   ");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("asks before closing with unsaved changes", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithStore(<QuickEditModal product={mockSummaries[0]} onClose={onClose} />);

    // nothing changed yet: closes without asking
    await screen.findByLabelText("Title");
    await user.keyboard("{Escape}");
    expect(confirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText("Title"), " Pro");
    await user.keyboard("{Escape}");
    expect(confirm).toHaveBeenCalledWith("Discard your changes?");
    expect(onClose).toHaveBeenCalledTimes(1);

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });
});
