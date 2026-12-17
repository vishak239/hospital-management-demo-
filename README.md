# Sattva Naturopathy Hospital — Operations Console

A demo hospital-management workspace for a naturopathy / Panchakarma hospital.
Module 1 ships the app shell: typed dummy data, a role switcher, a live clock and a
therapy time-slot board. There is no backend yet — everything lives in React Context
and `localStorage`.

## Stack

- Next.js 15 (App Router) + React 19
- TypeScript (strict)
- Tailwind CSS v4
- Lucide icons

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start
```

## Module 1 scope

| Area | Detail |
| --- | --- |
| Demo data | 10 rooms (consultation, therapy, ward), 6 patients, 7 sattvic menu items, 5 therapies, 7 therapy bookings |
| State | `DemoDataProvider` (React Context) mirrors to `localStorage` and rehydrates on load |
| Reset | "Reset demo data" in the sidebar / mobile header wipes storage and restores the seed |
| Roles | 6-tab switcher: Admin, Doctor, Therapist, Reception, Kitchen, Patient |
| Time | Live clock in the header; 08:00–19:00 slot selector drives every schedule view |

## Layout

```
app/                  App Router entry (layout, page, global Tailwind theme)
components/providers/ demo-data-provider.tsx — context + localStorage
components/shell/     app shell, sidebar, role switcher, live clock, slot selector
components/views/     one view per role, switched by role-dashboard.tsx
components/ui/        small presentational kit (Card, Stat, Badge, EmptyState)
lib/                  types, seed data, slots, lookups, storage helpers, utils
```

## Data model

`lib/types.ts` defines `Room`, `Patient`, `Therapy`, `MenuItem`, `Booking` and the
`DemoData` aggregate. `lib/seed.ts` builds the seed; bumping `DATA_VERSION` invalidates
stored demo data.

## Next up

Module 2 — AI voice & text command engine on top of this shell.
