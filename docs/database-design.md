# Database Design

## Identity

- `User` stores login credentials, role, status, language, and shared contact fields.
- One role-specific profile is linked by role: `StudentProfile`, `DeveloperProfile`, `ClientProfile`, or `PartnerProfile`.
- Admin users use the `ADMIN` role without a separate profile.

## Learning and Work

- `Skill` and `StudentSkill` store student interests.
- `NightClass` and `Attendance` support weekly night learning.
- `Project` stores client work from either `DEVELOPER_SIDE` or `PLATFORM_SIDE`.
- `ProjectTask` stores assigned student tasks, rewards, review status, and portfolio eligibility.
- `TaskSubmission` and `TaskReview` preserve submission and review history.

## Reporting and Portfolio

- `StudentWeeklyReport` and `DeveloperWeeklyReport` support Sunday reporting.
- `Portfolio`, `PortfolioItem`, and `Certificate` store career evidence.
- Approved tasks can become verified portfolio items.

## Rewards

- `PointsWallet` and `PointsTransaction` track earned and redeemed points.
- `Coupon`, `StudentCoupon`, and `CouponRedemption` implement coupon wallets, generated codes, and partner verification.

## Finance

- `Payment` stores manual project payment records.
- `Commission` stores the platform commission derived from each payment.
- The default split for INR 10,000 is developer INR 7,000, student cash INR 1,000, reward pool INR 500, and platform INR 1,500.

## Operations

- `Notification` stores in-app notifications.
- `Complaint` gives admins a dispute workflow.
- `AIRequestLog` stores AI prompts, responses, provider, feature, and whether mock output was used.
