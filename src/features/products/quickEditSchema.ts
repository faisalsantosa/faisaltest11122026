import * as yup from "yup";
import {
  hasMaxTwoDecimals,
  MAX_PRICE,
  MAX_PRICE_MESSAGE,
  MAX_STOCK,
  MAX_STOCK_MESSAGE,
  requiredNumber,
} from "@/lib/validation";

export const quickEditSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("Title is required")
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be at most 100 characters"),
  price: requiredNumber("Price")
    .moreThan(0, "Price must be greater than 0")
    .max(MAX_PRICE, `Price ${MAX_PRICE_MESSAGE}`)
    .test("decimals", "Price can have at most 2 decimals", hasMaxTwoDecimals),
  stock: requiredNumber("Stock")
    .integer("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .max(MAX_STOCK, `Stock ${MAX_STOCK_MESSAGE}`),
  discountPercentage: requiredNumber("Discount")
    .min(0, "Discount must be between 0 and 99")
    .max(99, "Discount must be between 0 and 99")
    .test("decimals", "Discount can have at most 2 decimals", hasMaxTwoDecimals),
});

export type QuickEditValues = yup.InferType<typeof quickEditSchema>;
