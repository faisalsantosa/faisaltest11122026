import { type DefaultValues, type FieldPath } from "react-hook-form";
import { type ProductWizardValues } from "./schemas";

export const WIZARD_STEPS = ["Basic info", "Pricing & variations", "Shipping", "Review"];

export const REVIEW_STEP = WIZARD_STEPS.length;

// Fields validated before moving to the next step
export const STEP_FIELDS: Record<number, FieldPath<ProductWizardValues>[]> = {
  1: ["title", "brand", "category", "description"],
  2: ["price", "stock", "discountPercentage", "variations"],
  3: ["weight", "dimensions", "isFragile", "hazardousDisclaimer", "shippingNotes"],
};

export const EMPTY_WIZARD_VALUES: DefaultValues<ProductWizardValues> = {
  title: "",
  brand: "",
  category: "",
  description: "",
  variations: [],
  isFragile: false,
  hazardousDisclaimer: false,
  shippingNotes: "",
};
