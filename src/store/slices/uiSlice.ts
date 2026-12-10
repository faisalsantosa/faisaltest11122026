import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ViewMode = "table" | "grid";

export interface UiState {
  viewMode: ViewMode;
}

export const initialUiState: UiState = {
  viewMode: "table",
};

export const uiSlice = createSlice({
  name: "ui",
  initialState: initialUiState,
  reducers: {
    viewModeChanged(state, action: PayloadAction<ViewMode>) {
      state.viewMode = action.payload;
    },
  },
  selectors: {
    selectViewMode: (state) => state.viewMode,
  },
});

export const { viewModeChanged } = uiSlice.actions;
export const { selectViewMode } = uiSlice.selectors;

export default uiSlice.reducer;
