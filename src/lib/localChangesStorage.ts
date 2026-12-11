import { type LocalChangesState } from "@/store/slices/localChangesSlice";

// Local changes are kept in localStorage, so they are still there after a refresh
export const LOCAL_CHANGES_STORAGE_KEY = "product-local-changes";

export function loadLocalChanges(): LocalChangesState | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(LOCAL_CHANGES_STORAGE_KEY) ?? "null",
    );
    return isLocalChanges(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function saveLocalChanges(changes: LocalChangesState): void {
  try {
    window.localStorage.setItem(LOCAL_CHANGES_STORAGE_KEY, JSON.stringify(changes));
  } catch {
    // storage full or blocked, the changes just won't survive a refresh
  }
}

// a rough check is enough, the value is only written by saveLocalChanges
function isLocalChanges(value: unknown): value is LocalChangesState {
  if (typeof value !== "object" || value === null) return false;
  const changes = value as Record<string, unknown>;
  return (
    Array.isArray(changes.created) &&
    Array.isArray(changes.deleted) &&
    typeof changes.updates === "object" &&
    changes.updates !== null &&
    typeof changes.nextId === "number"
  );
}
