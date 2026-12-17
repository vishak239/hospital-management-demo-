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
- Intake → plan flow: `checkInPatient` (nurse form) creates a `pre_consult` patient,
  `sendToDoctor` flips `queueStage` to `with_doctor` and sets `focusPatientId`; the doctor
  view reads `focusPatientId` as its selection. `admit_patient` converts a matching
  checked-in patient in place — do not create a second record.
- Room colour is derived, never stored: `roomDisplayStatus()` in `lib/occupancy.ts` maps
  occupants → vacant / occupied / discharge_pending. `room.status` only tracks
  available/occupied/maintenance for the older views.
- After any patient↔room mutation, wrap the new data in `withSyncedRooms()` so `room.patientIds`
  and `room.status` stay in step with `patient.roomId`.
- Bills are computed on demand by `buildBill()` in `lib/billing.ts` (room tariff × days +
  therapy prices + a flat diet charge). Nothing about money is persisted.
- Therapy rows derive their Morning/Afternoon/Evening group from the slot start hour
  (`windowForHour`), never from stored data; `completeBooking`/`reopenBooking` toggle
  `completedAt` and the status.
- `completeDischarge` snapshots `dischargedOn` / `dischargedFromRoom` / `settledAmount`
  before nulling `roomId` and cancelling the patient's diets and scheduled bookings, so the
  follow-up list still has an amount to show.
- The invoice lives in `#invoice-print`; `@media print` in `app/globals.css` hides everything
  else, so "Print / Save PDF" only needs `window.print()`.
- WhatsApp follow-ups: `followUpMessage` / `whatsappLink` in `lib/whatsapp.ts` (strip phone
  to digits, prefix 91 for 10-digit numbers). Clipboard writes need a fallback because
  plain-http origins block `navigator.clipboard`.
- Vitals and allergy formatting live in `lib/clinical.ts`; use those helpers instead of
  re-deriving "Day 3 of 7" or "BP x → y" strings in views.
- Kitchen board reads `lib/kitchen.ts`: `kitchenRows()` resolves a diet row (patient, room,
  delivery state) and `kitchenSummary()` feeds the shared `DeliveryBanner`. Delivery status is
  derived — `deliveredAt` set → delivered, cancelled → cancelled, past `time` → late — so never
  store a status field. Prep counts exclude cancelled orders but include delivered ones.
- `GEMINI_API_KEY` is optional. Anything that calls Gemini must keep the deterministic
  parser as a fallback and must never throw into the UI.
