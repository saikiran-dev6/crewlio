# API Routes

All protected routes require `Authorization: Bearer <token>`.

## Auth

- `POST /auth/register`
- `POST /auth/login` (the website supplies the selected public role)
- `POST /auth/admin/login` (admin accounts only)
- `POST /auth/admin/register` (requires a signed-in admin)
- `GET /auth/me`
- `POST /auth/refresh`, `POST /auth/logout`
- `POST /auth/password/forgot`, `POST /auth/password/reset`

## Students

- `GET /students/me`
- `PUT /students/profile`
- `GET /students/dashboard`
- `GET /students/skills`
- `POST /students/skills`
- `GET /students/roadmap`
- `GET /students/night-classes`
- `GET /students/tasks`
- `POST /students/tasks/:id/submit`
- `GET /students/portfolio`
- `POST /students/portfolio/items`
- `POST /students/reports/weekly`
- `GET /students/reports`
- `GET /students/points`
- `GET /students/earnings`
- `GET /students/coupons`
- `GET /students/certificates`

## Developers

- `GET /developers/me`
- `PUT /developers/profile`
- `GET /developers/dashboard`
- `GET /developers/night-classes`
- `POST /developers/night-classes`
- `PUT /developers/night-classes/:id/attendance`
- `GET /developers/projects`
- `POST /developers/projects`
- `POST /developers/projects/:id/tasks`
- `POST /developers/tasks/:id/review`
- `GET /developers/students/progress`
- `GET /developers/reports`
- `POST /developers/reports/weekly`
- `GET /developers/earnings`

## Clients

- `GET /clients/profile`
- `PUT /clients/profile`
- `GET /clients/dashboard`
- `GET /clients/projects`
- `POST /clients/projects`
- `POST /clients/projects/:id/feedback`
- `GET /clients/payments`

## Projects and Tasks

- `GET /projects`
- `POST /projects`
- `GET /projects/:id`
- `PUT /projects/:id/status`
- `GET /projects/assignees`
- `POST /projects/:id/assign`, `POST /projects/:id/deliver`, `POST /projects/:id/accept`
- `GET /tasks/:id`
- `PUT /tasks/:id/status`
- `POST /tasks/:id/submit`
- `POST /tasks/:id/review`

## Coupons and Partners

- `GET /coupons`
- `POST /coupons`
- `POST /coupons/:id/redeem`
- `POST /coupons/verify`
- `GET /partners/profile`
- `PUT /partners/profile`
- `GET /partners/dashboard`
- `POST /partners/offers`
- `GET /partners/offers`
- `PUT /partners/offers/:id`
- `POST /partners/verify-coupon`
- `GET /partners/redemptions`

## Admin

- `GET /admin/dashboard`
- `GET /admin/analytics`
- `GET /admin/users`
- `PUT /admin/users/:id/status`
- `GET /admin/projects`
- `GET /admin/tasks`
- `GET /admin/reports`
- `GET /admin/payments`
- `POST /admin/payments`
- `GET /admin/coupons`
- `PUT /admin/coupons/:id/status`
- `GET /admin/complaints`
- `PATCH /admin/complaints/:id`
- `PATCH /admin/reports/:kind/:id`
- `POST /admin/payments/:id/release`

## AI and Notifications

- `POST /ai/portfolio-description`
- `POST /ai/report-summary`
- `POST /ai/task-helper`
- `POST /ai/project-breakdown`
- `GET /notifications`
- `PUT /notifications/:id/read`

## Shared

- `GET /skills`
- `POST /skills`
- `GET /night-classes`
- `GET /complaints`
- `POST /complaints`
- `POST /file-uploads`, `GET /file-uploads`, `GET /file-uploads/:id/download`
