# Product & Inventory Management Portal

- **Live:** https://faisaltest11122026.vercel.app
- **GitHub:** https://github.com/faisalsantosa/faisaltest11122026

## Screenshots & GIF preview

**Search, category, sort and page synced with the URL**

![URL sync](docs/gifs/url-sync.gif)

**Optimistic delete: rollback and Retry when the request fails**

![Delete rollback](docs/gifs/delete-rollback.gif)

**Product wizard: SKU rules, fragile rules, review and submit**

![Product wizard](docs/gifs/wizard.gif)

**Draft restored after a refresh**

![Draft resume](docs/gifs/draft.gif)

| Products (filters from the URL)                                | Card view                                                 |
| -------------------------------------------------------------- | --------------------------------------------------------- |
| ![Products table](docs/screenshots/products-table.png)         | ![Card view](docs/screenshots/products-cards.png)         |
| **Failed delete: rollback + Retry**                            | **Quick edit**                                            |
| ![Delete rollback toast](docs/screenshots/delete-rollback.png) | ![Quick edit modal](docs/screenshots/quick-edit.png)      |
| **Wizard: SKU format and duplicate check**                     | **Wizard: fragile item rules**                            |
| ![SKU errors](docs/screenshots/wizard-sku-errors.png)          | ![Fragile fields](docs/screenshots/wizard-fragile.png)    |
| **Wizard: review**                                             | **Resume saved draft**                                    |
| ![Review step](docs/screenshots/wizard-review.png)             | ![Draft prompt](docs/screenshots/wizard-draft-prompt.png) |

<img src="docs/screenshots/mobile-filters.png" alt="Mobile filter drawer" width="260" />

_Mobile filter drawer_

## Local setup & run

```bash
npm install
npm run dev
npm run test
npm run build
```

## Technical Rationale & Architecture Questions

### 1. Race Condition Handling

_How did you handle potential race conditions when a user types rapidly into the search input while asynchronous API requests are in flight?_

- The input keeps its own value and only dispatches `searchChanged` 300ms after the last key press, so fast typing sends one request instead of one per letter.
- RTK Query caches each filter combination separately (the whole filter object is the cache key). The page reads `currentData`, which only belongs to the current filters. If an older request for "ph" finishes after the one for "phone", it is stored under "ph" and never shown for "phone".
- Same requests that are already in flight are not sent twice.

### 2. State Distribution Boundaries

_What was your architectural reasoning for separating state between Redux Toolkit, API Cache, and React Hook Form?_

| Where           | What                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| URL             | Shareable list filters (search, category, sort, page). Synced into the filter slice on load and on Back/Forward                |
| RTK slices      | Client state used by more than one component: filters, view mode, toasts, wizard draft (+ prompt status), local changes        |
| RTK Query cache | Everything from the server: product lists per filter, categories, product detail. Optimistic changes are patches on this cache |
| React Hook Form | Values and errors of the form being edited (wizard, quick edit)                                                                |

Server data is never copied into slices, and key presses don't go through Redux. The one exception is the local changes slice: DummyJSON doesn't save created, edited or deleted products, so the changes are kept there. While there are any, the list is built in the browser from all products with the changes applied, so search, sort and pages stay right (otherwise a deleted product comes back when the sort changes). The only link between the form and Redux is the draft: a debounced snapshot of the form values is saved to the draft slice, and a small store middleware writes it to localStorage.

### 3. Re-render Optimization

_What specific techniques or React patterns did you apply to prevent unnecessary re-renders in the dynamic SKU variations field array (useFieldArray)?_

- `field.id` is used as the row key, so removing a row doesn't remount or mix up the other rows.
- Each variation row is a `memo` component and gets only stable props (`control`, `register`, `remove`, index).
- Inputs are registered (uncontrolled), so typing doesn't re-render the parent.
- Each row reads its own errors with `useFormState({ name: "variations.N" })`, so an error in one row only re-renders that row.
- Validation starts when a field is left or Next is clicked (`mode: "onTouched"` + `trigger()` per step), not on every key press of a field the user hasn't finished yet.

### 4. Resilience Strategy

_How did you implement state rollback for optimistic updates when API calls fail?_

In the mutation's `onQueryStarted`:

1. Find every cached `getProducts` list that contains the product and change it right away with `updateQueryData`. A delete also lowers the total of the other cached pages of the same list. Quick Edit also changes the `getProductById` cache.
2. Before changing anything, remember what is needed to undo it: for a delete the product and its position in each list, for an update the old values of the changed fields.
3. If the request fails, put that back by product id: the deleted product goes back to its position (and the total goes up again), the updated fields get their old values. A field is only put back if it still has the value from this request, so a newer edit of the same product is kept. Quick Edit only sends the fields that were changed.
4. Show an error toast. The toast stores the failed request as plain data (`{ endpoint, args }`), and the Retry button sends the same mutation again, with the same optimistic update and rollback.

I don't use `patch.undo()` for this. It restores the old list as a whole (and `undo` of an update writes to an array index), so when two requests run at the same time, rolling back one would also undo the other.

A delete or edit is also added to the local changes slice when it starts and taken out again if it fails, so a list that loads in the meantime has it too. When the request is done the lists are loaded again, so the product moves to its new place in the sort or search.
