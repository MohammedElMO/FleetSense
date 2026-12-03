# features/_template/ — copy this to start a new feature screen

1. `cp -r src/features/_template src/features/<your-feature>`
2. Replace `TEMPLATE` everywhere; fill `api.ts` with your hooks (one per endpoint).
3. Write the zod schema of your form in `form-schema.ts`.
4. Build components ONLY from `@/design-system`.
5. Add `src/app/lab/<your-feature>/page.tsx` (thin: compose your feature).
6. Add one entry in `src/lab/registry.ts`.
7. `pnpm gen:api` to refresh the typed client if the API changed.

Checklist: `docs/adding-a-feature-screen.md`.
