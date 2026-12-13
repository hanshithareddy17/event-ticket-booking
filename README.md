# SeatPass — Event Ticket Booking System

SeatPass is a full-stack event ticketing and box-office management application built with Test-Driven Development (TDD). Customers can search upcoming events, purchase tickets through a multi-method checkout flow, view and print digital entry passes, cancel upcoming reservations for automatic refunds, and inspect their payment ledger. Administrators can manage event inventory, add seats, and monitor real-time ticket sales and venue occupancy.

---

## Features

### Customer Experience
- **Authentication & Role Guards:** JWT-based registration and login with role separation (`USER` and `ADMIN`) enforced across both API middleware and React route guards.
- **Event Discovery & Multi-Criteria Filtering:** Browse upcoming events and filter by title, venue, category (`concert`, `conference`, `sports`, `theatre`), price range, and date window.
- **Checkout & Digital Entry Passes:** Select ticket quantities, pay via Card, UPI, or Net Banking, and receive a printable digital pass with a generated `TXN-` reference ID.
- **Reservations & Automatic Refunds:** View active and cancelled bookings, open digital entry passes on demand, and cancel upcoming bookings to restore event seat inventory and update payment status to `REFUNDED`.
- **Payments & Refunds Ledger:** Track net ticket spend, refunded totals, payment channels, and transaction statuses (`PAID` and `REFUNDED`).

### Admin Console
- **Live Ticket Monitoring:** Real-time KPIs tracking net revenue, total tickets sold, refunded amounts, and active versus cancelled booking counts.
- **Seat Occupancy Tracking:** Per-event capacity progress bars displaying tickets sold, total capacity, remaining seats, and event revenue.
- **Customer Booking Monitor:** Filterable table of all customer reservations and payment statuses.
- **Event & Seat Inventory CRUD:** Create, edit, and delete events, and increment available seats on existing events.

---

## Tech Stack

- **Backend:** Node.js, Express.js, Prisma ORM, PostgreSQL (Neon), `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- **Testing:** Jest, Supertest (30 automated integration and concurrency tests)
- **Frontend:** React, Vite, React Router, Tailwind CSS

---

## Architecture & Concurrency Control

Ticket reservations execute inside a Prisma interactive transaction (`prisma.$transaction`) paired with an atomic conditional update to prevent overselling when multiple users request the last remaining seats simultaneously:

```js
const updated = await tx.event.updateMany({
  where: {
    id: eventId,
    seatsAvailable: { gte: tickets },
  },
  data: {
    seatsAvailable: { decrement: tickets },
  },
});

if (updated.count === 0) {
  throw createError('Not enough seats available', 400);
}
```

Because the seat check and decrement happen in a single atomic database statement, concurrent requests cannot drive `seatsAvailable` below zero or create duplicate bookings for the same remaining seat. Booking cancellations run in a matching transaction that marks the booking `CANCELLED`, updates `paymentStatus` to `REFUNDED`, and restores the exact ticket count to the event.

---

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # User, Event, and Booking models
│   │   └── seed.js                # Seeds Admin account and sample events
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── bookingController.js
│   │   │   └── eventController.js
│   │   ├── lib/
│   │   │   └── prisma.js          # Singleton PrismaClient instance
│   │   ├── middleware/
│   │   │   └── authMiddleware.js  # JWT verification and Admin role guard
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── bookingRoutes.js
│   │   │   └── eventRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── bookingService.js
│   │   │   └── eventService.js
│   │   └── app.js                 # Express configuration and error handler
│   ├── tests/
│   │   ├── auth.test.js           # Registration, login, and token validation tests
│   │   ├── bookings.test.js       # Booking, cancellation, and concurrency tests
│   │   ├── events.test.js         # Event CRUD, RBAC, and search filter tests
│   │   └── monitoring.test.js     # Payment ledger, refunds, and admin analytics tests
│   ├── package.json
│   └── server.js                  # HTTP server entry point
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── api/
│       │   └── client.js          # Fetch wrapper with automatic Bearer token header
│       ├── components/
│       │   └── Navbar.jsx         # Navigation bar with role-based links
│       ├── context/
│       │   └── AuthContext.jsx    # Session state and route protection
│       ├── pages/
│       │   ├── AdminPage.jsx      # Ticket monitoring dashboard and event CRUD
│       │   ├── CheckoutPage.jsx   # Payment form and printable digital pass
│       │   ├── EventsPage.jsx     # Event discovery and multi-filter search
│       │   ├── LoginPage.jsx
│       │   ├── MyBookingsPage.jsx # User reservations, pass viewer, and cancellations
│       │   ├── PaymentsPage.jsx   # User payment and refund history
│       │   └── RegisterPage.jsx
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── prompts/
│   └── ai-usage-log.md            # Log of AI-assisted development workflow
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- Node.js v18 or higher
- A PostgreSQL database (configured for Neon PostgreSQL)

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `backend/.env` file with your database connection string and JWT secret:

```env
DATABASE_URL="postgresql://neondb_owner:your_password@ep-your-host.us-east-2.aws.neon.tech/neondb?sslmode=require&connect_timeout=30&pool_timeout=30"
JWT_SECRET="replace-with-a-strong-secret-key"
PORT=5000
```

Push the Prisma schema, generate the client, and seed the default Admin account and sample upcoming events:

```bash
npx prisma db push
npx prisma generate
node prisma/seed.js
```

Start the API server:

```bash
npm start
```

The backend runs at `http://localhost:5000`.

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
```

Create a `frontend/.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Seeded Admin Account
- **Email:** `admin@eventbooking.com`
- **Password:** `admin123`

---

## Running Automated Tests

The backend includes 30 Jest and Supertest integration tests covering authentication, role-based access control, event search filters, ticket booking edge cases, concurrent seat locking, cancellation refunds, and admin monitoring analytics.

From `backend/`:

```bash
npm test
```

> **Database Reset Note:** To maintain test isolation, `beforeEach` clears existing database rows before each test case. Re-run `node prisma/seed.js` after running `npm test` to restore the seeded Admin account and sample events for manual browser testing.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new customer account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/events` | Public | Retrieve upcoming events |
| `GET` | `/api/events/search` | Public | Filter events by name, venue, category, price, or date |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Increment available seats for an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets atomically with chosen payment method |
| `GET` | `/api/bookings/me` | Authenticated | Retrieve the logged-in user's bookings |
| `GET` | `/api/bookings/payments` | Authenticated | Retrieve the logged-in user's payment and refund ledger |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel an upcoming booking, restore seats, and mark refunded |
| `GET` | `/api/admin/monitoring` | Admin | Retrieve revenue KPIs, occupancy rates, and all bookings |

---
## Live Demo

- **Frontend (Vercel):** https://your-vercel-url.vercel.app
- **Backend API (Render):** https://seatpass-api-m8fy.onrender.com/api
- **Demo Admin Login:** `admin@eventbooking.com` / `admin123`

> **Note:** The backend runs on Render's free tier and spins down after 15 minutes of inactivity; the first request after idle typically takes ~30–50 seconds to wake up.

> **Note:** The backend runs on Render's free tier and spins down after 15 minutes of inactivity; the first request after idle typically takes ~30–50 seconds to wake up.
## Development Workflow & AI Usage Disclosure

This project was developed incrementally using Test-Driven Development (**Red → Green → Refactor**), with integration tests written before implementing each backend service and route. AI assistants (Gemini and GitHub Copilot) were used as pair-programming tools for test scaffolding, React component drafting, and diagnosing Neon connection pooling timeouts. All architectural choices, concurrency handling, edge-case validations, and end-to-end verifications were reviewed and executed manually. A detailed breakdown of prompts and workflow steps is documented in [`prompts/ai-usage-log.md`](prompts/ai-usage-log.md).
