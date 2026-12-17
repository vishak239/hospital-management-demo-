# Sattva Naturopathy Hospital — Operations Console

A demo hospital-management workspace for a naturopathy / Panchakarma hospital.
Module 1 ships the app shell (typed dummy data, role switcher, live clock, therapy
slot board), Module 2 adds a reusable AI voice & text command engine, Modules 3–4 cover
nurse intake, the doctor command workspace and the interactive room grid, and Module 5
runs the kitchen: prep totals plus a caretaker delivery tracker.
There is no database — everything lives in React Context and `localStorage`.

## Stack

- Next.js 15 (App Router) + React 19
- TypeScript (strict)
- Tailwind CSS v4
- Lucide icons
- Google Gemini (`gemini-2.5-flash`) via a server-side API route, with a deterministic
  fallback parser

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start
```

Optional — enable the LLM parser:

```bash
echo 'GEMINI_API_KEY=your-key' > .env.local
```

Without the key the app still works end to end: `/api/parse-command` falls back to the
deterministic parser and the confirmation card labels the source `Local parser`.

## Module 1 scope

| Area | Detail |
| --- | --- |
| Demo data | 13 rooms — 9 ward beds across General Ward / Semi-Private / AC Cottage, 3 therapy suites, 1 consultation room — 8 patients (6 admitted, 2 checked in), 7 sattvic menu items, 7 therapies, 9 bookings, 15 diet items |
| State | `DemoDataProvider` (React Context) mirrors to `localStorage` and rehydrates on load |
| Reset | "Reset demo data" in the sidebar / mobile header wipes storage and restores the seed |
| Roles | 7-tab switcher: Admin, Nurse, Doctor, Therapist, Reception, Kitchen, Patient |
| Time | Live clock in the header; 08:00–19:00 slot selector drives every schedule view |

## Module 2 scope — AI voice & text command engine

| Area | Detail |
| --- | --- |
| Command bar | `components/command-bar.tsx`, mounted on Nurse Intake, Doctor Command and Reception & Rooms |
| Voice input | Web Speech API with an `en-IN` / `ta-IN` toggle, interim transcript preview and a pulsing mic |
| Parsing | `POST /api/parse-command` → Gemini `gemini-2.5-flash`; falls back to `lib/command-parser.ts` (compound commands and clock times included) |
| Confirmation | AI card lists each parsed action, with `Confirm & Dispatch` and `Edit` (restores the typed command) |
| Dispatch | `lib/dispatch.ts` mutates rooms, patients, diets and bookings in one pass, then persists |
| Demo pills | Four one-click sample commands under the input |

### Command grammar

| Intent | Example |
| --- | --- |
| Admit | `Admit Arjun in Room 105 for 5 days for diabetes. Morning ash gourd juice, afternoon millet diet, evening steam bath` |
| Cancel therapy | `Cancel evening steam bath for Room 102 today` |
| Update diet | `Change Room 101 morning diet to Bottle Gourd juice` |
| Compound | `Change Room 102 morning diet to Bottle Gourd juice and add 10:30 AM Mud Bath` |
| Add therapy | `add 10:30 AM Mud Bath` |
| Discharge | `Discharge Room 101` |

Actions the parser can emit: `admit_patient`, `update_diet`, `cancel_diet`,
`schedule_therapy`, `cancel_therapy`, `discharge_patient`. Meal windows are
`morning` / `afternoon` / `evening` and map to fixed diet times (07:30 / 13:00 / 18:30)
and therapy slots (09:00 / 14:00 / 17:00).

## Module 3 scope — Nurse Intake & Doctor Command

| Area | Detail |
| --- | --- |
| Quick intake | One-row form (name, age, condition, BP, fasting sugar, weight, allergies) that creates a `pre_consult` patient with the vitals attached |
| Pre-consult queue | Checked-in patients waiting for a plan, with a 1-click **Send to Doctor** that marks them `with_doctor`, focuses the chart and switches to the Doctor tab |
| Doctor split view | Left: admitted + sent-by-nurse roster with room, day of stay and admission → current vitals. Right: the selected patient's Morning / Afternoon / Evening timetable above the command bar |
| Live propagation | One dispatch updates the chart, the Kitchen diet board and the Therapy floor together |
| Queue conversion | `admit_patient` matches a checked-in patient by name and admits them in place, keeping intake vitals and allergies instead of creating a duplicate |
| Timed therapies | “add 10:30 AM Mud Bath” stores the exact `time` on the booking and lands in the 10:00–11:00 slot |

## Module 5 scope — Live Kitchen Board

| Area | Detail |
| --- | --- |
| Prep sheet | Every active diet order grouped into cooking counts ("3× Vegetable khichdi") at the 05:30 summary, with the times each dish is served |
| Slot filter | All slots / Morning 07:30 / Afternoon 13:00 / Evening 18:30, defaulting to the window of the header time-slot selector |
| Delivery tracker | One row per diet item — time, room, patient, dish, assigned caretaker and status (Pending / Delivered / Late / Cancelled) |
| Mark delivered | One click stamps `deliveredAt` and flips the row to a green Delivered chip with its time; Undo clears it |
| Late flag | Derived from the live clock: an undelivered tray whose slot has passed is shown as Late, never stored |
| Cancelled | Doctor or voice cancellations stay in the tracker, struck through and marked "Not prepped", and are dropped from prep counts |
| Notification banner | Shared with the Admin overview — red when trays are overdue, amber when due within 30 minutes, otherwise the next slot |

## Module 4 scope — Reception & Interactive Room Grid

| Area | Detail |
| --- | --- |
| Occupancy bar | Live Total beds / Occupied / Vacant / Expected discharges, recomputed from patient state on every action |
| Colour-coded grid | Green vacant, coral occupied, amber discharge pending — grouped by General Ward, Semi-Private and AC Cottage with per-bed tariffs |
| Occupied cards | Room number, patient, condition, `Day 2 of 5`, plus a one-line summary of today's diet and therapy orders |
| Vacant drawer | Assign a patient from the pre-consultation queue, or admit a new one inline (same dispatcher as the command bar) |
| Occupied drawer | Transfer the patient to any room with a free bed, initiate discharge, or check out immediately |
| Discharge pending | Room turns amber, the bill is prepared (room × days + therapies + diet), and reception can jump to billing or undo |
| Billing & follow-up | Sub-tab listing pending patients with line-item bills, settle & complete discharge, or undo |
| Capacity guards | Transfers and assignments refuse full rooms and non-ward rooms |

## Module 6 scope — Therapy Schedule, Billing & Follow-up

| Area | Detail |
| --- | --- |
| Therapy schedule | Every booking for the day grouped Morning (08–12) / Afternoon (12–16) / Evening (16–19), each row showing time, room, patient, therapy, duration, therapist and status |
| Mark completed | One click sets `completedAt` and flips the row to Completed with its timestamp; Undo returns it to Scheduled |
| Cancelled sessions | Doctor or voice cancellations stay on the board, struck through and labelled "Not performed" |
| Discharge queue | All patients in Discharge Pending (amber), each with room, day of stay and the live bill total |
| Final invoice | Itemised from live state — room rent (days × tariff), each therapy with session count × price, diet (meals × ₹250) and a grand total in ₹; any inpatient can be previewed from the selector |
| Print / Save PDF | `window.print()` on an `#invoice-print` block, with `@media print` rules that hide the console so no printer setup is needed |
| Settlement | **Confirm settlement & discharge** stores `dischargedOn`, `dischargedFromRoom` and the settled amount, cancels the remaining diets/bookings and frees the room back to Vacant |
| Follow-up | Discharged & Follow-up list with a warm Tanglish message preview, **Click to WhatsApp** (`wa.me` deep link) and a 1-click copy that falls back to selecting the text when the clipboard is blocked |

### Fallback parser

`lib/command-parser.ts` is deterministic and dependency-free. It runs on the server when
`GEMINI_API_KEY` is missing or the model call fails, and in the browser if the API route
is unreachable. It understands English and a small set of Tamil intent keywords
(`அனுமதி`, `ரத்து`, `மாற்று`, `வெளியேற்ற`, `காலை` / `மதியம்` / `மாலை`).

## Layout

```
app/                  App Router entry + api/parse-command route
components/command/   confirmation card, Web Speech hook
components/command-bar.tsx  reusable AI command bar (surface + placeholder props)
components/providers/ demo-data-provider.tsx — context + localStorage
components/shell/     app shell, sidebar, role switcher, live clock, slot selector
components/views/     one view per role, switched by role-dashboard.tsx
components/ui/        small presentational kit (Card, Stat, Badge, EmptyState)
components/reception/ room card + room action drawer
components/billing/   billing panel — discharge queue, invoice, WhatsApp follow-up
components/kitchen/   delivery banner + kitchen clock hook
lib/                  types, seed, slots, lookups, storage, commands, parser, dispatch,
                      clinical, occupancy, billing, kitchen, whatsapp
```

## Data model

`lib/types.ts` defines `Room` (with `category`, `tariff`, `capacity`), `Patient` (with `Vitals`,
allergies, queue stage, `dischargePending` and the discharge snapshot (`dischargedOn`,
`dischargedFromRoom`, `settledAmount`)),
`DietItem` (with `caretaker` and `deliveredAt`), `Therapy`, `MenuItem`, `Booking` (with
`completedAt`) and the
`DemoData` aggregate. `lib/seed.ts` builds the seed; `DATA_VERSION` (currently 6)
invalidates stored demo data when the schema changes.

## Demo walkthrough

1. **Nurse** — check a patient in, then **Send to Doctor**.
2. **Doctor** — type “Admit Arjun in Room 105 for 5 days… evening steam bath”.
3. **Kitchen** — the prep sheet and the room-by-room tracker update instantly; mark a tray delivered.
4. **Therapist** — mark a session completed and watch the invoice change.
5. **Reception → Billing & follow-up** — settle a pending discharge, print the invoice, then send the WhatsApp follow-up.
6. **Reset demo data** in the sidebar restores the seed at any point.
