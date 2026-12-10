import * as yup from "yup";

export const quickEditSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required("Title is required")
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be at most 100 characters"),
  price: yup
    .number()
    .typeError("Price must be a number")
    .required("Price is required")
    .moreThan(0, "Price must be greater than 0"),
  stock: yup
    .number()
    .typeError("Stock must be a number")
    .required("Stock is required")
    .integer("Stock must be a whole number")
    .min(0, "Stock cannot be negative"),
  discountPercentage: yup
    .number()
    .typeError("Discount must be a number")
    .required("Discount is required")
    .min(0, "Discount must be between 0 and 99")
    .max(99, "Discount must be between 0 and 99"),
});

export type QuickEditValues = yup.InferType<typeof quickEditSchema>;
