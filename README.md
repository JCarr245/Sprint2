# Jacob Carrasco: HouseFlow — Systems Analysis and Design Project

## Context

- **My user:** Off-campus college student roommates sharing a rental house.
- **Their problem:** Desynchronized class and work schedules cause dirty dishes to pile up in the sink, trash pickup to be missed, shared supplies to run out unnoticed, and routine cleaning or landlord repair tracking to fall onto whichever frustrated roommate steps in first.
- **The system:** **HouseFlow** is a mobile-first household coordination web app that gives roommates a shared hub for daily checks, weather-aware house status, weekly rotating chores with countdowns/checklists, room-grouped supplies, landlord repair logs, roommate contacts, and Gemini-powered Q&A and summaries.
- **Working alone or in a pair:** Working alone (Jacob Carrasco).

## Where the work lives

| What | Link |
|---|---|
| Live app | [https://lab04-cyan.vercel.app](https://lab04-cyan.vercel.app) *(Lab 4 deployment — redeploy from `JCarr245/Sprint2` with Root Directory `app` for Sprint 2 updates)* |
| Requirements | [discovery/requirements.md](discovery/requirements.md) |
| Spec (Labs 4–8 & Sprint 2) | [specs/v1-spec.md](specs/v1-spec.md) |
| User stories | [specs/user-stories.md](specs/user-stories.md) |
| Architecture diagram | [architecture/diagram.md](architecture/diagram.md) |
| Data model (ERD) | [architecture/erd.md](architecture/erd.md) |
| Database schema & RLS policies | [architecture/schema.sql](architecture/schema.sql), [architecture/policies.sql](architecture/policies.sql) |
| AI feature spec & eval | [specs/ai-feature.md](specs/ai-feature.md), [specs/ai-eval-results.md](specs/ai-eval-results.md), [specs/ai-eval.csv](specs/ai-eval.csv) |
| Automated CI workflow | [.github/workflows/test.yml](.github/workflows/test.yml) |

## Folders

| Folder | What goes in it |
|---|---|
| `labs/` | Lab artifacts (`lab-01/` to `lab-08/`) |
| `sprints/` | Sprint plans and reviews |
| `discovery/` | Interview notes (names removed) and `requirements.md` |
| `design/` | Flows, mockups, design decisions, usability test notes |
| `specs/` | User stories, feature specs, task lists, AI feature spec & evals |
| `architecture/` | Architecture diagrams, ERD, SQL schema, and RLS policies |
| `app/` | Next.js + Supabase + Gemini HouseFlow application & Vitest suite |
| `peer-review/` | Peer code review of a classmate's system |
