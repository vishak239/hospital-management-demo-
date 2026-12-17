# AGENTS.md

## Commands

- `npm run dev` — Next dev server (use `-p 12000` in this sandbox)
- `npm run build` — production build; must pass before every commit
- `npx tsc --noEmit` — type check only

## Conventions

- Next.js App Router, TypeScript strict, Tailwind v4 (theme tokens in `app/globals.css`).
- No backend: all state flows through `DemoDataProvider` (`components/providers/demo-data-provider.tsx`),
  which persists to `localStorage` under `sattva-demo-data` / `sattva-active-role`.
- Seed data lives in `lib/seed.ts`; bump `DATA_VERSION` when the schema changes so stored
  demo data is discarded.
- Views are per-role components in `components/views/`, selected by `role-dashboard.tsx`.
- Keep new UI on the shared kit in `components/ui/kit.tsx` and the palette in `app/globals.css`.
- AI commands: UI → `/api/parse-command` → `lib/command-parser.ts` fallback → `lib/dispatch.ts`
  (pure `applyCommandActions`) → `dispatchCommand` in the provider. Never mutate demo data
  directly from a component; always go through the dispatcher so all tabs update together.
- `GEMINI_API_KEY` is optional. Anything that calls Gemini must keep the deterministic
  parser as a fallback and must never throw into the UI.
