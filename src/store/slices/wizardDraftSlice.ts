import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { type DeepPartial } from "react-hook-form";
import { type ProductWizardValues } from "@/features/wizard/schemas";

export type WizardDraftValues = DeepPartial<ProductWizardValues>;

export interface WizardDraft {
  values: WizardDraftValues;
  step: number;
  savedAt: string;
}

// loading: wizard not mounted yet / localStorage not read
// prompt: a saved draft was found, waiting for Resume or Start over
// editing: autosave is on
export type DraftStatus = "loading" | "prompt" | "editing";

export interface WizardDraftState {
  draft: WizardDraft | null;
  status: DraftStatus;
}

export const initialWizardDraftState: WizardDraftState = {
  draft: null,
  status: "loading",
};

export const wizardDraftSlice = createSlice({
  name: "wizardDraft",
  initialState: initialWizardDraftState,
  reducers: {
    draftLoaded(state, action: PayloadAction<WizardDraft | null>) {
      state.draft = action.payload;
      state.status = action.payload ? "prompt" : "editing";
    },
    draftResumed(state) {
      state.status = "editing";
    },
    draftDiscarded(state) {
      state.draft = null;
      state.status = "editing";
    },
    draftSaved: {
      reducer(state, action: PayloadAction<WizardDraft>) {
        state.draft = action.payload;
      },
      prepare(values: WizardDraftValues, step: number) {
        // copy, otherwise Immer freezes objects that React Hook Form still uses
        return {
          payload: { values: structuredClone(values), step, savedAt: new Date().toISOString() },
        };
      },
    },
    draftCleared(state) {
      state.draft = null;
    },
    wizardClosed(state) {
      state.status = "loading";
    },
  },
  selectors: {
    selectDraft: (state) => state.draft,
    selectDraftStatus: (state) => state.status,
  },
});

export const { draftLoaded, draftResumed, draftDiscarded, draftSaved, draftCleared, wizardClosed } =
  wizardDraftSlice.actions;
export const { selectDraft, selectDraftStatus } = wizardDraftSlice.selectors;

export default wizardDraftSlice.reducer;
