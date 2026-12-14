# Crewlio Implementation Plan

## Phase 1: Foundation

- Create pnpm monorepo with `apps/mobile`, `backend`, `packages/shared-types`, `packages/utils`, and `docs`.
- Add Docker Compose PostgreSQL, `.env.example`, root scripts, and setup README.
- Build Express TypeScript API with Prisma, consistent responses, validation, error handling, password hashing, JWT auth, and role-based middleware.
- Implement Prisma schema with required models, enums, and relations.
- Add seed data for users, skills, projects, tasks, reports, coupons, payments, notifications, complaints, and AI logs.

## Phase 2: Student and Developer MVP

- Student APIs and screens: dashboard, skills, roadmap, night classes, assigned tasks, task detail, submission, portfolio, points, coupons, certificates, notifications, and profile settings.
- Developer APIs and screens: dashboard, brand profile, night classes, client projects, project details, task creation, student assignment, submission review, student progress, Sunday reports, earnings, and profile settings.
- Support developer-side and platform-side client projects.

## Phase 3: Reports and Portfolio

- Weekly student and developer reports with AI summaries.
- Portfolio builder and verified portfolio items.
- Approved tasks can create portfolio items.
- AI endpoints for portfolio descriptions, report summaries, task help, and project breakdown.

## Phase 4: Points and Coupons

- Points wallet with transactions.
- Coupon creation, approval, student wallet, redemption, and partner verification.
- Non-reusable generated redemption codes.

## Phase 5: Admin and Payments

- Admin metrics for users, projects, tasks, reports, coupons, payments, earnings, and commissions.
- Admin user approval and coupon approval.
- Manual payment records with configurable split constants.

## Phase 6: Polish

- Improve mobile UI polish and empty states.
- Add in-app notifications for task, report, coupon, payment, and approval events.
- Add automated tests around auth, RBAC, payments, coupon redemption, and task review.
- Prepare production deployment guides.

## Current MVP Scope

This repository starts with a runnable foundation and working vertical slices for every core flow. The API is database-backed. The mobile app is role-aware and uses shared reusable dashboard modules with mock fallback data so the Android experience remains explorable even before local API setup.
