# AI Usage Log — SeatPass

This log documents how AI tools (Gemini and GitHub Copilot) were used while building **SeatPass** using Test-Driven Development (TDD). Every backend feature followed a **Red → Green → Refactor** cycle, with failing Jest/Supertest suites committed before implementation code and `Co-authored-by` trailers included on AI-assisted commits.

---

## Tools Used
- **Gemini:** Used for step-by-step backend and frontend planning, Prisma schema design, writing failing Jest/Supertest suites before implementation, diagnosing Neon PostgreSQL connection/transaction timeouts, and structuring React + Tailwind CSS pages.
- **GitHub Copilot (VS Code):** Used for inline edits and component updates inside the editor.

---

## Chronological Prompts & Outcomes

### 1. Project Architecture & Database Modeling
- **Prompt Goal:** Structure a modular Express + Prisma + PostgreSQL backend (`controllers/`, `services/`, `routes/`, `middleware/`, `tests/`) and define normalized models for `User`, `Event`, and `Booking`.
- **What Was Built:** Created `backend/prisma/schema.prisma` with relational foreign keys (`onDelete: Cascade`) and `Decimal(10, 2)` fields for ticket prices and booking totals. Synced the schema to Neon PostgreSQL and built `backend/prisma/seed.js` to populate a default `ADMIN` account and sample upcoming events.

### 2. Authentication & Event Management (TDD)
- **Prompt Goal:** Write failing integration tests first (`tests/auth.test.js` and `tests/events.test.js`) for user registration, duplicate email validation, JWT login, role-based access control (`403` for non-admin users), event CRUD, and multi-filter event search (`name`, `venue`, `category`, `minPrice`, `maxPrice`, `startDate`, `endDate`).
- **What Was Built:** Confirmed all auth and event tests failed first (Red), then implemented `authService.js`, `eventService.js`, controllers, and `authMiddleware.js` until all tests passed (Green).

### 3. Ticket Booking, Cancellations & Concurrency Control (TDD)
- **Prompt Goal:** Write failing tests (`tests/bookings.test.js`) covering valid ticket bookings, invalid quantities (`0`, negative numbers, floats), past-event rejections, seat restoration upon cancellation, double-cancellation prevention, and concurrent bookings for the last remaining seats.
- **What Was Built:**
  - Implemented `bookTickets` and `cancelBooking` inside `prisma.$transaction` using atomic conditional updates (`tx.event.updateMany` with `seatsAvailable: { gte: tickets }`) so concurrent requests cannot oversell remaining seats.
  - Diagnosed `500` / `P2028` transaction wait timeouts on Neon PostgreSQL by adding structured `500` error logging in `app.js` and raising transaction `maxWait`/`timeout` to `30000` ms.

### 4. Payments Ledger & Admin Ticket Monitoring (TDD)
- **Prompt Goal:** Extend bookings to record `paymentMethod` (`CARD`, `UPI`, `NETBANKING`), generate a `TXN-` reference ID, automatically flip `paymentStatus` to `REFUNDED` on cancellation, expose `GET /api/bookings/payments` for users, and expose `GET /api/admin/monitoring` for admins.
- **What Was Built:** Added 4 failing tests in `tests/monitoring.test.js` (Red), implemented the service logic and `adminRoutes.js` (Green), and verified all 30 backend tests passed.

### 5. Frontend Flows & UI Polish
- **Prompt Goal:** Build a React + Vite + Tailwind CSS frontend covering Login/Register, Event Discovery with category pills and advanced filters, a Checkout page with payment method selection and printable digital passes, My Bookings with cancellation, a Payments & Refunds ledger, and an Admin Console with live seat occupancy bars.
- **What Was Built:** Implemented `client.js` (JWT-aware `fetch` wrapper), `AuthContext.jsx`, `Navbar.jsx`, `EventsPage.jsx`, `CheckoutPage.jsx`, `MyBookingsPage.jsx`, `PaymentsPage.jsx`, and `AdminPage.jsx`.

---

## Manual Fixes & Verification
- **Neon Connection Pooling:** Resolved `P1001` and connection pool timeout errors on Neon's free tier by appending `connect_timeout=30&pool_timeout=30` to `DATABASE_URL` and enforcing a singleton `PrismaClient` in `backend/src/lib/prisma.js`.
- **Express Route Order:** Fixed a `ReferenceError` in `backend/src/app.js` where `adminRoutes` was mounted before its `require()` statement.
- **Production Startup Cleanup:** Removed a stray `jest.setTimeout()` call from `backend/src/services/authService.js` so `node server.js` runs outside Jest.
- **Test Database Hygiene:** Verified that `npm test` clears tables in `beforeEach` for test isolation and documented re-running `node prisma/seed.js` afterward to restore the Admin login and sample events.