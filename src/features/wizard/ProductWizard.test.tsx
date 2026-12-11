import { screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { DRAFT_STORAGE_KEY, loadDraft, saveDraft } from "@/lib/draftStorage";
import { selectToasts } from "@/store/slices/toastSlice";
import { api } from "@/test/mocks/handlers";
import { server } from "@/test/mocks/server";
import { renderWithStore } from "@/test/renderWithStore";
import { ProductWizard } from "./ProductWizard";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
});

async function fillBasicInfo(user: UserEvent) {
  await user.type(screen.getByLabelText("Product title"), "Galaxy Test Phone");
  await user.type(screen.getByLabelText("Brand"), "Samsung");
  await user.selectOptions(
    screen.getByLabelText("Category"),
    await screen.findByRole("option", { name: "Smartphones" }),
  );
  await user.type(
    screen.getByLabelText("Description"),
    "A test phone with a big screen and long battery life.",
  );
  await user.click(screen.getByRole("button", { name: "Next" }));
}

async function fillPricing(user: UserEvent, discount = "10") {
  await user.type(await screen.findByLabelText("Base price ($)"), "499");
  await user.type(screen.getByLabelText("Stock quantity"), "20");
  if (discount) await user.type(screen.getByLabelText("Discount (%)"), discount);

  await user.click(screen.getByRole("button", { name: "+ Add variation" }));
  await user.type(screen.getByLabelText("Variation 1 color"), "Black");
  await user.type(screen.getByLabelText("Variation 1 size"), "128GB");
  await user.type(screen.getByLabelText("Variation 1 SKU code"), "sku-blk-1234");
  await user.click(screen.getByRole("button", { name: "Next" }));
}

async function fillShipping(user: UserEvent) {
  await user.type(await screen.findByLabelText("Weight (kg)"), "0.4");
  await user.type(screen.getByLabelText("Width (cm)"), "7");
  await user.type(screen.getByLabelText("Height (cm)"), "15");
  await user.type(screen.getByLabelText("Depth (cm)"), "0.8");

  await user.click(screen.getByLabelText(/Fragile item/));
  await user.click(screen.getByLabelText(/Hazardous Material Disclaimer/));
  await user.type(screen.getByLabelText("Special shipping notes"), "Keep upright, do not stack");
  await user.click(screen.getByRole("button", { name: "Next" }));
}

describe("ProductWizard", () => {
  it("goes through all steps and creates the product with POST /products/add", async () => {
    let requestBody: unknown;
    server.use(
      http.post(api("/products/add"), async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({ id: 195, title: "Galaxy Test Phone" }, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    const { store } = renderWithStore(<ProductWizard />);

    await fillBasicInfo(user);
    await fillPricing(user);
    await fillShipping(user);

    // Review step shows the entered data
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByText("Galaxy Test Phone")).toBeInTheDocument();
    expect(screen.getByText("SKU-BLK-1234")).toBeInTheDocument();
    expect(screen.getByText("Keep upright, do not stack")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create product" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/products"));
    expect(requestBody).toEqual({
      title: "Galaxy Test Phone",
      brand: "Samsung",
      category: "smartphones",
      description: "A test phone with a big screen and long battery life.",
      price: 499,
      stock: 20,
      discountPercentage: 10,
      variations: [{ color: "Black", size: "128GB", sku: "SKU-BLK-1234", extraPrice: 0 }],
      weight: 0.4,
      dimensions: { width: 7, height: 15, depth: 0.8 },
      isFragile: true,
      hazardousDisclaimer: true,
      shippingNotes: "Keep upright, do not stack",
    });
    expect(selectToasts(store.getState())[0].message).toBe('"Galaxy Test Phone" was created.');
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("does not leave step 1 when fields are invalid", async () => {
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await user.type(await screen.findByLabelText("Product title"), "ab");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Title must be at least 3 characters")).toBeInTheDocument();
    expect(screen.getByText("Brand is required")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Basic info" })).toBeInTheDocument();
  });

  it("keeps the data when using Edit on the review step", async () => {
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await fillBasicInfo(user);
    await fillPricing(user);
    await fillShipping(user);

    await user.click(screen.getByRole("button", { name: "Edit Basic info" }));
    expect(screen.getByLabelText("Product title")).toHaveValue("Galaxy Test Phone");
    expect(screen.getByLabelText("Category")).toHaveValue("smartphones");
    // after the fix it goes straight back to the review
    await user.type(screen.getByLabelText("Product title"), " 2");
    await user.click(screen.getByRole("button", { name: "Back to review" }));
    expect(await screen.findByRole("heading", { name: "Review" })).toBeInTheDocument();
    expect(screen.getByText("Galaxy Test Phone 2")).toBeInTheDocument();
  });

  it("lets the user retry when the categories could not be loaded", async () => {
    server.use(
      http.get(api("/products/categories"), () => HttpResponse.json({}, { status: 500 }), {
        once: true,
      }),
    );
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    expect(await screen.findByText(/Could not load the categories/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("option", { name: "Smartphones" })).toBeInTheDocument();
    expect(screen.queryByText(/Could not load the categories/)).not.toBeInTheDocument();
  });

  it("shows None on review when the discount is left empty", async () => {
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await fillBasicInfo(user);
    await fillPricing(user, "");
    await fillShipping(user);

    const discount = screen.getByText("Discount").nextElementSibling;
    expect(discount).toHaveTextContent("None");
  });

  it("shows an error and stays on review when the request fails", async () => {
    server.use(http.post(api("/products/add"), () => HttpResponse.json({}, { status: 500 })));
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await fillBasicInfo(user);
    await fillPricing(user);
    await fillShipping(user);
    await user.click(screen.getByRole("button", { name: "Create product" }));

    expect(
      await screen.findByText("Could not create the product. Please try again."),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(loadDraft()).not.toBeNull();
  });

  it("asks to resume a saved draft and restores it", async () => {
    saveDraft({
      values: {
        title: "Draft Phone",
        brand: "Acme",
        category: "smartphones",
        price: 299,
        variations: [],
      },
      step: 2,
      savedAt: new Date().toISOString(),
    });
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    const prompt = await screen.findByRole("alertdialog", { name: "Resume saved product draft?" });
    expect(within(prompt).getByText(/Draft Phone/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Resume draft" }));
    expect(screen.getByRole("heading", { name: "Pricing & variations" })).toBeInTheDocument();
    expect(screen.getByLabelText("Base price ($)")).toHaveValue(299);

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Product title")).toHaveValue("Draft Phone");
    // categories are still loading here, the selected one must survive that
    await screen.findByRole("option", { name: "Smartphones" });
    expect(screen.getByLabelText("Category")).toHaveValue("smartphones");
  });

  it("starts over with an empty form and removes the draft", async () => {
    saveDraft({ values: { title: "Draft Phone" }, step: 1, savedAt: new Date().toISOString() });
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await user.click(await screen.findByRole("button", { name: "Start over" }));

    expect(screen.getByLabelText("Product title")).toHaveValue("");
    expect(loadDraft()).toBeNull();
  });

  it("autosaves the form as a draft", async () => {
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await user.type(await screen.findByLabelText("Product title"), "Autosaved");

    await waitFor(() => expect(loadDraft()?.values.title).toBe("Autosaved"));
  });

  it("saves the last changes right away when the wizard is left", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithStore(<ProductWizard />);

    await user.type(await screen.findByLabelText("Product title"), "Left quickly");
    unmount();

    expect(loadDraft()?.values.title).toBe("Left quickly");
  });

  it("saves the last changes right away when the page is refreshed or closed", async () => {
    const user = userEvent.setup();
    renderWithStore(<ProductWizard />);

    await user.type(await screen.findByLabelText("Product title"), "Refreshed");
    window.dispatchEvent(new Event("pagehide"));

    expect(loadDraft()?.values.title).toBe("Refreshed");
  });

  it("keeps the current step when saving after Next", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithStore(<ProductWizard />);

    await fillBasicInfo(user);
    await screen.findByLabelText("Base price ($)");
    unmount();

    expect(loadDraft()?.step).toBe(2);
  });
});
