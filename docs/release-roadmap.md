# Crewlio website and Android release roadmap

Status reviewed December 14, 2026. This document describes the current implementation and the work needed before a public release.

## Website modules

Each role has a direct sign-in URL and its own dashboard navigation. An active session is routed to its own workspace. The API separately checks the user's role. Public registration collects role-specific details and requires a phone number. Developers and partners wait for admin approval. An existing admin creates other admins from User approvals.

| Role | Build and test this flow now | Still needed |
| --- | --- | --- |
| Student | Choose skills, view the roadmap and attendance, submit work by link or private attachment, read report history and certificates, and track earned and released cash. | Define the certificate issuance process and verify real payout integration if enabled. |
| Developer | Assign tasks, review work and publish it to the portfolio, send project deliveries, mark attendance, and track student progress. | Define reassignment and exceptional-delivery procedures. |
| Client | Request projects with private references, send feedback or revisions, accept delivery with recorded history, and view payment records. | Add tax invoices and receipts if required by the business workflow. |
| Partner | Submit and edit pending offers, redeem a code subject to the offer's conditions, and view redemption history. | Define partner settlement, handling of expired reservations, and reconciliation policies. |
| Admin | Assign projects, review users, offers and reports, manage support requests and the skills catalogue, and record manual releases after acceptance. | Add filters and pagination as usage grows. Configure administrator access and monitoring for the hosting environment. |

### Cross-role handoffs to verify

1. **Project delivery:** Client submits requirements. Admin assigns a developer. The developer assigns student tasks. The student submits work, the developer reviews it, and the client accepts delivery. The admin can then record a manual release within the student cash allocation.
2. **Partner rewards:** Partner submits an offer. Admin publishes it. Student spends points and receives a code. Partner verifies it at checkout. The student's wallet and the partner's redemption history reflect the same transaction. Test expired codes, insufficient points, simultaneous attempts, and retry after a network failure.
3. **Onboarding:** Create an account from its own portal. Verify role isolation, approval for developers and partners, valid/invalid sign-in, recovery, sign-out, and access from a second device.

## Data, hosting, and user access

| Area | In the repository today | Needed for public users |
| --- | --- | --- |
| Application data | Prisma schema and SQL migration for PostgreSQL, sample data, and API routes that persist users, profiles, projects, tasks, reports, rewards, and payment records. | Use separate staging and production databases with managed PostgreSQL, migrations in deployment, backups and restore testing. The seed script resets data and is for a disposable database only. |
| Files | The web accepts PDF, PNG and JPEG attachments. Metadata is in PostgreSQL. Files are served by authenticated download routes from a private directory. | Mount a protected persistent volume and back it up. Use private object storage for multiple instances. Connect attachments to the Android app later. |
| Access | Separate role URLs, password hashing, revocable bearer sessions, backend role checks, and an optional recovery mail webhook. Demo accounts are for localhost testing. | Deploy behind HTTPS, configure recovery email, verify the final account access policy, and add admin MFA or an identity-aware proxy. |
| Money | Manual records and a release endpoint exist. They do not move money through a payment provider. | Confirm the acceptance and payout rules, then test single release, amount limits, audit records, reversals, and reconciliation. Select and integrate a payment provider only when ready to enable real payments. |
| Operations | PostgreSQL migrations, tests for complete role handoffs, and a single-origin container definition. | Build the image on a Docker-capable host, run the suite against staging, configure monitoring and backups, and store secrets in the hosting platform's secret manager. See [website deployment](website-deployment.md). |

## Android and Google Play

The Android project uses Expo, and its configured package ID is `in.crewlio.app`. Several screens still use sample records and placeholder IDs, and the API fallback is localhost. There is no production EAS build configuration or verified signed Android App Bundle in this repository.

1. Host the production API over HTTPS. Point the Expo app to it, then replace mock IDs and login fallbacks with real requests. Implement registration, session restore, role-restricted navigation, failure/retry states, and the role flows used on the website.
2. Upgrade Expo and native dependencies as needed. Verify the signed Android App Bundle targets Android 16 / API 36 or higher and supports 64-bit devices and 16 KB memory pages. Confirm the final application ID before the first upload, set versioning, configure EAS Build and Play App Signing, and test a signed build on real devices. [Target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en), [technical requirements](https://support.google.com/googleplay/android-developer/answer/17492799?hl=en), [Expo Android submission](https://docs.expo.dev/submit/android/).
3. Prepare the Play listing with an icon, screenshots, descriptions, support contact, and a public privacy policy. Complete Data safety, content rating, audience, permissions, and sign-in details for reviewers. Provide an account deletion path in the app and on the web if users can create an account in the app. Prepare dedicated reviewer accounts with working access to the submitted app. [App content and review](https://support.google.com/googleplay/android-developer/answer/9859455), [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).
4. Upload a production `.aab` to internal testing. Check sign-in, registration, approvals, file access, tasks, coupons, and error recovery end to end on physical devices. For personal developer accounts created after November 13, 2023, run a closed test with at least 12 testers opted in continuously for 14 days before applying for production access. Fix test and review issues before the production rollout. [Personal-account testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).

Decisions needed from the owner before launch include the domain and support email, the Play Console account type and confirmed app ID, which roles ship in the Android app, privacy and retention rules, branding assets, and whether the first release will handle real payments.
