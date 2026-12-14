# Crewlio

**Learn. Work. Earn. Enjoy.**

Crewlio is an Android-first platform for B.Tech students in India to learn from real freelancers, work on real projects, earn money and reward points, build a portfolio, submit Sunday reports, and redeem partner coupons.

## Monorepo

```text
apps/web              Runnable Crewlio website for all roles
apps/mobile           Expo React Native Android app
apps/admin            Reserved for optional admin web dashboard
backend               Express, TypeScript, Prisma, PostgreSQL REST API
packages/shared-types Shared TypeScript enums and API contracts
packages/utils        Shared business utilities
docs               Architecture, database, API, and flow notes
```

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker Desktop for local PostgreSQL
- Expo Go or Android Studio emulator for the mobile app, after the website is approved

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create environment file:

   ```bash
   cp .env.example .env
   ```

3. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

4. Generate Prisma client and migrate:

   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

5. Seed realistic MVP data:

   ```bash
   pnpm db:seed
   ```

6. Run backend:

   ```bash
   pnpm dev:backend
   ```

7. Run the website:

   ```bash
   pnpm dev:web
   ```

   Open `http://localhost:5173`. The website includes role login, dashboards, task submission, reports, portfolio items, coupons, partner verification, client requests, admin approvals, and payment release actions.

   The localhost links work while the website server is running on this computer. To reopen the visual demo without starting the API or using pnpm, run `node apps/web/server.js` from the repository root. Keep that terminal open while browsing. Sign-in and registration submissions also require the backend and database.

   The home URL opens Student sign-in. Share the role-specific entry link with each group: `/student/login`, `/developer/login`, `/client/login`, `/partner/login`, or `/admin/login`. Each public sign-in links to registration for its own role. Developer and Partner accounts require approval before signing in. Admins can create another admin from their dashboard. On localhost, each sign-in page also offers a dashboard preview using sample data.

8. After the website flow is approved, run Android-first Expo app:

   ```bash
   pnpm dev:mobile
   ```

## Seed Logins

All seed users use password `Crewlio@123`.

| Role | Email |
| --- | --- |
| Admin | admin@crewlio.in |
| Student | student1@crewlio.in |
| Developer | developer1@crewlio.in |
| Client | client1@crewlio.in |
| Partner | partner1@crewlio.in |

## Core Business Rules

- Student learning is free.
- Real client work must provide money or reward points.
- A student task can release rewards only after submission, developer review, correction if required, approval, client/project acceptance, and payment release.
- Developer-side projects are first-class: projects store `DEVELOPER_SIDE` or `PLATFORM_SIDE`.
- Sunday reports, portfolio updates, points, coupons, and partner verification are core flows.
- AI suggestions are advisory, editable by users, logged in the database, and never approve work automatically.
- Missing AI keys produce safe mock responses.

## Implemented MVP Coverage

- Role auth and dashboards for Student, Developer, Client, Partner, and Admin.
- Backend REST routes for auth, students, developers, clients, partners, projects, tasks, reports, portfolio, coupons, points, payments, notifications, AI, skills, night classes, complaints, and admin analytics.
- Expo Android-first screens for the specified student, developer, client, partner, and admin workflows.
- Prisma schema and seed data cover all requested core tables and enums.

See [the website and Android release roadmap](docs/release-roadmap.md) for the current role flows, data storage, hosting, and Play Store requirements.
See [website deployment](docs/website-deployment.md) for the container, database migrations, administrator setup, and staging tests.

## Useful Scripts

```bash
pnpm typecheck
pnpm build
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:backend
pnpm dev:web
pnpm dev:mobile
```

## Assumptions

- Admin approval is required for developers and partners; students and clients can start in `APPROVED` status for MVP speed.
- File uploads are stored as URL or local path placeholders. The service boundaries are ready for S3 or Cloudinary.
- Payments are manual records for MVP. Razorpay environment placeholders are included for later integration.
- The web app is now the first runnable frontend. The mobile app remains in the repo and can be completed after the website flows are validated.
