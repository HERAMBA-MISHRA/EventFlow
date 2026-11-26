# EventFlow — Project Status & Full-Stack Development Roadmap

**Project Name**: EventFlow  
**Tagline**: Plan. Conduct. Evaluate. Certify.  
**Tech Stack**: React 19, Vite 8, Tailwind CSS v4, React Router v7, GSAP + ScrollTrigger, Node.js, Express 5, Mongoose 9, MongoDB Atlas, Argon2id, Zod, express-session, connect-mongo, csrf-csrf  
**Repository Branch**: `main`  
**Development Stage**: Block 3 complete. Next block is Participant Communication and Judge Assignment.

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
     Collections: `organizers`, `events` (quota source), `registrations`, `sessions`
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
  - `status`: enum `['active', 'suspended']` with `suspendedAt`, `suspensionReason`, and `sessionVersion` for account governance and session invalidation.
  - `eventCount` is a compatibility mirror. The event collection supplies the quota count, and `eventQuotaVersion` serializes concurrent quota changes.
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

### B. Block 2 — Organizer Event Management and Registration Form Configuration

- **Organizer dashboard.** Reuses the live event list and five-slot quota from `GET /api/events`. It supports text search, status filters, clearing filters, and loading, empty, no-match, and retry states.
- **Event creation and workspace.** Reuses the organizer-only `/events/create` and `/events/:id` routes, the existing event API client, session and CSRF infrastructure, and the existing workspace tabs. The creation form validates before submission and opens the persisted event. Settings edit title, description, venue or link, and capacity. Rubric configuration remains available. The danger zone requires typing `DELETE`. A concurrent duplicate deletion removes only one event and releases only one slot.
- **Event lifecycle.** Draft events can be published or cancelled. Published events can return to draft, be completed, or be cancelled. Completed and cancelled events are terminal. The API rejects invalid transitions and checks partial date edits against the stored dates. Organizers can only manage events they own.
- **Registration form editor.** The existing workspace tab now supports editing, removing and moving custom fields, required and optional settings, configurable choices, and a live preview. Supported types are short text, long text, email, phone number, number, date, dropdown, single-answer multiple choice, and checkbox. Full Name (`fullName`) and Email Address (`email`) have fixed IDs, labels, and types. Other IDs remain stable when fields are edited or reordered.
- **Schema and API.** The Mongoose `Event` document still owns the ordered `formSchema` array and the boolean `formPublished`, which defaults to false. The existing CSRF-protected `PATCH /api/events/:id` validates the mandatory fields, unique IDs, field types, and choice options. A dropdown needs at least one option, and a multiple-choice field needs at least two. Duplicate options are rejected regardless of case. The validator allows up to 40 fields and 30 options per field, subject to the existing JSON request-size limit.
- **Publication.** Save Draft stores the current configuration and sets `formPublished` to false. Publish Form validates and saves the current configuration with `formPublished: true`. Unsaved edits leave the stored form and publication state intact. A schema update without an explicit publish flag returns the form to draft. Form publication is independent of event status, so organizers can prepare and publish the form while an event is still a draft. Completed and cancelled events retain the last saved form and lock form changes. `EventWorkspacePage` validates the `PATCH /api/events/:id` response, normalizes `formDetails` on save, displays inline status/form error banners, and is wrapped in an `ErrorBoundary` to prevent blank screens on render failures.
- **Existing records.** No bulk migration is needed. The editor restores missing or changed mandatory fields when opening a legacy configuration and persists the repair when saved. Legacy dropdowns with missing choices must be repaired before saving. Existing file fields can be retained in drafts and must be removed or converted before publication.

#### Quota incident and reconciliation

The creation page displayed a hard-coded “1 of 5” badge. The previous server reserved a slot only when the stored `Organizer.eventCount` matched MongoDB’s numeric `$lt: 5` query. A missing counter failed that filter and returned the same error as a full quota. A read-only audit of the configured database found five organizers with missing counters and zero owned events. Separate writes for the event and counter also made drift possible if creation rollback or deletion adjustment failed.

The creation page and organizer dashboard now use `GET /api/events`, whose quota is derived from its owned event list. Admin quota displays count owned events as well. Creation and deletion serialize per organizer inside MongoDB transactions and update the compatibility counter in the same commit. Five remains the limit across all event statuses. Local development databases must support transactions through a replica set or sharded cluster.

No bulk reconciliation is required. Users with missing, inflated, or stale counters get the correct quota immediately from their event records. The next successful creation or deletion updates that organizer’s compatibility counter to the committed count. The audit made no production changes.

The workspace Vite process served the updated creation page. The non-watch development backend was restarted from this workspace and returned HTTP 200 on its database health route.

### C. Administrator Dashboard & Governance (Block 1 — COMPLETED & VERIFIED)
- **Admin Provisioning Security (`server/scripts/createAdmin.js`, `src/pages/SignupPage.jsx`, `README.md`)**:
  - Removed internal CLI provisioning commands from public `/signup` UI.
  - Moved operator provisioning docs to `README.md` (`npm run admin:create`).
  - Updated `createAdmin.js` to use masked interactive password input (`*`) so credentials are not exposed in shell history or logs.
- **Admin Backend API (`server/routes/admin.js`, `server/validators/admin.js`)**:
  - `GET /api/admin/overview` — Real MongoDB counts (`totalOrganizers`, `activeOrganizers`, `suspendedOrganizers`, `totalEvents`, `activeEvents`, `draftEvents`, `completedEvents`, `cancelledEvents`, `eventQuotaLimit`), `recentEvents`, and `auditLog`.
  - `GET /api/admin/organizers` — Organizer listing with search & status filtering (`active`, `suspended`), never exposing `passwordHash`.
  - `GET /api/admin/organizers/:id` — Detailed organizer profile + their created events.
  - `PATCH /api/admin/organizers/:id/status` — CSRF-protected & Zod-validated activation/suspension. Immediately invalidates active sessions (`requireAuth` destroys session and returns HTTP 403 `ACCOUNT_SUSPENDED`; login also blocked with HTTP 403).
  - `GET /api/admin/events` & `GET /api/admin/events/:id` — Read-only platform event monitoring with search, status, and type filters.
- **Admin Frontend (`src/api/admin.js`, `src/pages/AdminDashboard.jsx`, `src/components/layout/DashboardLayout.jsx`)**:
  - Multi-tab workspace: Platform Overview, Organizer Management (search, filter, details modal, suspend/activate confirmation modal), and Platform Events (read-only monitoring & detail modal).

### D. Removal of Fake Functionality (Rule 3 Compliance)
- **Admin Dashboard (`/admin`)**: Live `GET /api/admin/overview` telemetry only.
- **Organizer Dashboard (`/organizer`)**: Real event data from MongoDB or genuine zero state.
- **Participant Dashboard (`/participant`)**: Genuine empty state; no fabricated registrations.

---

## 3. Test Verification & Code Health

Database-backed suites ran against `eventflow_automated_test` on a disposable loopback MongoDB replica set. The configured database was used only for the separate read-only quota audit.

| Command | Passed | Failed | Exit code |
|---|---:|---:|---:|
| `npm run test:events` | 21 | 0 | 0 |
| `npm run test:registrations` | 15 | 0 | 0 |
| `npm test` | 99 | 0 | 0 |
| Headless browser quota smoke (Block 2 run) | 1 | 0 | 0 |
| Headless browser registration, roster and Excel smoke | 1 | 0 | 0 |
| `node server/test/auth-frontend.test.js` (standalone legacy script, Block 2 run) | 5 | 1 | 1 |
| `npm run build` | — | — | 0 |

The seven npm suites reported DB and health (5), authentication (20), frontend/backend authentication (15), three-role authentication (12), event lifecycle and forms (21), administrator verification (11), and participant registration (15). The registration suite checks safe public retrieval, unpublished events, dynamic validation, duplicates, deadlines, concurrent submissions, capacity counts, manual entry, organizer isolation, edits, cancelled and removed registrations, schema history, Excel and CSV output, and rate limits.

The isolated browser run checked counts of 0, 1, 4, and 5, created an event from the form at one existing event, and verified that a stale submit at the limit refreshed the badge and disabled creation. After deleting one event through the API, the reloaded form showed four and re-enabled creation.

The Block 3 browser run configured and previewed a disposable form, published the form and event, generated a QR code, registered a guest without an account, displayed the response in the spreadsheet, and downloaded Excel. The production dependency audit exited 0 and reported zero vulnerabilities. Vite reported a chunk-size warning for the main bundle. The separate legacy frontend auth script still expects pre-integration banners and is outside the npm test command.

### Manual browser verification

1. Point development at a disposable MongoDB replica set. Run `npm run server` and `npm run dev` in separate terminals. Open the Vite URL, normally `http://localhost:5173`, and sign in with a test organizer.
2. Confirm the new organizer sees an empty dashboard. Create an event, try an invalid end date, then correct it and save. Confirm navigation into the workspace and find the event from the dashboard using search and the Draft filter. Try an unmatched search and clear it.
3. Open Registration Form. Confirm the two required fields are locked. Add a dropdown and a multiple-choice field, enter options, set a field as required, edit its label, move it, and try the controls in Live Preview. Remove a temporary custom field.
4. Select Save Draft and reload. Confirm order, options and draft status persisted. Try publishing with duplicate choices, correct them, and select Publish Form. Reload, edit a field, and select Save Draft to verify that the saved form returns to draft independently of event status.
5. Use Settings & Danger to edit event details and verify them after reload. Publish and complete a disposable event to confirm the form becomes read-only. As a second organizer, open the first organizer’s workspace URL and verify access is denied.
6. Fill the five event slots. Delete one test event by typing `DELETE` in the danger zone, then verify that the dashboard exposes one available slot. To check load and retry states, throttle the dashboard request or stop the local backend, then restart it and choose Retry.

## 4. Active File Map

`shared/registrationForm.js` defines the field types and mandatory field identities used by the model, validator, and editor.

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
│   ├── Event.js                    # Event model (formSchema, formPublished, rubric, lifecycle)
│   └── Registration.js             # Participant rows, uniqueness and question snapshots
├── routes/
│   ├── auth.js                     # Signup, Login, Logout, Me, CSRF endpoints
│   ├── admin.js                    # Admin telemetry (real MongoDB aggregation)
│   ├── events.js                   # Full Event CRUD (quota-enforced)
│   ├── publicRegistration.js       # Guest form retrieval and submission
│   ├── registrations.js            # Organizer-owned participants and downloads
│   └── health.js                   # DB health probe
├── validators/
│   ├── auth.js                     # Zod: signupSchema, loginSchema
│   └── event.js                    # Zod: event creation, updates, and registration configuration
├── test/
│   ├── db.test.js                  # 5 DB/health tests
│   ├── auth.test.js                # 20 auth security tests
│   ├── auth-integration.test.js    # 15 frontend-backend integration tests
│   ├── three-role-auth.test.js     # 12 three-role tests
│   ├── event-lifecycle.test.js     # 21 event CRUD, quota, and form tests
│   └── registration.test.js        # 15 guest, roster, capacity, and export tests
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
│   ├── PublicRegistrationPage.jsx  # Public event registration and receipt
│   └── EventWorkspacePage.jsx      # 7-tab event workspace (Overview → Certificates)
└── App.jsx                         # Router: /, /login, /signup, /admin, /organizer,
                                    #         /participant, /events/create, /events/:id, /register/:slug
```

---

## 5. Block 3 — Public Registration and Participant Spreadsheet

- **Form builder and sharing.** The existing editor stores form title, description and instructions, supports duplicating and arranging questions, and previews the same question controls used on the public page. The workspace shows availability and can copy or open the link and generate a QR code. Set `VITE_PUBLIC_APP_URL` to the deployed frontend origin at build time. Localhost links are labelled for local testing. The deployment host must serve the React application for direct visits to `/register/:slug`.
- **Guest registration.** `GET /api/register/:slug` projects approved event and form information. `POST /api/register/:slug` validates each submitted field against the current schema. A published form on a published event can receive submissions before its deadline while capacity remains. Unknown fields are rejected. Public reads and writes are rate-limited, and the public page omits private virtual and hybrid access links.
- **Persistence and capacity.** `Registration` stores a UUID, normalized participant email, name, typed responses keyed by field ID, question snapshots, status, and timestamp. A unique event/email index applies across all statuses. Active rows occupy seats. Cancellation and removal free active seats, and a cancelled row can be reactivated if a seat is available. Removal hides the row and retains its history and email reservation. Transactions serialize changes on the event and update its registration count from active rows. MongoDB must support transactions.
- **Schema evolution.** Until the first registration, custom fields can change freely. After a registration exists, retained fields can be renamed, reordered, made optional, or given additional choices. Existing IDs, types, and choices remain stable, and new fields must be optional. Existing responses retain their question metadata. Events with registration history cannot be permanently deleted through the workspace.
- **Organizer spreadsheet and export.** The protected roster supports search, sorting, status filters, pagination, per-row and page selection, participant details, manual entry, editing, cancellation, reactivation, and removal. It refreshes after mutations and polls while visible. Organizer-only CSV and Excel exports support all, filtered, and selected rows across pages. CSV escapes formula-like strings, and Excel writes untrusted text as string cells.

### Known limitations

- Exports are generated within the request. Large rosters with long responses can require more memory and processing time. A selected export accepts up to 5,000 row IDs. Export All and Filtered do not have that selection cap.
- Guest registration provides an on-screen receipt. Personalized communication, judging execution, rankings, and certificates remain future work.

### Next development block

**Participant Communication and Judge Assignment.** Use stable registration IDs and attendee status for recipient and assignment workflows. Keep rubric configuration and evaluation responsibilities in the event workspace.

See [BLOCK_3_IMPLEMENTATION.md](BLOCK_3_IMPLEMENTATION.md) for the mentor report and verification steps.
