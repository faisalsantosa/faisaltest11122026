import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  type DeletedProduct,
  type LocalChanges,
  LOCAL_ID_START,
  type LocalProduct,
} from "@/lib/localChanges";
import { type ProductUpdate } from "@/types/product";

// Successful changes, see lib/localChanges.ts
export interface LocalChangesState extends LocalChanges {
  nextId: number;
}

export const initialLocalChangesState: LocalChangesState = {
  created: [],
  deleted: [],
  updates: {},
  nextId: LOCAL_ID_START,
};

export const localChangesSlice = createSlice({
  name: "localChanges",
  initialState: initialLocalChangesState,
  reducers: {
    productCreated(state, action: PayloadAction<Omit<LocalProduct, "id">>) {
      state.created.unshift({ ...action.payload, id: state.nextId });
      state.nextId += 1;
    },
    productDeleted(state, action: PayloadAction<DeletedProduct>) {
      const { id } = action.payload;
      delete state.updates[id];
      if (state.created.some((product) => product.id === id)) {
        state.created = state.created.filter((product) => product.id !== id);
      } else if (!state.deleted.some((product) => product.id === id)) {
        state.deleted.push(action.payload);
      }
    },
    productUpdated(state, action: PayloadAction<{ id: number; changes: ProductUpdate }>) {
      const { id, changes } = action.payload;
      const created = state.created.find((product) => product.id === id);
      if (created) {
        Object.assign(created, changes);
      } else {
        state.updates[id] = { ...state.updates[id], ...changes };
      }
    },
  },
  selectors: {
    selectLocalChanges: (state) => state,
  },
});

export const { productCreated, productDeleted, productUpdated } = localChangesSlice.actions;
export const { selectLocalChanges } = localChangesSlice.selectors;

export default localChangesSlice.reducer;
