# Adding a feature screen (Model Lab page)

Every AI feature gets one screen under `/lab/<feature>` with three tabs:
**Try it | Model card | About**. The resale screen is the reference
implementation — copy its shape.

1. **Registry entry** in `frontend/src/lab/registry.ts`: id, name, kind
   (`ml|stats|finance|simulation|optimization|bigdata`), mode
   (`active|passive`), status, route, one-line description. The sidebar and the
   `/lab` index pick it up automatically.
2. **Feature folder** `frontend/src/features/<feature>/` — copy
   `features/_template/`:
   - `api.ts`: one TanStack Query hook per endpoint (typed via the generated
     client — run `pnpm gen:api` first if the API changed).
   - `form-schema.ts`: zod schema mirroring the API request.
   - `components/`: the form, the result view, the model card view.
   - `index.ts`: public surface.
3. **Page** `frontend/src/app/lab/<feature>/page.tsx` — thin: compose
   `FeaturePage` from the design system with your feature components. No logic
   in the page.
4. **Design system only.** Build UI exclusively from `@/design-system`
   (see `docs/design-system.md` and `/lab/design-system`). If a component is
   missing and generic, add it to the design system — not to your feature.
5. **States everywhere**: loading, empty, error (with retry). No mock data.
   Numbers only through `format.ts`.
6. **Tests**: hooks/components with Vitest + Testing Library; see
   `features/resale` tests and `design-system/*.test.tsx`.

Definition of done for a screen: all three tabs render real API data, all
states handled, `pnpm lint && pnpm typecheck && pnpm test` green.
