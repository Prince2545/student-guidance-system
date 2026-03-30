# Student Guidance System

A full-stack guidance product that helps students build daily plans, weekly learning structure, career roadmaps, and progress insights from a short onboarding flow.

This version is designed for a global audience (students, mentors, and schools worldwide) with configurable goals, interests, study-time budgets, and behavior-based adaptation.

## Product Snapshot

- Personalized onboarding (class, interests, goals, available study time)
- Auto-generated daily and weekly task plans
- Roadmap view for short-, medium-, and longer-horizon milestones
- Progress tracking with completion history and adaptive recommendations
- End-to-end flow validated with API smoke test + Playwright UI test

## Product Walkthrough (End-to-End Flow)

### Step 1 - Guided onboarding starts
Users begin with a quick setup to define class, interests, goals, and available study time.

![Step 1 onboarding](./docs/screenshots/01-loading-onboarding.png)

### Step 2 - Personalized Today dashboard
After onboarding, the app generates a daily task plan with completion tracking and effort insights.

![Step 2 today dashboard](./docs/screenshots/02-dashboard-today.png)

### Step 3 - Weekly plan view
Students can switch to a weekly schedule view for balanced distribution across days.

![Step 3 weekly plan](./docs/screenshots/03-weekly-plan.png)

### Step 4 - Roadmap planning
Roadmap shows 1-week, 1-month, and 3-month progression milestones.

![Step 4 roadmap](./docs/screenshots/04-roadmap.png)

### Step 5 - Progress analytics
Progress tab provides completion metrics, trend signals, and learning consistency context.

![Step 5 progress analytics](./docs/screenshots/05-progress.png)

## Who This Is For (Global Use)

- Students across regions preparing for college, jobs, entrepreneurship, or exploration
- Mentors/counselors who need a structured plan to share with learners
- Teams building guidance products that must work across different education systems

## Core Features

1. **Guided onboarding**
   - Collects class (10/11/12), interests (up to 4), goal, and available minutes/day
2. **Plan generation API**
   - Generates daily tasks and a weekly schedule from the profile
3. **Roadmap generation**
   - Returns phased career/learning roadmap by user profile and goal
4. **Progress and adaptive updates**
   - Task completion updates progress history and adaptive difficulty suggestions
5. **Persistent user state**
   - Frontend stores profile and onboarding completion in local storage

## Tech Stack

- **Frontend:** React + Vite + Zustand
- **Backend:** Node.js + Express
- **Data layer:** JSON-backed repositories (`data/*.json`)
- **Testing:** Vitest (component tests), Playwright (E2E), API smoke script

## Project Structure

```text
student-guidance-system/
├─ client/                 # React frontend
│  ├─ src/components/      # UI modules: onboarding, today, weekly, roadmap, progress
│  ├─ src/store/           # Zustand app state
│  └─ src/api/             # HTTP client + endpoints
├─ server/                 # Express API
│  ├─ src/routes/          # /generate-plan, /roadmap, /progress
│  ├─ src/controllers/     # Request handlers
│  ├─ src/services/        # Planning, scoring, adaptation logic
│  └─ src/repositories/    # JSON file repositories
├─ data/                   # Persistent JSON data
├─ scripts/                # start, smoke tests, screenshot capture
└─ docs/screenshots/       # README product screenshots
```

## API Endpoints

- `GET /health` - service health response
- `POST /generate-plan` - generate plan from user profile
- `GET /roadmap?userId=<id>` - fetch roadmap for user
- `GET /progress?userId=<id>` - fetch current progress state
- `POST /progress/update` - toggle task completion and update progress/adaptive output

## Quick Start

### Prerequisites

- Node.js 20+ (Node 22 recommended)
- npm

### Install

```bash
npm run install:all
```

### Run Full App (API + Frontend)

```bash
npm start
```

What happens:
- Installs missing `server` and `client` dependencies
- Starts API on an available port near `4000`
- Starts frontend on an available port near `5300`
- Opens the app in your default browser

## Testing

### Frontend tests

```bash
npm --prefix client run test:run
```

### API smoke test (requires API running)

```bash
node scripts/api-smoke.mjs
```

### Playwright end-to-end self-test (requires app running)

```bash
node scripts/playwright-selftest.mjs
```

## Security and Guardrails

- Sensitive files are excluded via `.gitignore` (`.env*`, key files, local token files)
- CORS and JSON body limits are enabled in API
- No hardcoded production secrets in source
- Keep credentials in environment variables, never in tracked files

## Product Notes

- Current class options are `10`, `11`, `12` and can be expanded for other academic systems.
- Goal and interest vocab can be localized for different countries/regions.
- Time planning is minute-based, making it adaptable to different school calendars and routines.

## Next Improvements

- Add role-based views (student, mentor, parent)
- Add multi-language UI and locale-aware content
- Add authentication and per-user database persistence
- Add CI workflows for lint/test/e2e on pull requests
