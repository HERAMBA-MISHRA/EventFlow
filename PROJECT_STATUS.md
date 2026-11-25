# EventFlow — Project Status & Full-Stack Development Roadmap

**Project Name**: EventFlow  
**Tagline**: Plan. Conduct. Evaluate. Certify.  
**Tech Stack**: React 19, Vite 8, Tailwind CSS v4, React Router v7, GSAP + ScrollTrigger, Node.js, Express 5, Mongoose 9, MongoDB Atlas, Argon2id, Zod, express-session, connect-mongo, csrf-csrf  
**Repository Branch**: `main`  
**Guiding Principle**: Real functionality over fake displays. Every operational UI element connects directly to verified backend logic and persistent MongoDB data.

---

## 1. System Architecture & Verified Foundations

```
                        [ Client (React 19 + Vite 8) ]
                                      │
            ┌─────────────────────────┼──────────────────────────────┐
            ▼                         ▼                              ▼
      / (Landing)              /signup & /login        /admin, /organizer, /participant
  (Outcrowd Agency UI)      (3-Role Portal Switcher)   /events/create, /events/:id
            │                         │                              │
            └─────────────────────────┼──────────────────────────────┘
                                      ▼
                        [ Reusable Fetch API Client ]
                         src/api/auth.js  src/api/events.js
                          • Double-submit CSRF tokens
                          • credentials: 'include'
                          • Zero tokens in localStorage
                                      │
                                      ▼
                      [ Express 5 Security Pipeline ]
               Helmet 8 • CORS Allowlist • 10kb Body Limit
             MongoStore Sessions (24h TTL) • csrf-csrf • Rate Limiter
                                      │
            ┌─────────────────────────┼──────────────────────────────┐
            ▼                         ▼                              ▼
      /api/health               /api/auth                   /api/events
  (DB Readiness Probe)     (Signup, Login, Logout, Me)   (Full CRUD, Quota Guard)
            │                         │                              │
            └─────────────────────────┼──────────────────────────────┘
                                      ▼
                         [ MongoDB Atlas Database ]
           Collections: `organizers` (with eventCount), `events`, `sessions`
             (Argon2id Hashed Passwords, Immutable Roles, Concurrency-safe Quota)
```

---

## 2. Completed & Verified Features

### A. Core Authentication & Three-Role Architecture
- **Three Concrete Roles**:
  - `admin` (Platform Administrator / Developer Console)
  - `organizer` (University Event Convener)
  - `participant` (Student / Attendee)
- **Database Model (`server/models/Organizer.js`)**:
  - `role`: enum `['admin', 'organizer', 'participant']` with `immutable: true`.
  - `eventCount`: integer 0–5, used for concurrency-safe quota enforcement.
  - Passwords hashed with Argon2id (19 MiB memory, 2 iterations, 1 parallelism).
  - Globally unique normalized email index (case-insensitive, trimmed).
- **Session Security & CSRF (`server/config/session.js`, `server/middleware/csrf.js`)**:
  - MongoDB-backed server sessions (`eventflow.sid`), `httpOnly: true`, `sameSite: 'lax'`, `secure: true` in production.
  - Session regeneration upon login to defeat session fixation.
  - Double-submit CSRF protection on all mutating routes.
- **Role Portal Login Enforcement (`server/routes/auth.js`)**:
  - Strict matching between requested sign-in portal and account role in MongoDB.
  - Cross-role login attempts rejected with `HTTP 401 ROLE_MISMATCH`.
- **Active Session Collision Guard**:
  - When an already-authenticated user navigates to `/signup` or `/login`, the application detects the existing session and displays an explicit choice.
  - Prevents an active Organizer session from silently hijacking a new Participant registration.
- **Elimination of Unsafe Role Defaults**:
  - `getRoleDashboardPath(role)` fails closed — invalid roles return `null` and redirect to `/login`.

### B. Event Lifecycle Management (Organizer Workspace)

**Backend (`server/`)**:
- **`server/models/Event.js`** — Full Mongoose schema:
  - Fields: `organizerId` (ref), `title`, `slug` (unique, auto-generated), `type` (5 enum values), `description`, `startDate`, `endDate`, `registrationDeadline`, `locationType`, `venueOrLink`, `capacity`, `status` (`draft`/`published`/`completed`/`cancelled`), `bannerUrl`, `registrationCount`, `formSchema`, `rubric`.
  - Default `formSchema`: Name, Email, College/Org, Phone fields pre-seeded.
  - Default `rubric`: 4 weighted judging criteria (Innovation, Execution, Impact, Presentation) pre-seeded.
  - Static helper `Event.generateSlug(title)` generates URL-safe slug + nanoid suffix.
- **`server/validators/event.js`** — Zod schemas:
  - `createEventSchema`: Full validation including date constraints (`endDate > startDate`, `deadline ≤ startDate`).
  - `updateEventSchema`: Partial update validation with same date constraint enforcement.
- **`server/routes/events.js`** — Full CRUD API under `requireAuth` + `requireRole('organizer')`:
  - `GET /api/events` — All organizer-owned events + live quota telemetry.
  - `POST /api/events` — Concurrency-safe atomic quota reservation (`findOneAndUpdate` with `eventCount: { $lt: 5 }`). Returns `HTTP 409 EVENT_LIMIT_REACHED` if full.
  - `GET /api/events/:id` — Single event with ownership enforcement.
  - `PATCH /api/events/:id` — Update status, formSchema, rubric, settings; ownership enforced.
  - `DELETE /api/events/:id` — Permanent deletion + atomic `$inc: { eventCount: -1 }` release.
- **`server/index.js`** — `/api/events` mounted alongside existing routes.

**Frontend (`src/`)**:
- **`src/api/events.js`** — Typed API client: `getEvents()`, `getEventById(id)`, `createEvent(payload)`, `updateEvent(id, payload)`, `deleteEvent(id)`. Shares CSRF/session infrastructure from `src/api/auth.js`.
- **`src/pages/OrganizerDashboard.jsx`** — Live data dashboard:
  - Fetches real events from `/api/events` on mount with retry on error.
  - Displays real quota bar (X of 5 slots used), color-coded at limit.
  - Create button disabled with explanatory message when `eventCount === 5`.
  - Genuine empty state when 0 events exist.
  - Real event cards with status badge, type, dates, location, registration fill bar, and "Open Workspace" link.
- **`src/pages/CreateEventPage.jsx`** — Full creation form:
  - Client-side validation (title, description, dates, capacity) with inline field errors.
  - Submits to `/api/events` via CSRF-protected POST.
  - Navigates to `/events/:id` on success.
  - Shows `EVENT_LIMIT_REACHED` gracefully.
- **`src/pages/EventWorkspacePage.jsx`** — 7-tab workspace:
  - **Overview**: Event details, description, registration capacity bar, timeline milestones.
  - **Registration Form**: Visual field list, add/remove custom fields (types: text, textarea, number, tel, select, checkbox), save to MongoDB.
  - **Participants**: Authentic zero state pending participant registration engine.
  - **Judging & Rubrics**: Live rubric criteria editor, add/remove criteria with max scores, save to MongoDB.
  - **Results & Rankings**: Placeholder pending scoring engine.
  - **Certificates**: Placeholder pending event completion.
  - **Settings & Danger Zone**: Title/description/venue/capacity update; permanent deletion with `DELETE` confirmation typing and atomic quota release.
  - Share public registration URL copy button.
  - Live status transitions (Draft → Published → Completed).
- **`src/App.jsx`** — New routes: `/events/create`, `/events/:id` (both protected to `organizer` role).
- **`src/components/layout/DashboardLayout.jsx`** — Organizer sidebar updated with working nav links to `/events/create`.

### C. Removal of Fake Functionality (Rule 3 Compliance)
- **Admin Dashboard (`/admin`)**: Live `GET /api/admin/overview` telemetry only.
- **Organizer Dashboard (`/organizer`)**: Real event data from MongoDB or genuine zero state.
- **Participant Dashboard (`/participant`)**: Genuine empty state; no fabricated registrations.

---

## 3. Test Verification & Code Health

All **60 automated tests** across **5 suites** pass with **100% success rate**:

| Suite | Command | Tests | Status |
|---|---|---|---|
| DB & Health | `npm run test:server` | **5 / 5** | ✅ PASS |
| Auth Security | `npm run test:auth` | **20 / 20** | ✅ PASS |
| Frontend↔Backend Auth | `npm run test:integration` | **15 / 15** | ✅ PASS |
| Three-Role Auth | `npm run test:roles` | **12 / 12** | ✅ PASS |
| Event Lifecycle & Quota | `npm run test:events` | **8 / 8** | ✅ PASS |
| **Frontend Build** | `npm run build` | **0 errors** | ✅ PASS |

**Event lifecycle test coverage (`npm run test:events`)**:
1. Event creation with MongoDB persistence and quota increment to 1.
2. Validation failure rejects invalid dates without consuming quota.
3. Events 2–5 created; quota reaches exactly 5/5.
4. 6th creation attempt returns `HTTP 409 EVENT_LIMIT_REACHED`.
5. Ownership isolation: Organizer B denied GET/PATCH/DELETE on Organizer A's event.
6. Organizer A updates status to published and saves custom form schema.
7. Event deletion permanently removes document and releases 1 quota slot (eventCount: 4).
8. Released slot is re-usable immediately (creates 5th event again).

**Database Safety**: All tests run strictly against isolated database `eventflow_automated_test`. Production database (`eventflow`) records are 100% preserved.

---

## 4. Active File Map

```
server/
├── config/
│   ├── db.js                       # MongoDB Atlas connection with credential masking
│   └── session.js                  # connect-mongo session middleware
├── middleware/
│   ├── auth.js                     # requireAuth + requireRole factory
│   ├── csrf.js                     # csrf-csrf double-submit setup
│   ├── rateLimiter.js              # express-rate-limit (bypass in test mode)
│   └── security.js                 # Helmet + CORS + centralized error handler
├── models/
│   ├── Organizer.js                # User model (admin/organizer/participant + eventCount)
│   └── Event.js                    # Event model (formSchema, rubric, status lifecycle)
├── routes/
│   ├── auth.js                     # Signup, Login, Logout, Me, CSRF endpoints
│   ├── admin.js                    # Admin telemetry (real MongoDB aggregation)
│   ├── events.js                   # Full Event CRUD (quota-enforced)
│   └── health.js                   # DB health probe
├── validators/
│   ├── auth.js                     # Zod: signupSchema, loginSchema
│   └── event.js                    # Zod: createEventSchema, updateEventSchema
├── test/
│   ├── db.test.js                  # 5 DB/health tests
│   ├── auth.test.js                # 20 auth security tests
│   ├── auth-integration.test.js    # 15 frontend-backend integration tests
│   ├── three-role-auth.test.js     # 12 three-role tests
│   └── event-lifecycle.test.js     # 8 event CRUD/quota tests
├── scripts/
│   └── createAdmin.js              # Secure admin provisioning CLI
└── index.js                        # Express app entry (mounts all routers)

src/
├── api/
│   ├── auth.js                     # Auth API client (CSRF + session)
│   └── events.js                   # Events API client (getEvents, createEvent, etc.)
├── components/
│   ├── auth/
│   │   ├── ProtectedRoute.jsx      # Fail-closed role gate
│   │   └── PasswordInput.jsx       # Accessible password input
│   ├── layout/
│   │   ├── DashboardLayout.jsx     # Shared admin/organizer/participant shell
│   │   └── Navbar.jsx              # Public landing navbar
│   └── ui/
│       ├── Badge.jsx               # Token-based badge component
│       ├── Button.jsx              # Polymorphic button/link component
│       └── EventFlowLoader.jsx     # Branded loading spinner
├── context/
│   └── AuthContext.jsx             # Auth state + user/role management
├── pages/
│   ├── LandingPage.jsx             # Public marketing landing page
│   ├── LoginPage.jsx               # Three-role portal login
│   ├── SignupPage.jsx              # Role-explicit signup with session collision guard
│   ├── AdminDashboard.jsx          # Real MongoDB telemetry dashboard
│   ├── OrganizerDashboard.jsx      # Live event list + quota bar
│   ├── ParticipantDashboard.jsx    # Authentic zero state
│   ├── CreateEventPage.jsx         # Event creation wizard form
│   └── EventWorkspacePage.jsx      # 7-tab event workspace (Overview → Certificates)
└── App.jsx                         # Router: /, /login, /signup, /admin, /organizer,
                                    #         /participant, /events/create, /events/:id
```

---

## 5. Feature Dependency & Implementation Plan

```
1. ✅ Authentication & Role Isolation (COMPLETED & VERIFIED)
   └── Zero session collisions, strict role immutability, genuine empty states
        │
2. ✅ Event Management Engine (COMPLETED & VERIFIED)
   ├── ✅ Mongoose Event Schema & Model (server/models/Event.js)
   ├── ✅ Organizer Event CRUD Endpoints (/api/events)
   ├── ✅ Concurrency-safe 5-event quota enforcement
   ├── ✅ Zod validation (createEventSchema, updateEventSchema)
   ├── ✅ Organizer Dashboard with real data, quota bar, event cards
   ├── ✅ CreateEventPage with live backend validation & redirect
   └── ✅ EventWorkspacePage: 7-tab workspace (Overview, Forms, Participants,
             Judging, Results, Certificates, Settings & Danger Zone)
        │
3. ⬜ Public Event Registration Engine (NEXT UP)
   ├── Public event discovery page (/register/:slug)
   ├── Guest registration form (no account required)
   ├── Mongoose Registration model (name, email, phone, formData, eventId)
   ├── Capacity enforcement (atomic decrement via findOneAndUpdate)
   ├── Duplicate email guard per event (unique compound index on eventId + email)
   └── Organizer participant roster populated from real registrations
        │
4. ⬜ Organizer Participant Management
   ├── Searchable, filterable participant roster
   └── CSV export of attendee data
        │
5. ⬜ Evaluation & Digital Judging
   ├── Judge assignment to events
   ├── Score submission per rubric criterion
   └── Automated rank calculation & leaderboard
        │
6. ⬜ Automated Cryptographic Certificates
   ├── PDF generation upon event completion
   └── Public verification endpoint (/verify/:certId)
```

---

## 6. Next Immediate Step

**Feature Group 3: Public Event Registration Engine**

Create:
- `server/models/Registration.js` — Fields: `eventId`, `name`, `email`, `phone`, `collegeOrOrg`, `formData` (dynamic Map), `registeredAt`. Compound unique index on `{ eventId, email }`.
- `server/routes/register.js` — Public (unauthenticated) endpoints:
  - `GET /api/register/:slug` — Returns event metadata and form schema for public rendering.
  - `POST /api/register/:slug` — Atomically increments `registrationCount` on Event, creates Registration document, enforces capacity cap.
- `src/pages/PublicRegistrationPage.jsx` — Dynamic form rendered from `event.formSchema`, submitted to `/api/register/:slug`.
- Update `EventWorkspacePage.jsx` Participants tab to fetch and display real `Registration` documents.
