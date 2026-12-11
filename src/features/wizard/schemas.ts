import * as yup from "yup";
import {
  emptyToUndefined,
  hasMaxTwoDecimals,
  MAX_PRICE,
  MAX_PRICE_MESSAGE,
  MAX_STOCK,
  MAX_STOCK_MESSAGE,
  requiredNumber,
} from "@/lib/validation";

export const SKU_PATTERN = /^SKU-[A-Z]{3}-[0-9]{4}$/;

// Step 1
export const basicInfoSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("Title is required")
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be at most 100 characters"),
  brand: yup.string().trim().required("Brand is required"),
  category: yup.string().required("Category is required"),
  description: yup
    .string()
    .trim()
    .required("Description is required")
    .min(20, "Description must be at least 20 characters"),
});

// Step 2
export const variationSchema = yup.object({
  color: yup.string().trim().required("Color is required"),
  size: yup.string().trim().required("Size is required"),
  sku: yup
    .string()
    .trim()
    .required("SKU code is required")
    .matches(SKU_PATTERN, "Use the format SKU-ABC-1234"),
  extraPrice: requiredNumber("Extra price")
    .min(0, "Extra price cannot be negative")
    .max(MAX_PRICE, `Extra price ${MAX_PRICE_MESSAGE}`)
    .test("decimals", "Extra price can have at most 2 decimals", hasMaxTwoDecimals),
});

export const pricingSchema = yup.object({
  price: requiredNumber("Price")
    .moreThan(0, "Price must be greater than 0")
    .max(MAX_PRICE, `Price ${MAX_PRICE_MESSAGE}`)
    .test("decimals", "Price can have at most 2 decimals", hasMaxTwoDecimals),
  stock: requiredNumber("Stock")
    .integer("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .max(MAX_STOCK, `Stock ${MAX_STOCK_MESSAGE}`),
  discountPercentage: yup
    .number()
    .transform(emptyToUndefined)
    .typeError("Discount must be a number")
    .min(0, "Discount must be between 0 and 99")
    .max(99, "Discount must be between 0 and 99")
    .test("decimals", "Discount can have at most 2 decimals", hasMaxTwoDecimals)
    .optional(),
  variations: yup
    .array()
    .of(variationSchema)
    .default([])
    .test("unique-sku", "SKU codes must be unique", function (variations) {
      if (!variations) return true;

      const seen = new Set<string>();
      const errors: yup.ValidationError[] = [];
      variations.forEach((variation, index) => {
        const sku = variation.sku?.trim().toUpperCase();
        if (!sku) return;
        if (seen.has(sku)) {
          errors.push(
            this.createError({
              path: `${this.path}[${index}].sku`,
              message: "This SKU code is already used",
            }),
          );
        }
        seen.add(sku);
      });

      return errors.length === 0 ? true : new yup.ValidationError(errors);
    }),
});

// Step 3
export const shippingSchema = yup.object({
  weight: requiredNumber("Weight").moreThan(0, "Weight must be greater than 0"),
  dimensions: yup.object({
    width: requiredNumber("Width").moreThan(0, "Width must be greater than 0"),
    height: requiredNumber("Height").moreThan(0, "Height must be greater than 0"),
    depth: requiredNumber("Depth").moreThan(0, "Depth must be greater than 0"),
  }),
  isFragile: yup.boolean().default(false),
  hazardousDisclaimer: yup
    .boolean()
    .default(false)
    .when("isFragile", {
      is: true,
      then: (schema) => schema.oneOf([true], "You must accept the hazardous material disclaimer"),
    }),
  shippingNotes: yup
    .string()
    .trim()
    .default("")
    .when("isFragile", {
      is: true,
      then: (schema) =>
        schema
          .required("Shipping notes are required for fragile items")
          .min(10, "Shipping notes must be at least 10 characters"),
    }),
});

export const productWizardSchema = basicInfoSchema.concat(pricingSchema).concat(shippingSchema);

export type ProductWizardValues = yup.InferType<typeof productWizardSchema>;
export type VariationValues = yup.InferType<typeof variationSchema>;
