# HouseFlow Spec (Labs 4–8 & Sprint 2)

## Intent
HouseFlow is a mobile-first household coordination app for college students living together in off-campus shared rental houses. Because roommates have desynchronized class schedules, dirty dishes pile up in the sink, garbage night gets forgotten, shared supplies run out unnoticed, and routine indoor chores or landlord maintenance issues fall onto whichever housemate steps in first. HouseFlow gives roommates a shared mobile hub—backed by Supabase Auth & PostgreSQL with Row-Level Security, local Fahrenheit weather for the house's address, and Gemini AI summaries/Q&A—to coordinate daily checks, chores, supplies, repairs, and roommate contacts without nagging. See [discovery/requirements.md](../discovery/requirements.md) for discovery context.

## Stories and acceptance criteria
Full story list: [specs/user-stories.md](user-stories.md) | AI spec & eval: [specs/ai-feature.md](ai-feature.md) & [specs/ai-eval-results.md](ai-eval-results.md)

### US-0: Track Household Chores and Reminders (`FR-1`, `FR-2`, `FR-3`, `FR-4`)
- [x] **WHEN** someone logs dirty dishes, they see a daytime reminder after 2 hours if the dishes remain uncleaned (canceled when cleared).
- [x] **WHEN** tomorrow is garbage day, the household sees a **Trash Tonight** banner to take bins out before morning pickup.
- [x] Housemates see weekly rotating cleaning chores (`Wipe Down Kitchen`, `Clean Main Floor Bathroom`, `Clean Basement Bathroom`, `Clean Floors`, `Wipe Down Surfaces`, `Take Out Garbage (Sundays)`) plus an on-demand `Run Dishwasher` cycle tracker.

### US-1: Log and Track Dirty Dishes in the Sink (`FR-1`)
- [x] Log a dirty-dish entry in under 3 taps showing who left it, short note, and live elapsed duration.
- [x] Clear an active dish entry in 1 tap (`Clear`), persisting `cleared_at` to Supabase and removing any active reminder.

### US-2: Quick Chore Status Switcher & Dishwasher Tracker (`FR-2`)
- [x] Cycle chore status (`open` → `in_progress` → `completed`) in 1 tap via status badge/button.
- [x] **In-progress checklists:** Expanding checklists appear only when a chore is `in_progress`, with step reminders inside each category (identical checklist shared by `Clean Main Floor Bathroom` and `Clean Basement Bathroom`; `Clean Floors` combines Sweep, Mop, and Vacuum; `Wipe Down Surfaces` covers dining room and living-space coffee tables).
- [x] **On-demand `Run Dishwasher`:** Separate from weekly rotation; `in_progress` shows a live **Dishwasher Running** banner on Home/Chores, and `completed` shows an **Unload Dishwasher** reminder until marked unloaded.

### US-3: Garbage Day Night-Before & Sunday Reminder (`FR-4`)
- [x] Configure weekly garbage/recycling pickup day (`Chores` tab), default Monday pickup (Sunday evening reminder).
- [x] `Take Out Garbage (Sundays)` counts down to Sunday and clears when marked `Done`.

### US-4: Weekly Rotating House-Cleaning Countdowns (`FR-3`)
- [x] Weekly chore progress header displays completed count, progress bar, `Advance Week` rotation button, and **Last cleaned / Next scheduled** countdown under each weekly chore.

### US-5: Room-Grouped Supplies & Two-Step Out Flagging (`FR-5`)
- [x] Supplies grouped into **Kitchen**, **Main Floor Bathroom**, **Basement Bathroom**, and **Cleaning Supplies** (including Paper Towels, Toilet Paper, Hand Soap in both bathrooms and kitchen, Dish Soap, Dishwasher Pods, Trash Bags, Swiffer Pads, Clorox Wipes, Windex, All-Purpose Cleaner, Sponges).
- [x] Summary pills show total **Out**, **Low**, and **Stocked** counts.
- [x] Two-step depletion safety: **Flag Low** is shown while `stocked`; **Flag Out** unlocks only after an item is marked `low`; **Restocked** resets to `stocked`.

### US-6: Repairs, Landlord Contact & Repair History (`FR-6`)
- [x] **Landlord Contact** card at the top of `Repairs` lets housemates save/edit the landlord's phone number and tap to call (`tel:`).
- [x] Inline **Report an Issue** form records description, room/location, and timestamp, keeping open issues visible until marked `Fixed`.
- [x] Collapsible **Repair History** dropdown shows all resolved repairs with reported and fixed timestamps.

### US-7: Daily Checks with Auto-Reset (`FR-7`)
- [x] Four default daily checks on **Home**: **Light check**, **Door check**, **Clean up leftover trash**, and **Rinse any dishes in sink**.
- [x] Housemates can toggle checks in 1 tap or add custom rules, and checks automatically reset once per new local calendar day (`YYYY-MM-DD`).

### US-8: Verified Access & Roommates Directory (`NFR-4`)
- [x] Authenticated access via Supabase Auth (`Email/Password` and magic link) and Row-Level Security on every table (`architecture/policies.sql`).
- [x] **Roommates** tab (5th tab) lets the household add, edit, rename, and remove roommates along with customizable phone numbers (synced with `households.member_labels` and chore assignments).

### US-9: Customizable House Address, Weather Integration & AI Assistant (`Lab 8` & `Sprint 2`)
- [x] **Home** header displays the active house address (default `1018 E Sinto, Spokane, WA`) and updates immediately when the weather address is changed.
- [x] **Outdoor & Trash Weather** (`GET /api/weather`) geocodes any entered street address, city, or ZIP (Nominatim + Open-Meteo fallback) and displays Fahrenheit hourly forecast via Open-Meteo.
- [x] **AI Features (`POST /api/ai`):** **AI Daily Summary** on Home, **Ask the House** grounded Q&A (`HouseChatCard`), and **Remind** draft modal (`DraftReminderModal`) powered by Gemini (`gemini-3.5-flash-lite`) with Zod schemas and a 12-case evaluation suite (`specs/ai-eval.csv`).

## Screens and flow
- **User flow diagram:** [design/flow.md](../design/flow.md)
- **Architecture diagram:** [architecture/diagram.md](../architecture/diagram.md)

The mobile-first shell uses a **5-tab bottom navigation bar** with a larger centered **Home** button (**Supplies**, **Chores**, **Home**, **Repairs**, **Roommates**), a top header displaying the synced **house address**, invite code, active housemate switcher, **Light / Dark Mode** toggle, and **Sign Out**:
1. **Home (`TodayTab`):** Daily overview card, **Outdoor & Trash Weather** (with editable house address), **Tasks for Today**, **Dirty Dishes in Sink**, **Your Weekly Area**, **House Rules & Night Check** (auto-resetting daily), **AI Daily Summary**, and **Ask the House**.
2. **Supplies (`SuppliesTab`):** `Out` / `Low` / `Stocked` summary badges, room-grouped sections (**Kitchen**, **Main Floor Bathroom**, **Basement Bathroom**, **Cleaning Supplies**), `Flag Low` → `Flag Out` → `Restocked` workflow, and `+ Add Supply`.
3. **Chores (`ChoresTab`):** Weekly completion progress bar, `Advance Week`, weekly chores with **Last / Next** countdowns and `in_progress`-only checklists, on-demand **Run Dishwasher** section, and **Garbage Pickup Day** selector.
4. **Repairs (`RepairsTab`):** **Landlord Contact** number at the top, inline **Report Issue** form with date/time, open repairs list, collapsible **Repair History** dropdown, and Reminder Preview Controls.
5. **Roommates (`RoommatesTab`):** Customizable roommate names and phone numbers with add/edit/remove actions.

## Data & Persistence
Supabase PostgreSQL (`architecture/schema.sql`) with Row-Level Security (`architecture/policies.sql`) stores shared household state across `households`, `housemates`, `dish_entries`, `chores`, `supply_items`, `repair_issues`, `house_rules`, `reminders`, and `ui_preferences`:
- **`Household`**: `id`, `name` (synced with saved house address), `invite_code`, `garbage_day`, `member_labels`
- **`DishEntry`**: `id`, `household_id`, `logged_by_label`, `description`, `created_at`, `cleared_at`
- **`Chore`**: `id`, `household_id`, `title`, `area`, `status`, `assigned_to_label`, `is_weekly_rotation`, `rotation_index`, `completed_at`
- **`SupplyItem`**: `id`, `household_id`, `name`, `status`, `note`, `updated_by_label`, `updated_at`
- **`RepairIssue`**: `id`, `household_id`, `title`, `location`, `status`, `logged_by_label`, `created_at`, `reported_at`, `fixed_at`
- **`HouseRule`**: `id`, `household_id`, `title`, `subtitle`, `checked`, `last_checked_at`
- **`UiPreferences`**: `theme`, `active_tab` (`supplies` | `chores` | `today` | `repairs` | `roommates`), `active_member_label`, `simulated_hours_offset`, `force_garbage_eve`
- **Browser `localStorage` caches (per household):** saved geocoded house address (`houseflow_house_address_${householdId}`), roommate phone numbers, landlord phone number, daily rule auto-reset date, and posted in-app reminders.

## Stack & Verification
- Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Supabase JS SDK, Zod, Vitest + React Testing Library (`54` tests across `13` test files), and GitHub Actions CI (`.github/workflows/test.yml`).
