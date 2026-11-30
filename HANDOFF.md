# UniVent — Handoff Log

> **Member:** Mayank Saini
> **Last updated:** 2026-11-30

This file tracks completed work. Update it after finishing each task.

---

## Completed — Previous Phase (Member 4)

### ✅ F7 — Volunteer Management (Backend)
- **Date:** Previous sprint
- **What:** Created `Volunteer` model, `volunteerController.js`, `volunteerRoutes.js`
- **Endpoints:** `POST /api/volunteers/events/:eventId`, `GET /api/volunteers/events/:eventId`, `PATCH /api/volunteers/:volunteerId`, `DELETE /api/volunteers/:volunteerId`, `GET /api/volunteers/my-duties`
- **Files:** `server/models/Volunteer.js`, `server/controllers/volunteerController.js`, `server/routes/volunteerRoutes.js`
- **Seed data:** Volunteer assignment seeded in `seed.js` (step 7)
- **Smoke test:** Tests 8a and 8b in `smoke-test.js`

### ✅ F8 — Certificate Generation (Backend)
- **Date:** Previous sprint
- **What:** Created `certificateController.js` with PDFKit-based certificate generation
- **Endpoints:** `GET /api/events/:eventId/certificate` (student only, requires active registration + check-in)
- **Files:** `server/controllers/certificateController.js`
- **Seed data:** Demo student has checked-in registration (step 6 in `seed.js`)
- **Smoke test:** Test 9 in `smoke-test.js`

### ✅ F9 — Sponsor & Budget Management (Backend)
- **Date:** Previous sprint
- **What:** Created `FinanceEntry` model, `financeController.js`, `financeRoutes.js` with budget summary
- **Endpoints:** `POST /api/finances/events/:eventId`, `GET /api/finances/events/:eventId`, `PATCH /api/finances/:entryId`, `DELETE /api/finances/:entryId`
- **Files:** `server/models/FinanceEntry.js`, `server/controllers/financeController.js`, `server/routes/financeRoutes.js`
- **Seed data:** Sponsor (₹50k) and expense (₹22k) entries seeded (step 8 in `seed.js`)
- **Smoke test:** Test 10 in `smoke-test.js`

### ✅ Local Dev Environment & Docker
- **Date:** Previous sprint
- **What:** `compose.yaml` with MongoDB 7 + Silo (MinIO) + backend containers, health checks, persistent volumes
- **Files:** `compose.yaml`, `server/Dockerfile`, `server/.dockerignore`, `server/config/objectStorage.js`

### ✅ Seed Script & Smoke Test Runner
- **Date:** Previous sprint
- **What:** Comprehensive multi-role seed data (super admin, club admin, student, club, event, registration, volunteer, finance entries) and 10-test API smoke suite
- **Files:** `server/seed.js`, `server/tests/smoke-test.js`

### ✅ README & Project Docs
- **Date:** Previous sprint
- **What:** Setup guide with Docker commands, demo accounts table, infrastructure docs
- **Files:** `README.md`
- **Status:** Demo credentials aligned with `seed.js` defaults on `mayank-qa-tests-docs` / `mayank-changes`

---

## Completed — Current Phase (Member 1)

### ✅ F7 / F8 / F9 Frontend UI — Volunteers, Certificates & Budget
- **Date:** 2026-11-29
- **Branch:** `mayank-f7-f8-f9-ui` (branched from `main`)
- **What:**
  - **API Client (`client/src/api/client.js`):** Added shared `fetchBlob` and `downloadBlob` helpers, `eventsApi.downloadCertificate`, `volunteersApi` (`listForEvent`, `assign`, `update`, `remove`, `myDuties`), and `financesApi` (`listForEvent`, `create`, `update`, `remove`).
  - **F8 Certificate Download UI (`MyEventsPage.jsx`, `EventDetailPage.jsx`):** Added "Download certificate" action for checked-in students (`registration.checkedInAt`) downloading the generated PDF from `GET /api/events/:eventId/certificate`.
  - **F7 Volunteer UI (`EventVolunteersPanel.jsx`, `ManageEventsPage.jsx`, `MyEventsPage.jsx`, `volunteerController.js`):** Added admin volunteer assignment (from registered attendees or student email), status updates, and removal in `ManageEventsPage.jsx`; added student "My volunteer duties" section in `MyEventsPage.jsx`; updated `assignVolunteer` to accept `email` in addition to `userId`.
  - **F9 Sponsor & Budget UI (`EventFinancesPanel.jsx`, `ManageEventsPage.jsx`):** Added summary metrics (`totalSponsors`, `totalExpenses`, `netBalance`), sponsor/expense entry creation, status updates, and deletion in `ManageEventsPage.jsx`.
- **Files changed:** `client/src/api/client.js`, `client/src/components/EventVolunteersPanel.jsx`, `client/src/components/EventFinancesPanel.jsx`, `client/src/pages/ManageEventsPage.jsx`, `client/src/pages/MyEventsPage.jsx`, `client/src/pages/EventDetailPage.jsx`, `server/controllers/volunteerController.js`
- **Verification:** `npm run build` in `client/` passed; `node --check server/controllers/volunteerController.js` passed; `server/tests/eventDiscovery.test.js` (3/3) passed (`smoke-test.js` requires running backend/DB).
- **Notes:** Needs live end-to-end UI check once Docker/MongoDB + backend server are started.

### ✅ F14 — Event-Specific Check-In Operator Assignment & Authorization
- **Date:** 2026-11-30
- **Branch:** `mayank-f14-operators` (merged into `mayank-changes`)
- **What:** Added `EventOperator` model, operator CRUD & `my-events` API, `hasEventCheckInAccess` middleware helper scoping check-in/attendees/attendance to `super_admin`, matching `club_admin`, or assigned `EventOperator`, `isCheckInOperator` flag in login/profile, `EventOperatorsPanel.jsx` in `ManageEventsPage.jsx`, and operator access on `/check-in` (`App.jsx`, `AppShell.jsx`, `CheckInPage.jsx`).
- **Endpoints:** `POST /api/events/:eventId/operators`, `GET /api/events/:eventId/operators`, `DELETE /api/events/:eventId/operators/:userId`, `GET /api/operators/my-events`
- **Files changed:** `server/models/EventOperator.js`, `server/controllers/operatorController.js`, `server/routes/operatorRoutes.js`, `server/middleware/auth.js`, `server/controllers/userController.js`, `server/controllers/authController.js`, `server/controllers/registrationController.js`, `server/routes/eventRoutes.js`, `server/server.js`, `client/src/api/client.js`, `client/src/components/EventOperatorsPanel.jsx`, `client/src/pages/ManageEventsPage.jsx`, `client/src/App.jsx`, `client/src/components/AppShell.jsx`, `client/src/pages/CheckInPage.jsx`, `client/src/pages/AuditLogPage.jsx`
- **Tests:** `server/tests/authAndOperators.test.js`

### ✅ F12 — Check-In Hardening & Manual Registration Lookup
- **Date:** 2026-11-30
- **Branch:** `mayank-f12-checkin` (merged into `mayank-changes`)
- **What:** Enforced `eventId` validation during check-in (rejecting cross-event passes with `409`), added `checkedInBy` on `Registration`, returned attendee details (`name`, `email`, `rollNumber`) in check-in responses, added manual registration lookup + check-in by registration ID, and updated `CheckInPage.jsx` with search & one-click check-in.
- **Endpoints:** `POST /api/events/:eventId/check-in`, `GET /api/events/:eventId/registrations/lookup`, `POST /api/events/:eventId/registrations/:registrationId/check-in`
- **Files changed:** `server/models/Registration.js`, `server/controllers/registrationController.js`, `server/routes/eventRoutes.js`, `client/src/api/client.js`, `client/src/pages/CheckInPage.jsx`
- **Tests:** `server/tests/checkinAndFeatures.test.js`

### ✅ F11 — Student QR Pass Cleanup & Event Detail QR
- **Date:** 2026-11-30
- **Branch:** `mayank-f11-qr-pass` (merged into `mayank-changes`)
- **What:** Removed the mock-title rewrite in `client/src/api/client.js` on `/events/registrations/mine`, added `GET /api/events/:eventId/registrations/me/pass`, and displayed `QRCodeSVG` directly on `EventDetailPage.jsx` for registered students.
- **Endpoints:** `GET /api/events/:eventId/registrations/me/pass`
- **Files changed:** `server/controllers/registrationController.js`, `server/routes/eventRoutes.js`, `client/src/api/client.js`, `client/src/pages/EventDetailPage.jsx`

### ✅ F21 — Public Release Security Hardening
- **Date:** 2026-11-30
- **Branch:** `mayank-f21-security` (merged into `mayank-changes`)
- **What:** Added startup `validateSecurityEnv()` guard for `JWT_SECRET` (and production `CORS_ORIGIN`), replaced open `cors()` with `CORS_ORIGIN`-allowlist `buildCorsOptions()`, added in-memory `createRateLimiter()` on `/api/auth/register`, `/api/auth/login`, and check-in endpoints, and documented `CORS_ORIGIN` in `server/.env.example`.
- **Files changed:** `server/config/security.js`, `server/middleware/rateLimit.js`, `server/server.js`, `server/routes/authRoutes.js`, `server/routes/eventRoutes.js`, `server/.env.example`
- **Tests:** `server/tests/security.test.js`

### ✅ QA, README Alignment & Automated Test Suite
- **Date:** 2026-11-30
- **Branch:** `mayank-qa-tests-docs` (merged into `mayank-changes`)
- **What:** Fixed PDF stream consumption in `smoke-test.js` (`await res.arrayBuffer()`), updated `server/package.json` `"test"` script to `node --test tests/*.test.js`, aligned `README.md` demo account credentials with `seed.js`, and added 18 new unit/controller/security tests (21 total passing).
- **Files changed:** `README.md`, `server/package.json`, `server/tests/smoke-test.js`, `server/tests/security.test.js`, `server/tests/authAndOperators.test.js`, `server/tests/checkinAndFeatures.test.js`
- **Verification on integrated `mayank-changes` (`777e6c2`):** `npm --prefix client run build` passed; all `server/` `.js` files passed `node --check`; `npm --prefix server test` passed **21/21** tests; Docker Compose (`mongodb`, `minio`, `backend`) started healthy, `npm run seed` succeeded, and `npm run test:smoke` passed **11/11**.

<!-- Template for logging completed work:

### ✅ FEATURE_ID — Short Description
- **Date:** YYYY-MM-DD
- **What:** Brief description of what was implemented
- **Endpoints:** List any new/changed API endpoints
- **Files changed:** List of modified/created files
- **Tests:** What tests were added or updated
- **Notes:** Any caveats or follow-up items

-->

---

## In Progress

_Move items here when actively working on them._

<!-- Template:

### 🔧 FEATURE_ID — Short Description
- **Started:** YYYY-MM-DD
- **Branch:** feature/branch-name
- **Status:** Description of current state
- **Blockers:** Any blockers

-->
