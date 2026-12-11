import { type AnyObject, type ObjectSchema, ValidationError } from "yup";
import { validWizardValues } from "@/test/fixtures";
import {
  basicInfoSchema,
  pricingSchema,
  productWizardSchema,
  shippingSchema,
  SKU_PATTERN,
  variationSchema,
} from "./schemas";

// Returns { path: first message } for every error (like the form shows it), or {} when valid
async function getErrors(schema: ObjectSchema<AnyObject>, value: unknown) {
  const errors: Record<string, string> = {};
  try {
    await schema.validate(value, { abortEarly: false });
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    for (const inner of error.inner) {
      if (inner.path && !errors[inner.path]) errors[inner.path] = inner.message;
    }
  }
  return errors;
}

describe("SKU validation", () => {
  it.each(["SKU-ABC-1234", "SKU-XYZ-0000"])("accepts %s", (sku) => {
    expect(SKU_PATTERN.test(sku)).toBe(true);
  });

  it.each([
    "sku-abc-1234",
    "SKU-AB-1234",
    "SKU-ABCD-1234",
    "SKU-ABC-123",
    "SKU-AB1-1234",
    "ABC-1234",
  ])("rejects %s", (sku) => {
    expect(SKU_PATTERN.test(sku)).toBe(false);
  });

  it("shows a format error on the variation", async () => {
    const errors = await getErrors(variationSchema, {
      color: "Red",
      size: "M",
      sku: "SKU-12-ABC",
      extraPrice: 0,
    });
    expect(errors).toEqual({ sku: "Use the format SKU-ABC-1234" });
  });

  it("requires every variation field", async () => {
    const errors = await getErrors(variationSchema, {
      color: "",
      size: " ",
      sku: "",
      extraPrice: NaN,
    });
    expect(Object.keys(errors).sort()).toEqual(["color", "extraPrice", "size", "sku"]);
  });

  it("rejects duplicate SKUs and marks only the repeated rows", async () => {
    const row = { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 };
    const errors = await getErrors(
      pricingSchema,
      validWizardValues({
        variations: [row, { ...row, sku: "SKU-BLU-1002" }, { ...row, color: "Pink" }],
      }),
    );
    expect(errors).toEqual({ "variations[2].sku": "This SKU code is already used" });
  });

  it("compares SKUs without case or extra spaces", async () => {
    const row = { color: "Red", size: "M", sku: "SKU-RED-1001", extraPrice: 0 };
    const errors = await getErrors(
      pricingSchema,
      validWizardValues({ variations: [row, { ...row, sku: " SKU-RED-1001 " }] }),
    );
    expect(errors["variations[1].sku"]).toBe("This SKU code is already used");
  });

  it("allows no variations at all", async () => {
    expect(await getErrors(pricingSchema, validWizardValues({ variations: [] }))).toEqual({});
  });
});

describe("price, stock and discount bounds", () => {
  it.each([
    [{ price: 0 }, "price", "Price must be greater than 0"],
    [{ price: -5 }, "price", "Price must be greater than 0"],
    [{ price: NaN }, "price", "Price is required"],
    [{ stock: -1 }, "stock", "Stock cannot be negative"],
    [{ stock: 2.5 }, "stock", "Stock must be a whole number"],
    [{ discountPercentage: 100 }, "discountPercentage", "Discount must be between 0 and 99"],
    [{ discountPercentage: -1 }, "discountPercentage", "Discount must be between 0 and 99"],
    [{ price: 12.345 }, "price", "Price can have at most 2 decimals"],
    [{ price: 1_000_000.01 }, "price", "Price must be at most $1,000,000"],
    [{ stock: 1_000_001 }, "stock", "Stock must be at most 1,000,000"],
    [{ discountPercentage: 5.555 }, "discountPercentage", "Discount can have at most 2 decimals"],
  ])("%o -> %s error", async (override, path, message) => {
    const errors = await getErrors(pricingSchema, validWizardValues(override));
    expect(errors[path]).toBe(message);
  });

  it.each([{ price: 0.01 }, { stock: 0 }, { discountPercentage: 0 }, { discountPercentage: 99 }])(
    "accepts the boundary value %o",
    async (override) => {
      expect(await getErrors(pricingSchema, validWizardValues(override))).toEqual({});
    },
  );

  it("treats an empty discount as optional", async () => {
    const errors = await getErrors(pricingSchema, {
      ...validWizardValues(),
      discountPercentage: NaN,
    });
    expect(errors).toEqual({});
  });

  it("treats null (restored draft) as a missing number", async () => {
    const errors = await getErrors(pricingSchema, { ...validWizardValues(), price: null });
    expect(errors.price).toBe("Price is required");
  });
});

describe("fragile shipping logic", () => {
  it("does not need the disclaimer or notes when not fragile", async () => {
    expect(await getErrors(shippingSchema, validWizardValues())).toEqual({});
  });

  it("requires the disclaimer and notes when fragile", async () => {
    const errors = await getErrors(shippingSchema, validWizardValues({ isFragile: true }));
    expect(errors.hazardousDisclaimer).toBe("You must accept the hazardous material disclaimer");
    expect(errors.shippingNotes).toBe("Shipping notes are required for fragile items");
  });

  it("requires at least 10 characters of notes", async () => {
    const errors = await getErrors(
      shippingSchema,
      validWizardValues({ isFragile: true, hazardousDisclaimer: true, shippingNotes: "  short  " }),
    );
    expect(errors).toEqual({ shippingNotes: "Shipping notes must be at least 10 characters" });
  });

  it("passes when fragile fields are filled in", async () => {
    const errors = await getErrors(
      shippingSchema,
      validWizardValues({
        isFragile: true,
        hazardousDisclaimer: true,
        shippingNotes: "Keep upright, do not stack",
      }),
    );
    expect(errors).toEqual({});
  });

  it("requires weight and dimensions above 0", async () => {
    const errors = await getErrors(
      shippingSchema,
      validWizardValues({ weight: 0, dimensions: { width: 0, height: -1, depth: NaN } }),
    );
    expect(errors).toEqual({
      weight: "Weight must be greater than 0",
      "dimensions.width": "Width must be greater than 0",
      "dimensions.height": "Height must be greater than 0",
      "dimensions.depth": "Depth is required",
    });
  });
});

describe("basic info", () => {
  it.each([
    [{ title: "ab" }, "title", "Title must be at least 3 characters"],
    [{ title: "a".repeat(101) }, "title", "Title must be at most 100 characters"],
    [{ brand: "   " }, "brand", "Brand is required"],
    [{ category: "" }, "category", "Category is required"],
    [{ description: "too short" }, "description", "Description must be at least 20 characters"],
  ])("%o -> %s error", async (override, path, message) => {
    const errors = await getErrors(basicInfoSchema, validWizardValues(override));
    expect(errors[path]).toBe(message);
  });
});

it("accepts a complete product", async () => {
  expect(await getErrors(productWizardSchema, validWizardValues())).toEqual({});
});
