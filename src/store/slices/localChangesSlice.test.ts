import { LOCAL_ID_START } from "@/lib/localChanges";
import { mockSummaries } from "@/test/mocks/data";
import reducer, {
  initialLocalChangesState,
  productCreated,
  productDeleted,
  productDeleteFailed,
  productUpdated,
  productUpdateFailed,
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

  it("remembers a deleted product once and forgets it when the delete fails", () => {
    let state = reducer(initialLocalChangesState, productDeleted(2));
    state = reducer(state, productDeleted(2));
    expect(state.deleted).toEqual([2]);

    state = reducer(state, productDeleteFailed(2));
    expect(state.deleted).toEqual([]);
  });

  it("undoes a failed edit, but not a newer one of the same field", () => {
    let state = reducer(initialLocalChangesState, productUpdated({ id: 2, changes: { price: 5 } }));
    state = reducer(state, productUpdated({ id: 2, changes: { price: 6, stock: 1 } }));

    state = reducer(
      state,
      productUpdateFailed({ id: 2, changes: { price: 5 }, previous: { price: 1999 } }),
    );
    expect(state.updates[2]).toEqual({ price: 6, stock: 1 });

    state = reducer(
      state,
      productUpdateFailed({ id: 2, changes: { stock: 1 }, previous: { stock: 20 } }),
    );
    expect(state.updates[2]).toEqual({ price: 6, stock: 20 });
  });

  it("changes created products directly", () => {
    let state = reducer(initialLocalChangesState, productCreated(newProduct));
    state = reducer(state, productUpdated({ id: LOCAL_ID_START, changes: { price: 7 } }));
    expect(state.created[0].price).toBe(7);

    state = reducer(state, productDeleted(LOCAL_ID_START));
    expect(state.created).toEqual([]);
    expect(state.deleted).toEqual([]);
  });
});
