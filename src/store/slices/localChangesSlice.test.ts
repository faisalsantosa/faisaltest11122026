import { LOCAL_ID_START } from "@/lib/localChanges";
import { mockSummaries } from "@/test/mocks/data";
import reducer, {
  initialLocalChangesState,
  productCreated,
  productDeleted,
  productUpdated,
} from "./localChangesSlice";

const { id: _id, ...newProduct } = { ...mockSummaries[0], description: "New product" };

describe("localChangesSlice", () => {
  it("gives created products their own id", () => {
    let state = reducer(initialLocalChangesState, productCreated(newProduct));
    state = reducer(state, productCreated({ ...newProduct, title: "Second" }));

    expect(state.created.map((product) => product.id)).toEqual([
      LOCAL_ID_START + 1,
      LOCAL_ID_START,
    ]);
  });

  it("keeps edits of the same product together", () => {
    let state = reducer(initialLocalChangesState, productUpdated({ id: 2, changes: { price: 5 } }));
    state = reducer(state, productUpdated({ id: 2, changes: { stock: 1 } }));
    expect(state.updates[2]).toEqual({ price: 5, stock: 1 });
  });

  it("remembers a deleted product once and drops its edits", () => {
    let state = reducer(initialLocalChangesState, productUpdated({ id: 2, changes: { price: 5 } }));
    state = reducer(state, productDeleted(mockSummaries[1]));
    state = reducer(state, productDeleted(mockSummaries[1]));

    expect(state.deleted).toHaveLength(1);
    expect(state.updates[2]).toBeUndefined();
  });

  it("changes created products directly", () => {
    let state = reducer(initialLocalChangesState, productCreated(newProduct));
    state = reducer(state, productUpdated({ id: LOCAL_ID_START, changes: { price: 7 } }));
    expect(state.created[0].price).toBe(7);

    state = reducer(state, productDeleted({ ...mockSummaries[0], id: LOCAL_ID_START }));
    expect(state.created).toEqual([]);
    expect(state.deleted).toEqual([]);
  });
});
