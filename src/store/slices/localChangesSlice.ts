import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  type CatalogProduct,
  type LocalChanges,
  LOCAL_ID_START,
  restoreFields,
} from "@/lib/localChanges";
import { type ProductUpdate } from "@/types/product";

// Changes DummyJSON doesn't store, see lib/localChanges.ts.
// Deletes and edits are added when they start and undone when they fail.
export interface LocalChangesState extends LocalChanges {
  nextId: number;
}

export const initialLocalChangesState: LocalChangesState = {
  created: [],
  deleted: [],
  updates: {},
  nextId: LOCAL_ID_START,
};

interface UpdatePayload {
  id: number;
  changes: ProductUpdate;
}

export const localChangesSlice = createSlice({
  name: "localChanges",
  initialState: initialLocalChangesState,
  reducers: {
    productCreated(state, action: PayloadAction<Omit<CatalogProduct, "id">>) {
      state.created.unshift({ ...action.payload, id: state.nextId });
      state.nextId += 1;
    },
    productDeleted(state, action: PayloadAction<number>) {
      const id = action.payload;
      if (state.created.some((product) => product.id === id)) {
        // created products are not on the server, this can't fail
        state.created = state.created.filter((product) => product.id !== id);
      } else if (!state.deleted.includes(id)) {
        state.deleted.push(id);
      }
    },
    productDeleteFailed(state, action: PayloadAction<number>) {
      state.deleted = state.deleted.filter((id) => id !== action.payload);
    },
    productUpdated(state, action: PayloadAction<UpdatePayload>) {
      const { id, changes } = action.payload;
      const created = state.created.find((product) => product.id === id);
      if (created) {
        Object.assign(created, changes);
      } else {
        state.updates[id] = { ...state.updates[id], ...changes };
      }
    },
    productUpdateFailed(state, action: PayloadAction<UpdatePayload & { previous: ProductUpdate }>) {
      const { id, changes, previous } = action.payload;
      if (state.updates[id]) restoreFields(state.updates[id], changes, previous);
    },
  },
  selectors: {
    selectLocalChanges: (state) => state,
  },
});

export const {
  productCreated,
  productDeleted,
  productDeleteFailed,
  productUpdated,
  productUpdateFailed,
} = localChangesSlice.actions;
export const { selectLocalChanges } = localChangesSlice.selectors;

export default localChangesSlice.reducer;
