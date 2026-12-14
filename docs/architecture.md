# Architecture

Crewlio uses a monorepo with a TypeScript backend, Expo mobile app, shared contracts, and shared business utilities.

## Backend

- Express REST API in `backend/src`.
- Prisma ORM in `backend/prisma`.
- PostgreSQL as the source of truth.
- JWT auth with password hashing via bcrypt.
- RBAC middleware protects role-specific routes.
- Zod validates request bodies and params.
- Business services are grouped by module: auth, students, developers, projects, tasks, reports, portfolio, coupons, payments, notifications, AI, partners, and admin.

## Mobile

- Expo React Native app in `apps/mobile`.
- Android-first screens using Expo Router.
- Role-based dashboard selection after login.
- Student bottom-navigation style dashboard sections: Home, Learn, Tasks, Portfolio, Coupons.
- Developer, Client, Partner, and Admin dashboards use role-specific cards and action screens.

## Packages

- `packages/shared-types` holds enums and API shapes shared by app and backend.
- `packages/utils` holds portable business calculations such as payment split logic.

## External Integrations

- AI provider is abstracted. Missing API keys use mock output and still log the request.
- File upload fields are URL/path placeholders for MVP.
- Razorpay, Cloudinary, AWS S3, and FCM are represented by environment placeholders and service boundaries.
