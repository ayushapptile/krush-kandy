# fpstaging

Expo (SDK 57) app with expo-router file-based routing and Redux Toolkit.

## Setup

```bash
npm install
cp .env.example .env   # fill in API_URL and the SHOPIFY_* values
npm start
```

Then `npm run ios`, `npm run android`, or `npm run web`.

## Scripts

| Script                      | Purpose                         |
| --------------------------- | ------------------------------- |
| `npm run lint` / `lint:fix` | ESLint (expo config + prettier) |
| `npm run format`            | Prettier write                  |
| `npm run typecheck`         | `tsc --noEmit`                  |

## Layout

```
src/
  app/                routes (expo-router); _layout.tsx wires providers
  store/
    index.ts          configureStore + redux-persist
    hooks.ts          useAppDispatch / useAppSelector
    slices/           feature slices
    api/base.api.ts   RTK Query REST base (apptile-server)
    api/shopify.api.ts RTK Query GraphQL base (Shopify Storefront)
  components/         shared UI
  lib/
    env.ts            typed config from app.config.ts extra
    log.ts            captureError — swap in a crash reporter here
    secure-storage.ts
```

## Shopify

Storefront API only, via RTK Query with `graphqlRequestBaseQuery` — so GraphQL shares the
Redux cache instead of adding a second client. `SHOPIFY_API_VERSION` defaults to `2026-07`.

```ts
const { data, isLoading, error, refetch } = useGetStorefrontOverviewQuery(10);
```

Add queries as endpoints in `shopify.api.ts` (or `shopifyApi.injectEndpoints`).

> **Never put an Admin API token (`shpat_…`) in this app.** Client bundles are extractable, so an
> Admin token in the app is a full store compromise. Admin-scoped work belongs behind
> `apptile-server`; call it through `base.api.ts`.

## Notes

- Config lives in `app.config.ts` and reads `.env`; app code reads it through `Env` in `src/lib/env.ts`, which throws on missing values when `APP_ENV=production`.
- Only the `app` slice is persisted; RTK Query caches are deliberately not.
- Add REST endpoints with `baseApi.injectEndpoints(...)` rather than editing `base.api.ts`.
- `secure-storage.web.ts` falls back to `localStorage`, which is not encrypted — don't rely on it for secrets on web.
