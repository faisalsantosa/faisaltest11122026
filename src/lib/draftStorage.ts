import { type WizardDraft } from "@/store/slices/wizardDraftSlice";

export const DRAFT_STORAGE_KEY = "product-wizard-draft";

export function loadDraft(): WizardDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isWizardDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: WizardDraft): void {
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // storage full or blocked, the draft just won't survive a reload
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const STRING_FIELDS = ["title", "brand", "category", "description", "shippingNotes"];
const NUMBER_FIELDS = ["price", "stock", "discountPercentage", "weight"];
const BOOLEAN_FIELDS = ["isFragile", "hazardousDisclaimer"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// JSON turns NaN (an empty number input) into null
function isNumberOrNull(value: unknown) {
  return value === null || typeof value === "number";
}

function isString(value: unknown) {
  return typeof value === "string";
}

// Fields may be missing, but the ones that are there must have the right type
function fieldsMatch(
  record: Record<string, unknown>,
  keys: string[],
  check: (value: unknown) => boolean,
) {
  return keys.every((key) => record[key] === undefined || check(record[key]));
}

function isVariation(value: unknown) {
  return (
    isRecord(value) &&
    fieldsMatch(value, ["color", "size", "sku"], isString) &&
    fieldsMatch(value, ["extraPrice"], isNumberOrNull)
  );
}

// A draft from an older version or edited by hand could crash the wizard, so check its shape
function isDraftValues(values: unknown) {
  if (!isRecord(values)) return false;
  const { dimensions, variations } = values;
  return (
    fieldsMatch(values, STRING_FIELDS, isString) &&
    fieldsMatch(values, NUMBER_FIELDS, isNumberOrNull) &&
    fieldsMatch(values, BOOLEAN_FIELDS, (value) => typeof value === "boolean") &&
    (dimensions === undefined ||
      (isRecord(dimensions) &&
        fieldsMatch(dimensions, ["width", "height", "depth"], isNumberOrNull))) &&
    (variations === undefined || (Array.isArray(variations) && variations.every(isVariation)))
  );
}

function isWizardDraft(value: unknown): value is WizardDraft {
  if (!isRecord(value)) return false;
  return (
    isDraftValues(value.values) &&
    typeof value.step === "number" &&
    Number.isInteger(value.step) &&
    value.step >= 1 &&
    value.step <= 4 &&
    typeof value.savedAt === "string" &&
    !Number.isNaN(Date.parse(value.savedAt))
  );
}
