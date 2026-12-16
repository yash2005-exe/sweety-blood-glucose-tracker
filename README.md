# Sweety – Blood Glucose Tracker

A full-stack web app for logging up to four blood-glucose readings per day and reviewing daily, month-to-date and previous-month reports.
Built as the technical assignment for the **Junior Full Stack Developer – JavaScript & AI** role at Kenpath.

**Stack:** React 18 · Vite · Tailwind CSS · React Router · Axios · Recharts — Node.js · Express · Sequelize · PostgreSQL · JWT (HttpOnly cookie) · bcrypt · Zod — Jest + Supertest · Vitest + React Testing Library.

## Screenshots (captured from the running app)

| | |
|---|---|
| ![Login](screenshots/01-login.png) | ![Register](screenshots/02-register.png) |
| ![Dashboard](screenshots/03-dashboard.png) | ![Add reading](screenshots/04-add-reading.png) |
| ![Validation](screenshots/05-validation-error.png) | ![History](screenshots/06-history.png) |
| ![Delete confirm](screenshots/07-delete-confirm.png) | ![Reports](screenshots/08-reports.png) |
| ![Empty report](screenshots/09-reports-empty.png) | ![Profile](screenshots/10-profile.png) |
| ![Mobile dashboard](screenshots/11-dashboard-mobile.png) | ![Mobile history](screenshots/12-history-mobile.png) |

## Features

- Register / login / logout; bcrypt password hashing; JWT in an HttpOnly, SameSite=Lax cookie (`Secure` in production); protected routes on both client and API.
- Full CRUD for readings with the four slots *Morning (fasting), After breakfast, After lunch, After dinner*.
- Dashboard: greeting, today's date, 0–4 daily progress ring, latest / average / highest / lowest, recent readings, monthly chart.
- History: filters (date range, slot), pagination, responsive table/cards, edit, delete with confirmation.
- Reports: **Daily**, **Month-to-date** (1st of month → selected date) and **Previous month** (whole calendar month), computed in PostgreSQL, friendly empty states.
- Toasts, loading and error states, accessible labels, responsive layout with mobile bottom navigation.

## Architecture & folder structure

```
sweety-blood-glucose-tracker/
├── client/                 React + Vite SPA
│   ├── src/{components,pages,layouts,hooks,services,context,utils}
│   └── tests/              Vitest + React Testing Library
├── server/
│   ├── src/
│   │   ├── config/         env + Sequelize connection
│   │   ├── controllers/    thin HTTP handlers
│   │   ├── services/       business rules (auth, readings, reports)
│   │   ├── validators/     Zod schemas
│   │   ├── middleware/     auth, validate, timezone, error handler
│   │   ├── routes/  models/  utils/
│   │   └── db/             migrations (umzug), migrate.js, seed.js
│   └── tests/              Jest + Supertest (isolated test DB)
├── screenshots/  docker/  docker-compose.yml  .env.example  DEMO_SCRIPT.md
```

Request flow: `route → validate (Zod) → controller → service → Sequelize/SQL`; every error goes through one central error middleware returning `{ success:false, message, errors? }`.

### Why Sequelize instead of Prisma
The brief prefers Prisma but allows Sequelize. Prisma downloads native engine binaries from `binaries.prisma.sh` at install time; that host was unreachable in the build sandbox, so Prisma could not have been run or tested there. Sequelize + `umzug` migrations were used so everything shipped is verified. Schema lives in `server/src/db/migrations`, seed in `server/src/db/seed.js` (instead of `prisma/`).

### How the business rules are enforced
| Rule | Where |
|---|---|
| One reading per user/date/slot | `UNIQUE (user_id, date, slot)` in PostgreSQL + service check with a friendly message |
| Max 4 per day | Service count check inside a transaction that locks the user row (`SELECT … FOR UPDATE`), so concurrent requests are serialised. With exactly four allowed slots, the unique constraint is also a hard database backstop |
| Value 40–600, whole number | Zod (API) + `CHECK (value BETWEEN 40 AND 600)` + client validation |
| Valid slot | Zod + `CHECK (slot IN (…))` |
| No future date | API compares against "today" in the caller's timezone (`X-Timezone` header sent by the client; UTC fallback) |
| Ownership | `userId` is part of every `WHERE` clause; other users' ids return 404 |
| No date drift | Dates are `DATE` columns exchanged as `YYYY-MM-DD` strings; never converted through `Date`/UTC |
| Edit doesn't clash with itself | Duplicate check excludes the row's own id |

## Prerequisites
Node.js 18+ (tested on 22), npm, PostgreSQL 14+ (or Docker).

## Setup (Windows CMD)

```cmd
cd sweety-blood-glucose-tracker
copy .env.example .env
```
Edit `.env`: set `JWT_SECRET` (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) and your PostgreSQL password in `DATABASE_URL` / `TEST_DATABASE_URL`.

**Create the databases** – either with Docker: `docker compose up -d` (creates `sweety` and `sweety_test`), or with `psql`:
```cmd
psql -U postgres -c "CREATE DATABASE sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test;"
```
**Install, migrate, seed:**
```cmd
npm run install:all
npm run db:migrate
npm run db:seed
```
**Run (two terminals, or one with `npm run dev`):**
```cmd
npm run dev:server     :: API  http://localhost:4000
npm run dev:client     :: Web  http://localhost:5173
```
Open http://localhost:5173. In development Vite proxies `/api` to the server so the auth cookie is same-origin.

macOS/Linux: identical, except `cp .env.example .env`.

### Demo credentials
| Email | Password |
|---|---|
| `demo@sweety.com` | `SweetyDemo123!` |

The seed creates this user plus ~75 days of deterministic readings ending today (so Daily, Month-to-date and Previous-month reports all have data). It is idempotent: re-running adds nothing new and never overwrites the user.
The login page has a **Fill in demo account** button.

## Tests
```cmd
npm run test:server     :: Jest + Supertest, 70 tests
npm run test:client     :: Vitest + RTL, 34 tests
npm run lint
npm run build           :: production client build -> client/dist
```
Server tests run against `TEST_DATABASE_URL` only; the config **refuses to start** unless that database name ends in `_test`, and every test starts from truncated tables, so dev/demo data is never touched. Coverage includes registration, bcrypt hashing, login, 401s, all validation rules (missing / <40 / >600 / decimals / duplicate slot / 5th reading / future date), a 12-request concurrency test, ownership isolation, edit/delete, and all three reports incl. empty ranges, month/year boundaries and leap years (2024, 2000, 2100).

## Environment variables
See `.env.example` (every variable documented): `DATABASE_URL`, `TEST_DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `PORT`, `COOKIE_SECURE`, `COOKIE_SAMESITE`, `BCRYPT_ROUNDS`, `SEED_TIMEZONE`, `VITE_API_URL`, `VITE_DEV_API_TARGET`, `POSTGRES_*`.

## API reference
All responses: `{ success: true, data }` or `{ success: false, message, errors? }`. Auth via cookie `sweety_token` (or `Authorization: Bearer`).

| Method & path | Description | Success |
|---|---|---|
| `POST /api/auth/register` | `{name,email,password}` | 201 + cookie |
| `POST /api/auth/login` | `{email,password}` | 200 + cookie |
| `POST /api/auth/logout` | clears cookie | 200 |
| `GET /api/auth/me` | current user | 200 |
| `POST /api/readings` | `{date,slot,value}` | 201 |
| `GET /api/readings?page&limit&from&to&slot` | paginated, newest first | 200 |
| `GET /api/readings/:id` | one reading | 200 |
| `PUT /api/readings/:id` | replace `{date,slot,value}` | 200 |
| `DELETE /api/readings/:id` | delete | 200 |
| `GET /api/reports/daily?date=YYYY-MM-DD` | stats + that day's readings | 200 |
| `GET /api/reports/month-to-date?date=` | 1st of month → date | 200 |
| `GET /api/reports/previous-month?date=` | entire previous month | 200 |
| `GET /api/reports/summary?date=` | dashboard payload (extra) | 200 |
| `GET /api/health` | liveness | 200 |

Report shape: `{ date, range:{from,to}, summary:{count,highest,lowest,average}, isEmpty, readings? }` (`average` rounded to 1 decimal; nulls when empty).
Status codes: 401 unauthenticated · 404 not found / not yours · 409 duplicate slot or day full · 422 validation · 400 bad JSON.

Slot values: `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`.

## Validation rules & messages
| Rule | Message |
|---|---|
| Value missing | Please enter a glucose value. |
| Not 40–600 | Value must be between 40 and 600 mg/dl. |
| Not a whole number | Value must be a whole number. |
| Duplicate slot | You already have an After lunch reading for this date. |
| 5th reading in a day | You can add only 4 readings per day. |
| Future date | Date cannot be in the future. |

Password: 8–72 chars with a lowercase letter, an uppercase letter and a digit.

## Assumptions
- A decimal such as `100.5` is rejected with its own "whole number" message (the brief only specifies the range message).
- When a day already has 4 readings, the "max 4" message takes precedence over the "duplicate slot" message.
- "Today" is the user's local calendar day (browser timezone sent in `X-Timezone`).
- Average/highest/lowest on the dashboard are all-time; reports are date-scoped.
- Colour bands (<70 low, 70–180 in range, >180 high) are informational only; the app is not a medical device.

## Known limitations
- No password reset, email verification or profile editing.
- Docker Compose provides PostgreSQL only; the app itself is run with npm (a containerised app was not built, since it could not be verified in the build environment).
- No refresh-token rotation; sessions are a single 7-day JWT cookie. No CSRF token (mitigated by SameSite=Lax, JSON-only bodies and a strict CORS origin).
- Auth endpoints are rate-limited per IP (50 / 15 min); other routes are not.
- Frontend tests cover the reading form and validation/date utilities, not every page.
- Screen recording was not possible in the build environment; see `DEMO_SCRIPT.md`.

## Future improvements
CSV/PDF export, reminders, configurable target range, profile editing and password reset, per-slot trend charts, E2E tests in CI, containerised deployment.

## Suggested commit history
```
chore: initialise monorepo, .gitignore and .env.example
feat(server): express app, config, error handling and security middleware
feat(db): users and readings migrations with unique/check constraints
feat(auth): registration, login, logout and JWT cookie auth
feat(readings): CRUD with validation, per-day limit and transactional writes
feat(reports): daily, month-to-date and previous-month reports in SQL
feat(db): idempotent demo seed
test(server): auth, readings, ownership, concurrency and report tests
feat(client): vite + tailwind setup, routing, auth context and API services
feat(client): dashboard, reading form, history and reports pages
feat(client): monthly chart, toasts, confirm dialog and responsive layout
test(client): reading form, validation and date utility tests
docs: README, demo script and screenshots
```
