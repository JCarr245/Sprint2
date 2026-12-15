# User Stories: HouseFlow

**Source of truth:** [discovery/requirements.md](../discovery/requirements.md)  
**Target persona:** Off-campus student housemate using a mobile phone app (e.g., Alex, living in a shared 4-bedroom rental)

This document captures the user stories and testable acceptance criteria for **HouseFlow**, aligned with the updated mobile-app scope (no morning bathroom check-in queue; expanded household maintenance covering supplies, kitchen/fridge upkeep, exterior/seasonal chores, and repair tracking).

---

## Core Household Chore & Reminder Story

### US-0: Track Household Chores and Reminders (`FR-1`, `FR-2`, `FR-3`, `FR-4`)
**Priority:** Must Have

> **As a** college student living off campus,  
> **I want** a way to track the chores that need to get done around the house,  
> **so that** we can keep everything clean and in order.

**Acceptance Criteria:**
- [ ] **Dirty dishes reminder (`FR-1`):** **WHEN** someone marks that they left dirty dishes, they are reminded about it at some point during the day if the dishes remain uncleaned (and no reminder is sent if they have already been marked cleaned).
- [ ] **Garbage day night-before reminder (`FR-4`):** **WHEN** it is garbage day, the assigned housemate (or household) is reminded the night before to take the trash out.
- [ ] **Weekly rotating cleaning reminder (`FR-3`):** Housemates are reminded weekly to clean specific parts of the house, with assignments cycled fairly through everyone in the house on a rotating schedule.

---

## Detailed Feature User Stories

### US-1: Log and Track Dirty Dishes in the Sink (`FR-1`)
**Priority:** Must Have

> **As an** off-campus student housemate,  
> **I want to** log dirty dishes left in the sink (showing who left them and how long they have been there), receive a daytime reminder if they remain uncleaned, and mark them cleared when washed,  
> **so that** the kitchen sink stays usable for cooking without passive-aggressive group texts or one roommate washing everyone else's dishes.

**Acceptance Criteria:**
- [ ] A verified housemate can log a dirty-dish entry in **under 3 taps** on their phone (`NFR-2`).
- [ ] Each active dish entry displays the housemate identifier (no personal email/student ID), an optional short note, and the timestamp or live elapsed duration since it was logged.
- [ ] **WHEN** a housemate marks that they left dirty dishes, the system triggers/schedules a daytime reminder to that housemate if the entry still remains uncleaned (`US-0`).
- [ ] A housemate can mark a dish entry as cleared/washed in **1 tap**, removing it from the active sink list and canceling any pending reminder for that entry.
- [ ] Changes sync to other household members' phones in **under 1 second** via real-time updates (`NFR-3`).

---

### US-2: Quick Chore Status Switcher (`FR-2`)
**Priority:** Must Have

> **As an** off-campus student housemate,  
> **I want to** switch any shared household chore between `open`, `in_progress`, and `completed` with clear visual indicators,  
> **so that** everyone can see at a glance what still needs to be done and what a roommate is already handling.

**Acceptance Criteria:**
- [ ] The mobile hub lists shared household tasks grouped by room/area with a clear status badge for `open`, `in_progress`, and `completed`.
- [ ] A verified housemate can add a new chore with a title, room/category, and optional assignee or due note.
- [ ] A verified housemate can switch a chore's status (`open` → `in_progress` → `completed`) in **under 3 taps** on mobile (`NFR-2`).
- [ ] Updating a chore status persists to the database and reflects across connected household phones in **under 1 second** (`NFR-3`).
- [ ] Reloading the app preserves all chores and their current statuses.

---

### US-3: Garbage Day Night-Before Reminder (`FR-4`)
**Priority:** Must Have

> **As an** off-campus student housemate,  
> **I want** the household (or assigned roommate) to be reminded the night before garbage day to take the trash out,  
> **so that** trash pickup is never missed and bags do not pile up for another week.

**Acceptance Criteria:**
- [ ] A verified housemate can configure the household's weekly garbage/recycling pickup day (e.g., Tuesday morning pickup → reminder Monday evening).
- [ ] **WHEN** it is garbage day, the system sends/displays a night-before reminder to take the trash bins out (`US-0`).
- [ ] Once the trash chore is marked `completed`, it records who took the bins out and clears the active reminder.

---

### US-4: Weekly Rotating House-Cleaning Schedule (`FR-3`)
**Priority:** Must Have

> **As an** off-campus student housemate,  
> **I want** weekly reminders to clean specific parts of the house—kitchen, main floor bathroom, basement bathroom, floors, and living-space surfaces—with countdowns and checklists when working on a task,  
> **so that** maintenance responsibilities stay organized without anyone manually reassigning chores every week.

**Acceptance Criteria:**
- [x] Recurring weekly chores cover *Wipe Down Kitchen*, *Clean Main Floor Bathroom*, *Clean Basement Bathroom*, *Clean Floors* (sweep, mop, vacuum), *Wipe Down Surfaces* (dining & coffee tables), and *Take Out Garbage (Sundays)*.
- [x] Each weekly chore displays a countdown of when it was last cleaned and when the next weekly cleaning is due, plus an expandable checklist shown while `in_progress`.
- [x] An on-demand *Run Dishwasher* chore sits outside weekly rotation, alerting the house while running and prompting to unload when finished.
- [x] Weekly assignments cycle through roommates via `Advance Week`.

---

### US-5: Shared Household Supplies & Restock Tracker (`FR-5`)
**Priority:** Must Have

> **As an** off-campus student housemate,  
> **I want to** see supplies organized by room (`Kitchen`, `Main Floor Bathroom`, `Basement Bathroom`, `Cleaning Supplies`) and flag items low before marking them out,  
> **so that** we don't run out of essentials mid-week or end up buying duplicates.

**Acceptance Criteria:**
- [x] Supplies are organized across **Kitchen**, **Main Floor Bathroom**, **Basement Bathroom**, and **Cleaning Supplies** (including Paper Towels, Toilet Paper, Hand Soap, Dish Soap, Dishwasher Pods, Swiffer Pads, Clorox Wipes, Windex, etc.) with `Stocked`, `Low`, and `Out` summary counts.
- [x] **Flag Out** becomes available only after an item has been flagged **Low**, and **Restocked** returns it to `stocked`.
- [x] Supply status changes persist to Supabase across sessions.

---

### US-6: Repairs, Landlord Contact & Repair History (`FR-6`)
**Priority:** Should Have

> **As an** off-campus student housemate,  
> **I want** the landlord's phone number at the top of Repairs, an inline form that logs issues with date/time, and a collapsible repair history of resolved issues,  
> **so that** maintenance issues don't get forgotten or reported twice.

**Acceptance Criteria:**
- [x] A **Landlord Contact** card sits at the top of `Repairs` to store and dial the landlord's phone number.
- [x] Housemates can log a repair issue inline with description, location, and timestamp, keeping open issues visible until marked **Fixed**.
- [x] A collapsible **Repair History** dropdown lists resolved fixes with reported and fixed timestamps.

---

### US-7: Daily House Checks with Auto-Reset (`FR-7`)
**Priority:** Must Have

> **As an** off-campus student housemate,  
> **I want** four core daily checks (`Light check`, `Door check`, `Clean up leftover trash`, `Rinse any dishes in sink`) that automatically reset each new day,  
> **so that** evening checks start fresh every day without manual unchecking.

**Acceptance Criteria:**
- [x] Housemates can toggle daily checks in 1 tap and add custom checks on **Home**.
- [x] Checked rules automatically reset when a new local calendar day begins.
- [x] Rule updates and check-offs persist in Supabase.

---

### US-8: Verified Household Access, Roommates & Address Weather (`NFR-1`, `NFR-4`)
**Priority:** Must Have (Prerequisite)

> **As an** off-campus student housemate,  
> **I want** verified access with Row-Level Security, a Roommates directory tab with phone numbers, and customizable house address weather synced with the app header,  
> **so that** our household hub reflects our real housemates, real house address, and local forecast securely.

**Acceptance Criteria:**
- [x] Supabase Auth + Row-Level Security enforce per-user ownership on all tables (`architecture/policies.sql`).
- [x] A **Roommates** tab (5th tab with centered **Home** button) lets housemates add, edit, rename, and remove roommate names and phone numbers.
- [x] Housemates can edit the house address in the **Home** weather card; Open-Meteo Fahrenheit weather and the top header address both update to match.
- [x] An AI assistant (`Ask the House`, `AI Daily Summary`, and `Remind` drafts) provides grounded household answers backed by a 12-case evaluation (`specs/ai-eval-results.md`).

---

## Out of Scope (`FR-8`)

- **Morning Bathroom Check-In / Shower Queue:** Intentionally omitted as unnecessary overhead; bathroom cleaning remains tracked in the weekly rotation (`US-4`).
- **Financial Split Payments / Rent & Utility Collections (`Won't Have`):** HouseFlow will **not** process rent, utility bills, or split payments. Roommates already handle financial splits through dedicated tools such as Venmo and Splitwise.

---

## Cross-Cutting Non-Functional Requirements Checklist

| ID | Category | Acceptance Target |
|---|---|---|
| `NFR-1` | Privacy | Never expose real personal names, emails, phone numbers, or student IDs publicly. |
| `NFR-2` | Usability | Mobile-first layout where core daily actions require **under 3 taps** on a phone. |
| `NFR-3` | Performance | Page loads and state updates sync in **under 1 second** via Supabase real-time updates. |
| `NFR-4` | Security | All household data is gated behind authentication and household membership (invite code / link). |
| `NFR-5` | Cost | Runs entirely on free tiers of Vercel and Supabase ($0 hosting cost). |
