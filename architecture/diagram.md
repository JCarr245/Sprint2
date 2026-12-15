# HouseFlow Architecture Diagram

This diagram shows how **HouseFlow** is architected today across the Next.js App Router frontend, server API routes (`/api/weather` and `/api/ai`), Supabase Auth + PostgreSQL with Row-Level Security (RLS) on every table, and external Gemini / Open-Meteo / Nominatim services.

---

## Current System Architecture (Labs 4–8 & Sprint 2)

```mermaid
flowchart TB
    subgraph Browser["Housemate Browser (Phone or Laptop)"]
        UI["React Client UI (HouseFlowApp, Home/TodayTab, SuppliesTab, ChoresTab, RepairsTab, RoommatesTab, AuthScreen)"]
        Logic["Client Logic and Validation (logic.ts, aiClient.ts, types.ts)"]
        LocalPrefs[("Browser localStorage (house address, roommate phones, landlord contact, in-app reminders, last daily check reset date)")]

        UI -- "Compute rotations, countdowns, and daily reset" --> Logic
        UI -- "Read and save local household settings" --> LocalPrefs
        LocalPrefs -- "Return cached settings" --> UI
    end

    subgraph NextServer["Next.js App Server (Vercel / Local Node)"]
        NextPages["Next.js App Router Pages (layout.tsx, page.tsx)"]
        WeatherAPI["GET /api/weather (route.ts, weather.ts)"]
        AIAPI["POST /api/ai (route.ts, geminiServer.ts, prompts/house-chat.ts)"]
    end

    subgraph Supabase["Supabase (Auth and PostgreSQL + RLS)"]
        Auth["Supabase Auth (Email/password and magic-link JWT sessions)"]
        Postgres[("PostgreSQL Database (households, housemates, dish_entries, chores, supply_items, repair_issues, house_rules, reminders, ui_preferences + RLS)")]
    end

    subgraph ExternalAPIs["External Services (Server-Side Only)"]
        Nominatim["OpenStreetMap Nominatim + Open-Meteo Geocoding"]
        OpenMeteo["Open-Meteo Forecast API (Fahrenheit hourly weather)"]
        Gemini["Google Gemini API (gemini-3.5-flash-lite)"]
    end

    UI -- "1. HTTP GET / request" --> NextPages
    NextPages -- "2. HTML shell and JS/CSS bundle" --> UI

    UI -- "3. Sign-in and session JWT" --> Auth
    Auth -- "4. Authenticated user session" --> UI

    UI -- "5. Authenticated CRUD (supabaseData.ts, enforced by RLS)" --> Postgres
    Postgres -- "6. Household rows scoped to auth.uid()" --> UI

    UI -- "7. GET /api/weather?address=... or ?lat=&lon=" --> WeatherAPI
    WeatherAPI -- "8. Geocode street address" --> Nominatim
    WeatherAPI -- "9. Fetch Fahrenheit forecast" --> OpenMeteo
    WeatherAPI -- "10. JSON forecast + resolvedLocation" --> UI

    UI -- "11. POST /api/ai (summary, reminder draft, Ask the House)" --> AIAPI
    AIAPI -- "12. Structured prompt + Zod-validated JSON" --> Gemini
    AIAPI -- "13. Grounded JSON response" --> UI
```

### Architecture Highlights
- **Client & Mobile-First UI (`app/src/components/`):** 5-tab navigation (`Supplies`, `Chores`, centered `Home`, `Repairs`, `Roommates`) with top header address synced to the active weather location, Light/Dark mode toggle, and household member switcher.
- **Supabase PostgreSQL + RLS (`architecture/schema.sql`, `architecture/policies.sql`, `app/src/lib/supabaseData.ts`):** Stores households, dishes, chores, supplies, repairs, daily house rules, and UI preferences in PostgreSQL with `auth.uid()` Row-Level Security (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) on every table.
- **Server-Side API Proxies (`app/src/app/api/`):**
  - `/api/weather` geocodes user-entered addresses (Nominatim + Open-Meteo geocoding fallback) and proxies Fahrenheit forecasts from Open-Meteo without exposing client location logic.
  - `/api/ai` builds grounded house-state prompts (`app/prompts/house-chat.ts`) and calls Google Gemini (`GEMINI_API_KEY` stays server-only) with Zod schema validation (`app/src/lib/aiSchemas.ts`).
- **Automated Testing & CI (`.github/workflows/test.yml`):** GitHub Actions runs Vitest (`54` tests across `13` test files) and TypeScript checks on every push and pull request.
