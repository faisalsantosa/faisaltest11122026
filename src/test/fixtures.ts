import { type ProductWizardValues } from "@/features/wizard/schemas";

// A complete, valid wizard form. Tests override single fields from here.
export function validWizardValues(
  overrides: Partial<ProductWizardValues> = {},
): ProductWizardValues {
  return {
    title: "Galaxy Test Phone",
    brand: "Samsung",
    category: "smartphones",
    description: "A test phone with a big screen and long battery life.",
    price: 499,
    stock: 20,
    discountPercentage: undefined,
    variations: [{ color: "Black", size: "128GB", sku: "SKU-BLK-1234", extraPrice: 0 }],
    weight: 0.4,
    dimensions: { width: 7, height: 15, depth: 0.8 },
    isFragile: false,
    hazardousDisclaimer: false,
    shippingNotes: "",
    ...overrides,
  };
}
