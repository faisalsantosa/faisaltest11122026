import { DRAFT_STORAGE_KEY, loadDraft } from "@/lib/draftStorage";
import { makeStore } from "../store";
import reducer, {
  draftCleared,
  draftDiscarded,
  draftLoaded,
  draftResumed,
  draftSaved,
  initialWizardDraftState,
  selectDraft,
  selectDraftStatus,
  wizardClosed,
} from "./wizardDraftSlice";

const savedDraft = { values: { title: "Phone" }, step: 2, savedAt: "2026-12-11T10:00:00.000Z" };

describe("wizardDraftSlice reducer", () => {
  it("starts editing when there is no saved draft", () => {
    expect(reducer(initialWizardDraftState, draftLoaded(null))).toEqual({
      draft: null,
      status: "editing",
    });
  });

  it("asks to resume when a draft was found", () => {
    const state = reducer(initialWizardDraftState, draftLoaded(savedDraft));
    expect(state).toEqual({ draft: savedDraft, status: "prompt" });
    expect(reducer(state, draftResumed())).toEqual({ draft: savedDraft, status: "editing" });
  });

  it("drops the draft on start over", () => {
    const state = reducer({ draft: savedDraft, status: "prompt" }, draftDiscarded());
    expect(state).toEqual({ draft: null, status: "editing" });
  });

  it("saves values with the step and time", () => {
    const state = reducer(initialWizardDraftState, draftSaved({ title: "Phone", price: 10 }, 2));
    expect(state.draft).toMatchObject({ values: { title: "Phone", price: 10 }, step: 2 });
    expect(Date.parse(state.draft?.savedAt ?? "")).not.toBeNaN();
  });

  it("copies the values so the form's own objects are not frozen", () => {
    const values = { dimensions: { width: 1, height: 1, depth: 1 } };
    const action = draftSaved(values, 3);
    expect(action.payload.values).toEqual(values);
    expect(action.payload.values.dimensions).not.toBe(values.dimensions);
  });

  it("clears the draft and goes back to loading when the wizard closes", () => {
    const editing = { draft: savedDraft, status: "editing" as const };
    expect(reducer(editing, draftCleared()).draft).toBeNull();
    expect(reducer(editing, wizardClosed()).status).toBe("loading");
  });
});

describe("draft persistence in the store", () => {
  it("writes saved drafts to localStorage and removes them when cleared", () => {
    const store = makeStore();

    store.dispatch(draftSaved({ title: "Phone" }, 2));
    expect(loadDraft()).toMatchObject({ values: { title: "Phone" }, step: 2 });
    expect(selectDraft(store.getState())).toMatchObject({ step: 2 });

    store.dispatch(draftCleared());
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("removes the stored draft on start over", () => {
    const store = makeStore();
    store.dispatch(draftSaved({ title: "Phone" }, 1));

    store.dispatch(draftLoaded(loadDraft()));
    expect(selectDraftStatus(store.getState())).toBe("prompt");

    store.dispatch(draftDiscarded());
    expect(loadDraft()).toBeNull();
  });
});
