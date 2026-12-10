import { validWizardValues } from "@/test/fixtures";
import { buildProductPayload } from "./buildProductPayload";

describe("buildProductPayload", () => {
  it("leaves out the discount and fragile fields when not used", () => {
    const payload = buildProductPayload(validWizardValues());

    expect(payload).not.toHaveProperty("discountPercentage");
    expect(payload).not.toHaveProperty("hazardousDisclaimer");
    expect(payload).not.toHaveProperty("shippingNotes");
    expect(payload).toMatchObject({ title: "Galaxy Test Phone", price: 499, isFragile: false });
  });

  it("includes the discount and fragile fields when set", () => {
    const payload = buildProductPayload(
      validWizardValues({
        discountPercentage: 10,
        isFragile: true,
        hazardousDisclaimer: true,
        shippingNotes: "Keep upright",
      }),
    );

    expect(payload).toMatchObject({
      discountPercentage: 10,
      isFragile: true,
      hazardousDisclaimer: true,
      shippingNotes: "Keep upright",
    });
  });
});
