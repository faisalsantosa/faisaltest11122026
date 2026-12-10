import { type NewProductPayload } from "@/types/product";
import { type ProductWizardValues } from "./schemas";

export function buildProductPayload(values: ProductWizardValues): NewProductPayload {
  const payload: NewProductPayload = {
    title: values.title,
    brand: values.brand,
    category: values.category,
    description: values.description,
    price: values.price,
    stock: values.stock,
    variations: values.variations,
    weight: values.weight,
    dimensions: values.dimensions,
    isFragile: values.isFragile,
  };

  if (values.discountPercentage !== undefined) {
    payload.discountPercentage = values.discountPercentage;
  }
  // only send the fragile fields when they apply
  if (values.isFragile) {
    payload.hazardousDisclaimer = values.hazardousDisclaimer;
    payload.shippingNotes = values.shippingNotes;
  }

  return payload;
}
