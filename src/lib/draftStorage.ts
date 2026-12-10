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

function isWizardDraft(value: unknown): value is WizardDraft {
  if (typeof value !== "object" || value === null) return false;
  const draft = value as Record<string, unknown>;
  return (
    typeof draft.values === "object" &&
    draft.values !== null &&
    typeof draft.step === "number" &&
    draft.step >= 1 &&
    draft.step <= 4 &&
    typeof draft.savedAt === "string"
  );
}
