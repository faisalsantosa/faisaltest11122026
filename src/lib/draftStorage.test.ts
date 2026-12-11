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
    ["an invalid date", JSON.stringify({ ...draft, savedAt: "yesterday" })],
    ["a title that is not a string", JSON.stringify({ ...draft, values: { title: 123 } })],
    ["a price that is not a number", JSON.stringify({ ...draft, values: { price: "abc" } })],
    ["null dimensions", JSON.stringify({ ...draft, values: { dimensions: null } })],
    ["variations that are not an array", JSON.stringify({ ...draft, values: { variations: "x" } })],
    ["a broken variation", JSON.stringify({ ...draft, values: { variations: [{ sku: 1 }] } })],
  ])("ignores %s", (_, raw) => {
    localStorage.setItem(DRAFT_STORAGE_KEY, raw);
    expect(loadDraft()).toBeNull();
  });

  it("loads a full draft with empty number fields", () => {
    const full = {
      values: {
        title: "Phone",
        price: null,
        isFragile: false,
        dimensions: { width: 7, height: null },
        variations: [{ color: "Black", size: "M", sku: "SKU-BLK-1234", extraPrice: 0 }],
      },
      step: 3,
      savedAt: "2026-12-11T10:00:00.000Z",
    };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(full));
    expect(loadDraft()).toEqual(full);
  });
});
