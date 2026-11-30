# UniVent — Agent Task Tracker

> **Member:** Mayank Saini (Member 1 — current phase, Member 4 — previous phase)
> **Last updated:** 2026-11-30

---

## Current Phase — Member 1 Responsibilities

### F14 — Event-Specific Check-In Operator Assignment & Authorization

> **Status:** 🟢 IMPLEMENTED (`mayank-f14-operators`, integrated in `mayank-changes`)

**Backend:**

- [x] Create `EventOperator` model (`{ eventId, userId, assignedBy }`, unique `{ eventId, userId }` index)
- [x] Add CRUD endpoints for operator assignment:
  - `POST /api/events/:eventId/operators` — club_admin/super_admin assigns an operator
  - `GET /api/events/:eventId/operators` — list operators for an event
  - `DELETE /api/events/:eventId/operators/:userId` — remove an operator
  - `GET /api/operators/my-events` — operator lists their assigned events
- [x] Create `operatorController.js` and `operatorRoutes.js`
- [x] Wire routes in `server.js` (and `isCheckInOperator` on login/profile responses)

**Authorization changes:**

- [x] Update `registrationController.js` check-in (`checkIn`), `getEventAttendees`, and `getAttendance` to allow assigned operators (not just `club_admin`/`super_admin`)
- [x] Ensure operators can ONLY check-in and view attendees — cannot edit/publish/delete events, export CSVs, or access other events
- [x] Add middleware helper: `hasEventCheckInAccess(user, event)` → passes if `super_admin`, `club_admin` with matching `clubId`, or active `EventOperator` for that `eventId`

**Frontend:**

- [x] Update `App.jsx` — allow operators to access `/check-in` route
- [x] Update `AppShell.jsx` — show check-in nav link for assigned operators (`user?.isCheckInOperator`)
- [x] Update `CheckInPage.jsx` — load `operatorsApi.myEvents()` for non-admin operators so event dropdown only lists their assigned events
- [x] Add operator management UI (`EventOperatorsPanel.jsx`) in `ManageEventsPage.jsx` — assign/remove operators per event

---

### F12 — Check-In Hardening & Manual Registration Lookup

> **Status:** 🟢 IMPLEMENTED (`mayank-f12-checkin`, integrated in `mayank-changes`)

**Backend fixes:**

- [x] **Event association enforcement:** `checkIn()` in `registrationController.js` accepts and validates `eventId` (`req.params.eventId || req.body.eventId`) and added `POST /api/events/:eventId/check-in`
- [x] **Manual registration lookup endpoint:** Added `GET /api/events/:eventId/registrations/lookup?q=<name|roll|email>` (admin/operator auth)
- [x] **Manual check-in by registration ID:** Added `POST /api/events/:eventId/registrations/:registrationId/check-in` (admin/operator auth) — idempotent check-in without token
- [x] **`checkedInBy` field:** Added `checkedInBy` (`ObjectId`, ref `User`) to `Registration.js`
- [x] **Richer check-in response:** Returns attendee `name`, `email`, `rollNumber`, and `eventId` in check-in success response

**Frontend fixes:**

- [x] Update `CheckInPage.jsx` — sends `selectedId` (`eventId`) with `eventsApi.checkIn()`
- [x] Add manual search/lookup input and one-click `Check in` action on `CheckInPage.jsx`
- [x] Show attendee name and roll number in the check-in result card

---

### F11 — Student QR Pass Cleanup

> **Status:** 🟢 IMPLEMENTED (`mayank-f11-qr-pass`, integrated in `mayank-changes`)

- [x] **Fix mock data override bug:** Removed mock-title rewrite in `client/src/api/client.js` for `/events/registrations/mine`
- [x] **Single-event QR pass endpoint:** Added `GET /api/events/:eventId/registrations/me/pass` (`getMyQrPass`) and `eventsApi.myPass()`
- [x] **Show QR pass on `EventDetailPage.jsx`:** Displays `QRCodeSVG` pass directly in the registered event sidebar

---

### F21 — Public Release Security Validation (Shared Duty)

> **Status:** 🟡 CODE HARDENED (`mayank-f21-security`, integrated in `mayank-changes`; team deployment sign-off pending)

- [x] **JWT_SECRET guard:** `validateSecurityEnv()` in `server/config/security.js` fails fast at startup in `server.js` when `JWT_SECRET` is missing/empty (and enforces >=32 chars + `CORS_ORIGIN` in production)
- [x] **CORS restriction:** Replaced open `app.use(cors())` with `CORS_ORIGIN`-driven `buildCorsOptions()` (documented in `server/.env.example`)
- [x] **Rate limiting:** Added `createRateLimiter()` (`server/middleware/rateLimit.js`) on `/api/auth/login`, `/api/auth/register`, and check-in endpoints
- [x] **Automated security tests:** Added `server/tests/security.test.js`, `server/tests/authAndOperators.test.js`, and `server/tests/checkinAndFeatures.test.js` (21/21 unit/controller tests passing)
- [ ] **Team production sign-off items:** HTTPS config, production env validation, restricted admin bootstrap, DB access controls, structured logs, backup/restore test (requires live production environment with all 4 members)

---

## Previous Phase — Member 4 Carryover (Pending Items)

### F7–F9 Frontend UI (Backend done, frontend implemented on `mayank-f7-f8-f9-ui`)

> **Status:** 🟢 IMPLEMENTED (on `mayank-f7-f8-f9-ui`, integrated in `mayank-changes`; client Vite build verified; live browser check pending running Docker/server)

- [x] **F8 Certificate UI:** Added "Download certificate" button in `MyEventsPage.jsx` and `EventDetailPage.jsx` for checked-in registrations — calls `GET /api/events/:eventId/certificate`
- [x] **F7 Volunteer UI:** Added volunteer assignment/list/status/removal in `EventVolunteersPanel.jsx` inside `ManageEventsPage.jsx` (and added email lookup support in `volunteerController.js`) — calls `/api/volunteers/events/:eventId`; added "My volunteer duties" section in `MyEventsPage.jsx` — calls `GET /api/volunteers/my-duties`
- [x] **F9 Budget UI:** Added sponsors & budget section in `EventFinancesPanel.jsx` inside `ManageEventsPage.jsx` — shows `totalSponsors`, `totalExpenses`, `netBalance`; CRUD entries via `/api/finances/events/:eventId`
- [x] **API client methods:** Added `downloadCertificate`, `downloadBlob`, `volunteersApi`, and `financesApi` to `client/src/api/client.js`

### Merge & Docs Fixes

- [x] **Smoke-test PDF stream fix (`e4838e0`):** Applied `await res.arrayBuffer()` to `server/tests/smoke-test.js` on `mayank-qa-tests-docs` and `mayank-changes`
- [x] **Fix README.md credentials:** Aligned `README.md` demo accounts with `seed.js` defaults (`superadmin@univent.local` / `Hugalala123`, `admin.osc@univent.local` / `OSCadmin123`, `demostudent@univent.local` / `Student123`) and documented `npm test`

### Test Coverage Gaps

- [x] **Auth/role negative tests:** Covered in `server/tests/authAndOperators.test.js`
- [x] **Registration & check-in edge cases:** Covered in `server/tests/checkinAndFeatures.test.js`
- [x] **F7/F8/F9 write & isolation tests:** Covered in `server/tests/checkinAndFeatures.test.js`
- [x] **Live Docker smoke test:** Run `npm run test:smoke` once Docker Compose + `npm run seed` are running — **11/11 passed** on `mayank-changes`

---

## Priority Order

1. **F14** (operator model + auth + UI) — blocks secure multi-user check-in
2. **F12** (eventId enforcement + manual lookup + checkedInBy) — blocks reliable check-in
3. **F11** (mock data bug fix) — blocks correct QR pass behavior
4. **F7–F9 frontend** — completes last month's features end-to-end
5. **F21 security** — required before any public deployment
6. **Merge + docs + tests** — cleanup and coverage

---

## File Map (Key Files to Touch)

| Area | Files |
|---|---|
| New model | `server/models/EventOperator.js` |
| New controller | `server/controllers/operatorController.js` |
| New routes | `server/routes/operatorRoutes.js` |
| Auth middleware | `server/middleware/auth.js` |
| Check-in controller | `server/controllers/registrationController.js` |
| Registration model | `server/models/Registration.js` |
| Event routes | `server/routes/eventRoutes.js` |
| Server entry | `server/server.js` |
| API client | `client/src/api/client.js` |
| Router | `client/src/App.jsx` |
| Nav shell | `client/src/components/AppShell.jsx` |
| Route guards | `client/src/components/RouteAccess.jsx` |
| Check-in page | `client/src/pages/CheckInPage.jsx` |
| Event management | `client/src/pages/ManageEventsPage.jsx` |
| Student events | `client/src/pages/MyEventsPage.jsx` |
| Event detail | `client/src/pages/EventDetailPage.jsx` |
| Tests | `server/tests/` |
