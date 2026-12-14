# Deploy Crewlio web

The repository can serve the role websites and API from one origin. This keeps the existing role URLs and lets the browser use the same HTTPS address for sign-in and data. The Android project is separate.

## Before deployment

1. Provision PostgreSQL for staging and another database for production. Configure backups and verify a restore. Use accounts and credentials unique to each environment.
2. Choose a container host and a domain. Put HTTPS in front of the service and set `CORS_ORIGIN` and `PUBLIC_WEB_URL` to the final HTTPS origin. Set `TRUST_PROXY_HOPS` only if traffic reaches the container through exactly that many trusted proxies and direct access is blocked.
3. Set `DATABASE_URL` and a random `JWT_SECRET` in the host's secret manager. Set `JWT_EXPIRES_IN` to a short duration appropriate for your deployment. The web currently prompts the user to sign in again when their session expires.
4. Mount a persistent volume at `/var/lib/crewlio/uploads`, writable by the container's `node` user. Back it up alongside PostgreSQL. The endpoint serves attachments through authenticated downloads. A shared private object store is still needed before running multiple instances with separate disks.
5. Configure `RESET_MAIL_WEBHOOK_URL` and `RESET_MAIL_WEBHOOK_TOKEN` for account recovery. The webhook must accept an authenticated POST with `to`, `template`, and `resetUrl` and send that link to the requested address. Verify delivery with a staging email account. Set the support contact, privacy and retention policies, and decide whether to add MFA or put administrator access behind an identity-aware proxy before onboarding external admins.
6. Draft assistance uses local templates by default. Set `AI_PROVIDER` to `openai` or `gemini` with the corresponding secret only after deciding what information can be sent to the provider and how long to retain draft requests.

## Build and start

Build the root Dockerfile from the repository root.

```sh
docker build -t crewlio-web .
```

On the host, run `pnpm exec prisma migrate deploy --schema prisma/schema.prisma` inside the image as a release job using the target database secret. For a fresh database, run `node dist/prisma/bootstrap-admin.js` once with `CREWLIO_ADMIN_EMAIL`, `CREWLIO_ADMIN_NAME`, `CREWLIO_ADMIN_PHONE`, and `CREWLIO_ADMIN_PASSWORD` set through the host's secret manager. Remove the bootstrap password environment variable afterward. Demo seeding resets data and is disabled in production.

Start the image with the environment values and upload volume. Set the hosting readiness check to `/ready`, which checks database connectivity. Use `/health` for process health. Smoke-test the standalone role links at `/student/login`, `/developer/login`, `/client/login`, `/partner/login`, and `/admin/login`.

## Verify on staging

Run the end-to-end suite only against a disposable, seeded staging or local instance. It creates and updates sample records.

```sh
CREWLIO_E2E_URL=http://127.0.0.1:4000 pnpm --filter @crewlio/backend test
```

The suite covers approval and role boundaries, project delivery and revisions, attachments, manual payment release, coupon retries, skills, attendance, reports, and support. Check web forms with a browser and verify account recovery against the actual email service. Manual payment release records a ledger action and does not transfer funds. Before using real money, agree on payout and dispute rules and test any provider integration in its sandbox.
