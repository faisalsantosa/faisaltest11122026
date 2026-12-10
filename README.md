# Product & Inventory Management Portal

Inventory portal built on the [DummyJSON](https://dummyjson.com/docs/products) products API.

- **Live:** https://faisaltest11122026.vercel.app
- **GitHub:** https://github.com/faisalsantosa/faisaltest11122026

**Stack:** Next.js 16 (App Router), React 19, TypeScript (strict, no `any`), Redux Toolkit + RTK Query, React Hook Form + Yup, Tailwind CSS (no UI library), Vitest + React Testing Library + MSW.

**Next.js:** pages and layout are server components (with metadata), interactive parts are client components. Uses `next/font`, `next/image` (product thumbnails), `next/link`, and `next/dynamic` (the quick edit form is only loaded when Edit is clicked).

## Screenshots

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

## Features

**`/products`**

- Search (300ms debounce), category filter (categories from the API), sort and pagination
- Filters are kept in the URL, e.g. `/products?search=phone&category=smartphones&sort=price_desc&page=2`. Refresh, a shared link and the Back button all restore the same view
- Table / card view toggle, loading skeletons, empty state, slide-out filter drawer on mobile
- Delete and Quick Edit are optimistic. 20% of update/delete requests fail on purpose; the change is rolled back and an error toast with **Retry** is shown

**`/products/new`**

- 3 input steps + Review: basic info → pricing & SKU variations → shipping → review
- Yup validation per step. SKU format `SKU-ABC-1234`, duplicate SKUs are rejected, and fragile items require the hazardous disclaimer and shipping notes (`yup.when`)
- Review screen with an Edit button per section, no data is lost when going back
- Draft is saved automatically (Redux + localStorage). Opening the page again asks **"Resume saved product draft?"**

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run test
npm run build
```

Other scripts: `npm run test:coverage`, `npm run lint`, `npm run typecheck`, `npm run format`.

The failure rate can be changed with `NEXT_PUBLIC_SIMULATED_FAILURE_RATE` (see `.env.example`, default `0.2`). Tests run with `0`.

## Tests

113 tests, run with `npm run test`.

- **Yup schemas:** SKU format, duplicate SKUs, price/stock/discount bounds, fragile logic
- **Redux slices:** filter updates, draft saving + localStorage, toasts
- **Optimistic rollback:** real store + MSW returning 500, checks the cache before and after the rollback and the Retry
- **Wizard integration (MSW):** fills every step with user-event and submits `POST /products/add`

Coverage (`npm run test:coverage`) is measured on schemas, helpers, slices and the API layer, with an 80% threshold. Current numbers: ~98% statements, ~95% branches. The `/products` UI components are not covered by tests.

## Project structure

```
src/
  app/               routes (/products, /products/new)
  components/        header, toaster, shared UI (modal, form field)
  features/products  list page: table, grid, filters, delete + quick edit
  features/wizard    product wizard: steps, schemas, draft prompt
  hooks/             URL <-> Redux filter sync
  lib/               pure helpers (query building, formatting, draft storage)
  services/          RTK Query API + base query with simulated failure
  store/             store setup and slices
  test/              MSW handlers, mock data, test setup
```

## Questions

### 1. How do you prevent race conditions when the user types quickly in search?

- The input keeps its own value and only dispatches `searchChanged` 300ms after the last key press, so fast typing sends one request instead of one per letter.
- RTK Query caches each filter combination separately (the whole filter object is the cache key). The page reads `currentData`, which only belongs to the current filters. If an older request for "ph" finishes after the one for "phone", it is stored under "ph" and never shown for "phone".
- Same requests that are already in flight are not sent twice.
- While typing, the URL is updated with `replaceState`, so the history doesn't fill up with every search term.

### 2. How is state split between RTK slices, the API cache and React Hook Form?

| Where           | What                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| URL             | Shareable list filters (search, category, sort, page). Synced into the filter slice on load and on Back/Forward                |
| RTK slices      | Client state used by more than one component: filters, view mode, toasts, wizard draft (+ prompt status)                       |
| RTK Query cache | Everything from the server: product lists per filter, categories, product detail. Optimistic changes are patches on this cache |
| React Hook Form | Values and errors of the form being edited (wizard, quick edit)                                                                |

Server data is never copied into slices, and key presses don't go through Redux. The only link between the form and Redux is the draft: a debounced snapshot of the form values is saved to the draft slice, and a small store middleware writes it to localStorage.

### 3. How do you avoid unnecessary re-renders in `useFieldArray`?

- `field.id` is used as the row key, so removing a row doesn't remount or mix up the other rows.
- Each variation row is a `memo` component and gets only stable props (`control`, `register`, `remove`, index).
- Inputs are registered (uncontrolled), so typing doesn't re-render the parent.
- Each row reads its own errors with `useFormState({ name: "variations.N" })`, so an error in one row only re-renders that row.
- Validation starts when a field is left or Next is clicked (`mode: "onTouched"` + `trigger()` per step), not on every key press of a field the user hasn't finished yet.

### 4. What is the rollback strategy?

In the mutation's `onQueryStarted`:

1. Find every cached `getProducts` list that contains the product (via its `Product` tag) and patch it with `updateQueryData`. Quick Edit also patches the `getProductById` cache.
2. Keep the patch results.
3. If the request fails, call `patch.undo()` on each of them, so the cache goes back to how it was before.
4. Show an error toast. The toast stores the failed request as plain data (`{ endpoint, args }`), and the Retry button sends the same mutation again, with the same optimistic update and rollback.

There is no refetch after a successful change because DummyJSON doesn't save it (a refetch would bring the old data back).

## Known limitations (DummyJSON)

- Changes are not saved by the API. After a refresh, deleted or edited products are back, and new products never show up in the list (the API always returns id `195`).
- Search can't be combined with category in the API, so in that case all search results are loaded (`limit=0`) and filtered and paginated on the client.
- Sorting by price uses the original price, not the discounted one.
