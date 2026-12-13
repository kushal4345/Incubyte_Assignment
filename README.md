# EventPass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** using **Node.js, TypeScript, Express, Prisma ORM, SQLite** on the backend and **React, Vite, TypeScript, Tailwind CSS** on the frontend.

---

## Table of Contents

- [Project Overview & Problem Statement](#project-overview--problem-statement)
- [Key Features & Roles](#key-features--roles)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Schema & ER Diagram](#database-schema--er-diagram)
- [Folder Structure](#folder-structure)
- [API Documentation](#api-documentation)
- [Booking Workflow & Concurrency Handling](#booking-workflow--concurrency-handling)
- [Edge Cases & Engineering Decisions](#edge-cases--engineering-decisions)
- [Testing Strategy & Test Report](#testing-strategy--test-report)
- [Local Setup & Running](#local-setup--running)
- [My AI Usage](#my-ai-usage)

---

## Project Overview & Problem Statement

Event ticketing systems must handle concurrent ticket purchases, enforce strict seat capacity limits, preserve historical pricing, and separate customer actions from administrator operations.

**EventPass** solves this with:
- **Transactional, concurrency-safe bookings** that guarantee zero overbooking even under simultaneous requests.
- **Price snapshotting** on every booking so later event price updates never alter past purchases.
- **Role-Based Access Control (RBAC)** separating `USER` and `ADMIN` capabilities via signed JWTs.
- **A responsive React + Tailwind SPA** for browsing, searching, booking, cancelling, and administering events.

---

## Key Features & Roles

### Customer (`USER`)
- Register a new account (`POST /api/auth/register` — always assigned `USER` role) and log in with JWT authentication.
- Browse upcoming events and search/filter by name, venue, category, date range, and price range.
- View full event details including live seat availability and ticket price.
- Book tickets for upcoming events (button disabled when sold out or already started).
- View personal booking history on **My Bookings** with preserved purchase prices and status (`CONFIRMED` / `CANCELLED`).
- Cancel confirmed bookings before the event starts, atomically restoring seats.

### Administrator (`ADMIN`)
- All customer capabilities plus access to the protected **Admin Dashboard** (`/admin`).
- Create new events with unique event codes and future dates.
- Update event details, ticket prices, seat counts, and dates.
- Add extra seats to existing events without affecting existing bookings.
- Delete events safely (atomically cleaning up dependent bookings).

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend Runtime** | Node.js (v20), TypeScript | Strict-typed REST API server |
| **Web Framework** | Express 5 | Routing, JSON parsing, CORS, error middleware |
| **Database & ORM** | SQLite + Prisma ORM v6 | Persistent relational storage, migrations, transactions |
| **Authentication** | `jsonwebtoken` + `bcryptjs` | Stateless JWT auth and salted password hashing |
| **Backend Testing** | Vitest v2 + Supertest | TDD integration & concurrency test suite |
| **Frontend** | React 18, Vite 5, TypeScript | Fast SPA with client-side routing (`react-router-dom`) |
| **Styling & Icons** | Tailwind CSS 3, Lucide React | Responsive, modern UI components |

---

## System Architecture

### Hand-Drawn System Design

![System Design Diagram](docs/system-design.jpg)

### Component Architecture

```mermaid
flowchart LR
    Client["User / Admin Browser (React + Tailwind SPA)"]
    AuthCtx["AuthContext (JWT in localStorage)"]
    Routes["Express Routes (/api/auth, /api/events, /api/bookings)"]
    MW["Middleware (authenticate JWT, authorizeRoles, errorHandler)"]
    Val["Validators (Input & Query Checks)"]
    Svc["Services (Auth, Event, Booking + Transaction Queue)"]
    DB[("SQLite Database via Prisma ORM")]

    Client --> AuthCtx
    AuthCtx -->|HTTPS / REST + Bearer JWT| Routes
    Routes --> MW --> Val --> Svc --> DB
```

---

## Database Schema & ER Diagram

Defined in [backend/prisma/schema.prisma](backend/prisma/schema.prisma):

```mermaid
erDiagram
    USER {
        Int id PK
        String name
        String email UK
        String passwordHash
        Role role "USER | ADMIN"
        DateTime createdAt
        DateTime updatedAt
    }

    EVENT {
        Int id PK
        String eventCode UK
        String name
        String venue
        String category
        DateTime dateTime
        Float ticketPrice
        Int seatsAvailable
        DateTime createdAt
        DateTime updatedAt
    }

    BOOKING {
        Int id PK
        Int userId FK
        Int eventId FK
        Int tickets
        Float unitPrice
        Float totalPrice
        DateTime bookedAt
        BookingStatus status "CONFIRMED | CANCELLED"
        DateTime updatedAt
    }

    USER ||--o{ BOOKING : "places"
    EVENT ||--o{ BOOKING : "receives"
```

---

## Folder Structure

```text
Event_Management_System_INCUBYTE/
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # SQLite schema migrations
│   │   ├── schema.prisma        # User, Event, Booking models & enums
│   │   └── seed.ts              # Seeds Admin, User, and sample events
│   ├── src/
│   │   ├── controllers/         # HTTP request/response handlers
│   │   ├── errors/              # AppError class with HTTP status codes
│   │   ├── lib/                 # Prisma singleton & JWT sign/verify helpers
│   │   ├── middleware/          # authenticate, authorizeRoles, errorHandler
│   │   ├── routes/              # health, auth, events, bookings routers
│   │   ├── services/            # Business logic & Prisma transactions
│   │   ├── types/               # Express Request.user augmentation
│   │   ├── validators/          # Input & query validation
│   │   ├── app.ts               # Express app configuration
│   │   └── server.ts            # Server entry point
│   ├── tests/                   # 13 Vitest + Supertest integration test files
│   ├── vitest.config.ts         # Isolated test.db configuration
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/                 # Typed fetch client & endpoint modules
│   │   ├── components/          # Navbar, EventCard, BookModal, Admin modals
│   │   ├── context/             # AuthContext (JWT & role state)
│   │   ├── pages/               # Events, EventDetail, Login, Register, MyBookings, Admin
│   │   ├── types/               # Shared TypeScript interfaces
│   │   ├── App.tsx              # Router & ProtectedRoute setup
│   │   └── main.tsx
│   └── package.json
├── docs/
│   └── system-design.jpg        # System design architecture diagram
├── prompts/
│   └── conversation.md          # AI conversation history
└── README.md
```

---

## API Documentation

Base URL: `http://localhost:3000`

### Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server & SQLite connectivity check |

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (always assigns `USER` role) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return signed JWT `accessToken` |

<details>
<summary>Example Auth Requests</summary>

```json
// POST /api/auth/register
{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "password": "Password123!"
}

// POST /api/auth/login -> 200 OK
{
  "email": "alice@example.com",
  "password": "Password123!"
}
```

</details>

### Events
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List upcoming events (supports search/filter query params) |
| `GET` | `/api/events/search` | Public | Alias for searching events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Public | Get public details for a single event |
| `POST` | `/api/events` | Admin | Create a new event (unique `eventCode`, future `dateTime`) |
| `PUT` | `/api/events/:id` | Admin | Update event details, price, seats, or date (no past dates) |
| `DELETE` | `/api/events/:id` | Admin | Atomically delete event and associated bookings |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically increment `seatsAvailable` |

<details>
<summary>Example Event Requests</summary>

```json
// POST /api/events (Authorization: Bearer <admin_token>)
{
  "eventCode": "EVT-101",
  "name": "Tech Conference 2027",
  "venue": "Convention Center",
  "category": "conference",
  "dateTime": "2027-06-15T10:00:00.000Z",
  "ticketPrice": 99.5,
  "seatsAvailable": 150
}

// POST /api/events/1/add-seats (Authorization: Bearer <admin_token>)
{
  "seats": 50
}
```

</details>

### Bookings
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/bookings` | Authenticated | Book tickets (`{ eventId, tickets }`) atomically |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (`{ tickets }`) atomically |
| `GET` | `/api/bookings/my` | Authenticated | View logged-in user's bookings (alias: `GET /api/bookings/me`) |
| `DELETE` | `/api/bookings/:id` | Owner | Cancel booking before event starts & restore seats (alias: `POST /api/bookings/:id/cancel`) |

---

## Booking Workflow & Concurrency Handling

```mermaid
sequenceDiagram
    participant U as User (JWT)
    participant API as Express Controller
    participant Q as runSerialized Queue
    participant TX as Prisma $transaction
    participant DB as SQLite

    U->>API: POST /api/bookings { eventId, tickets }
    API->>API: Validate JWT & integer tickets >= 1
    API->>Q: Enqueue booking transaction
    Q->>TX: Begin Transaction
    TX->>DB: findUnique(eventId)
    alt Event missing or past date
        TX-->>API: 404 / 400 (Rollback)
    else Event is upcoming
        TX->>DB: updateMany(id, seatsAvailable >= tickets) decrement seats
        alt count == 0 (Insufficient seats)
            TX-->>API: 409 Insufficient seats (Rollback)
        else count == 1
            TX->>DB: create Booking (unitPrice, totalPrice, CONFIRMED)
            TX-->>API: 201 Created { booking }
        end
    end
```

---

## Edge Cases & Engineering Decisions

| Edge Case | How It Is Handled |
| :--- | :--- |
| **Overbooking Risk** | `prisma.$transaction` executes `tx.event.updateMany` with `where: { id, seatsAvailable: { gte: tickets } }`, ensuring the database never decrements seats below `0`. |
| **Concurrent Requests & Locking** | `runSerialized` in [booking.service.ts](backend/src/services/booking.service.ts) queues write transactions cleanly around `prisma.$transaction`, preventing SQLite `P1008` socket timeouts under burst concurrency while preserving atomic DB guards. |
| **Duplicate Event Code** | `@unique` constraint on `Event.eventCode`, explicit `409` checks in `event.service.ts`, and `P2002` → `409` fallback in `errorHandler.ts`. |
| **Invalid Inputs** | Dedicated validator modules (`auth.validator.ts`, `event.validator.ts`, `booking.validator.ts`) plus malformed JSON `SyntaxError` → `400` handling in `errorHandler.ts`. |
| **Past Events** | Rejected on event creation, event update, ticket booking (`400`), and booking cancellation (`400`); frontend disables booking buttons for ended events. |
| **Unauthorized Access** | Separate `authenticate` (`401` on missing/invalid/expired JWT) and `authorizeRoles` (`403` on insufficient role) middleware, plus `ProtectedRoute` in React. |
| **Double Cancellation** | `cancelBooking` checks `status === "CANCELLED"` (`400`) and uses `updateMany({ where: { id, status: "CONFIRMED" } })` inside a transaction so concurrent cancel requests cannot restore seats twice. |
| **Price Change** | `Booking` snapshots `unitPrice` and `totalPrice` at purchase time so future `Event.ticketPrice` updates do not affect existing bookings. |

---

## Testing Strategy & Test Report

The backend was built strictly with **Red → Green → Refactor** TDD using **Vitest** and **Supertest** against an isolated SQLite test database (`prisma/test.db` configured in [backend/vitest.config.ts](backend/vitest.config.ts)), ensuring tests never wipe local development data.

### Running Tests

```powershell
cd backend
npm test
```

### Test Suite Results (`13` files, `69` tests — all passing)

| Test File | Tests | Coverage |
| :--- | :---: | :--- |
| `tests/auth.register.test.ts` | 5 | Registration, forced `USER` role, `bcrypt` hashing, duplicate email `409`, invalid input `400` |
| `tests/auth.login.test.ts` | 4 | JWT login `200`, wrong password `401`, unregistered email `401`, missing input `400` |
| `tests/auth.middleware.test.ts` | 7 | Missing/malformed/invalid/expired tokens `401`, valid `USER`, `ADMIN`-only `403`/`200` |
| `tests/events.create.test.ts` | 5 | Admin create `201`, duplicate `eventCode` `409`, past date/invalid input `400`, `401`, `403` |
| `tests/events.update.test.ts` | 6 | Admin update `200`, `404`, duplicate `eventCode` `409`, invalid input `400`, `401`, `403` |
| `tests/events.delete.test.ts` | 6 | Admin delete `200`, cascading booking cleanup, `404`, `400`, `401`, `403` |
| `tests/events.list.test.ts` | 6 | Public listing, upcoming filter, name/category/price search, empty list, invalid query `400` |
| `tests/events.detail.test.ts` | 3 | Public event details `200`, invalid ID `400`, not found `404` |
| `tests/events.addSeats.test.ts` | 5 | Admin seat addition `200` without altering bookings, `404`, invalid seats `400`, `401`, `403` |
| `tests/bookings.create.test.ts` | 8 | Booking `201`, `/events/:id/book`, price snapshot, insufficient seats `409`, 2-way & 5-way concurrency, past event `400`, `401` |
| `tests/bookings.my.test.ts` | 5 | User bookings `/my` & `/me`, empty list, user isolation, `401` |
| `tests/bookings.cancel.test.ts` | 8 | Cancel `200` & `/cancel`, `404`, other user `403`, double & concurrent cancel `400`, started event `400`, `401` |
| `tests/error.handling.test.ts` | 1 | Malformed JSON body returns `400` |

---

## Local Setup & Running

### 1. Backend Setup

```powershell
cd backend
npm install
npx prisma migrate dev
npm run seed
npm run dev
```

The backend API runs on `http://localhost:3000`.

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

The frontend SPA runs on `http://localhost:5173` (with `/api` proxied to `http://localhost:3000`).

### Demo Credentials (from `npm run seed`)
- **Admin (`ADMIN`)**: `admin@eventpass.com` / `Admin123!`
- **Customer (`USER`)**: `user@eventpass.com` / `User123!`

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an AI pair-programming assistant throughout the entire development lifecycle, with every AI-assisted commit carrying the `Co-authored-by: Google Antigravity <AI@users.noreply.github.com>` trailer and full session logs stored in `prompts/`.

### How I Used AI
- **Project Scaffolding & Database Design**: Set up the TypeScript + Express + Prisma + SQLite structure and designed the `User`, `Event`, and `Booking` schema with price snapshotting and cascade/transaction safety.
- **TDD Implementation**: Followed a strict Red → Green → Refactor workflow—generating comprehensive Vitest + Supertest integration tests first, confirming failures, and then implementing modular validators, services, controllers, and middleware.
- **Edge-Case & Concurrency Hardening**: Used AI to stress-test 5-way concurrent bookings and concurrent double cancellations, which surfaced and resolved SQLite `P1008` transaction timeouts via `runSerialized` queuing.
- **Frontend SPA & Documentation**: Built the React + Vite + Tailwind CSS UI, connected it to all backend endpoints, and drafted architecture diagrams and API documentation.

### Reflection on Workflow Impact
- Working in small, test-first increments kept the codebase modular and prevented regressions as new features were added (all 69 tests remained green after every change).
- Reviewing and testing AI-generated code caught real-world subtleties early—such as SQLite's `P1008` lock timeout under concurrent transactions, isolating `test.db` from `dev.db`, and enforcing strict `USER` role assignment on public signup.
