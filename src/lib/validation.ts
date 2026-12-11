import * as yup from "yup";

// Empty number inputs come in as NaN (valueAsNumber) or null (restored draft)
export function emptyToUndefined(value: unknown, originalValue: unknown) {
  if (originalValue === "" || originalValue === null || Number.isNaN(value)) return undefined;
  return value;
}

export function requiredNumber(label: string) {
  return yup
    .number()
    .transform(emptyToUndefined)
    .typeError(`${label} must be a number`)
    .required(`${label} is required`);
}

// Prices and percentages, e.g. 12.345 is not allowed
export function hasMaxTwoDecimals(value: number | undefined): boolean {
  if (value === undefined) return true;
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

// Upper limits, so huge numbers can't break the list layout
export const MAX_PRICE = 1_000_000;
export const MAX_STOCK = 1_000_000;
export const MAX_PRICE_MESSAGE = "must be at most $1,000,000";
export const MAX_STOCK_MESSAGE = "must be at most 1,000,000";
