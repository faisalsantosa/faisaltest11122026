import { act, fireEvent, screen } from "@testing-library/react";
import { filtersReset } from "@/store/slices/productsFilterSlice";
import { renderWithStore } from "@/test/renderWithStore";
import { SEARCH_DEBOUNCE_MS, SearchInput } from "./SearchInput";

describe("SearchInput", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function type(value: string) {
    fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
  }

  it("updates the search 300ms after the last key press", () => {
    const { store } = renderWithStore(<SearchInput />);

    type("pho");
    type("phone");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    expect(store.getState().productsFilter.filters.search).toBe("");

    act(() => vi.advanceTimersByTime(1));
    expect(store.getState().productsFilter.filters.search).toBe("phone");
  });

  it("drops the waiting search when the filters are cleared", () => {
    const { store } = renderWithStore(<SearchInput />);
    type("phone");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    type("phones");
    act(() => {
      store.dispatch(filtersReset());
    });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    expect(store.getState().productsFilter.filters.search).toBe("");
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });
});
