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

The search input keeps its own value and only updates Redux 300ms after the user stops typing. So typing "phone" quickly sends one request, not five.

For responses that still come back out of order, I rely on RTK Query. Every filter combination has its own cache entry, and the list renders `currentData`, which only belongs to the current filters. If the "ph" request finishes after "phone", it just gets cached under "ph" and never shows up on screen.

### 2. State Distribution Boundaries

_What was your architectural reasoning for separating state between Redux Toolkit, API Cache, and React Hook Form?_

I split it by who owns the data:

- **URL**: search, category, sort and page, because they need to survive a refresh and be shareable. They are synced into the filter slice.
- **Redux slices**: client state that several components need, like filters, view mode, toasts and the wizard draft.
- **RTK Query**: anything that comes from the API. I don't copy server data into slices.
- **React Hook Form**: form values and errors while the user is typing. Key presses don't go through Redux.

The form only touches Redux through the draft. A debounced copy of the form values is saved there, and a middleware writes it to localStorage.

One exception: DummyJSON doesn't really save adds, edits or deletes, so I keep them in a small `localChanges` slice. While there are local changes, the list is built in the browser from all products. Otherwise a deleted product would come back after changing the sort.

### 3. Re-render Optimization

_What specific techniques or React patterns did you apply to prevent unnecessary re-renders in the dynamic SKU variations field array (useFieldArray)?_

- Each variation row is its own `memo` component and only gets stable props (`control`, `register`, `remove` and the index).
- Inputs use `register` instead of controlled state, so typing in one row doesn't re-render the whole list.
- Rows read their own errors with `useFormState({ name: "variations.N" })`, so an error in one row only re-renders that row.
- `field.id` is the key, so removing a row doesn't mix up the others.
- Validation runs on blur and on Next (`mode: "onTouched"`), not on every key press.

### 4. Resilience Strategy

_How did you implement state rollback for optimistic updates when API calls fail?_

Everything happens in the mutation's `onQueryStarted`. Before the request finishes, I update every cached list that has the product with `updateQueryData`, and keep what I need to undo it: the removed product and its position for a delete, the old field values for an update.

If the request fails, I put those back by product id and show an error toast. The toast stores the failed request (`{ endpoint, args }`), so Retry just runs the same mutation again.

I didn't use `patch.undo()` because it restores the whole old list. With two requests running at the same time, undoing one would also undo the other.
