import { clearDraft, DRAFT_STORAGE_KEY, loadDraft, saveDraft } from "./draftStorage";

const draft = { values: { title: "Phone" }, step: 2, savedAt: "2026-12-11T10:00:00.000Z" };

describe("draftStorage", () => {
  it("saves, loads and clears a draft", () => {
    expect(loadDraft()).toBeNull();

    saveDraft(draft);
    expect(loadDraft()).toEqual(draft);

    clearDraft();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it.each([
    ["broken JSON", "{not json"],
    ["a wrong shape", JSON.stringify({ values: null, step: 2, savedAt: "x" })],
    ["a step out of range", JSON.stringify({ ...draft, step: 9 })],
    ["a non-object", JSON.stringify("draft")],
  ])("ignores %s", (_, raw) => {
    localStorage.setItem(DRAFT_STORAGE_KEY, raw);
    expect(loadDraft()).toBeNull();
  });
});
